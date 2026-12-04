import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const require = createRequire(import.meta.url);
const feedbackTime = require('../js/feedback-time.js');
const adminUidPattern = /(request\.auth\.uid == ')[^']+(')/;
const rulesSource = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
assert.match(rulesSource, adminUidPattern);
const rules = rulesSource.replace(adminUidPattern, '$1admin-uid$2');

let testEnv;

function createGitHubContext(uid) {
  return testEnv.authenticatedContext(uid, {
    firebase: {
      sign_in_provider: 'github.com',
      identities: {},
    },
  });
}

function getTodayKey() {
  return feedbackTime.getJstDateKey(new Date());
}

function shiftDateKey(dateKey, days) {
  const parts = dateKey.split('-').map(Number);
  const nextDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  nextDate.setUTCDate(nextDate.getUTCDate() + days);
  const month = nextDate.getUTCMonth() + 1;
  const day = nextDate.getUTCDate();
  return nextDate.getUTCFullYear()
    + '-' + String(month).padStart(2, '0')
    + '-' + String(day).padStart(2, '0');
}

function createPostData(uid, body, extraFields) {
  return Object.assign({
    authorUid: uid,
    category: 'リアルタイム意見箱',
    body: body,
    status: '未確認',
    createdAt: serverTimestamp(),
    statusChangedAt: serverTimestamp(),
  }, extraFields || {});
}

async function submit(db, uid, body, extraFields) {
  const dateKey = getTodayKey();
  const counterRef = doc(db, 'feedbackDaily', uid, 'days', dateKey);
  await runTransaction(db, async function (transaction) {
    const snap = await transaction.get(counterRef);
    const count = snap.exists() ? snap.data().count : 0;
    if (count >= 3) {
      const error = new Error('limit');
      error.code = 'daily-limit';
      throw error;
    }
    const nextCount = count + 1;
    transaction.set(doc(db, 'feedbackPosts', uid + '_' + dateKey + '_' + nextCount), createPostData(uid, body, extraFields));
    transaction.set(counterRef, { count: nextCount });
  });
}

test.before(async function () {
  testEnv = await initializeTestEnvironment({
    projectId: 'demo-js-learning-lab',
    firestore: { rules: rules },
  });
});

test.after(async function () {
  await testEnv.cleanup();
});

test.beforeEach(async function () {
  await testEnv.clearFirestore();
});

test('未認証では投稿できない', async function () {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(collection(db, 'feedbackPosts')), createPostData('nobody', '意見')));
});

test('GitHub以外の認証では投稿できない', async function () {
  const db = testEnv.authenticatedContext('password-user').firestore();
  await assertFails(submit(db, 'password-user', '意見'));
});

test('GitHub認証済みなら投稿でき、管理者だけが一覧と本文を読める', async function () {
  const alice = createGitHubContext('alice');
  await assertSucceeds(submit(alice.firestore(), 'alice', '<script>alert(1)</script>'));
  await assertFails(getDocs(collection(alice.firestore(), 'feedbackPosts')));
  const posts = await getDocs(collection(createGitHubContext('admin-uid').firestore(), 'feedbackPosts'));
  assert.equal(posts.size, 1);
  assert.equal(posts.docs[0].data().body, '<script>alert(1)</script>');
  assert.equal(posts.docs[0].data().status, '未確認');
});

test('5000文字は保存でき、5001文字、空文字、不正な型、余分なフィールドは拒否する', async function () {
  const db = createGitHubContext('alice').firestore();
  await assertSucceeds(submit(db, 'alice', 'あ'.repeat(5000)));
  await assertFails(submit(db, 'alice', 'あ'.repeat(5001)));
  await assertFails(submit(db, 'alice', ''));
  await assertFails(submit(db, 'alice', 100));
  await assertFails(submit(db, 'alice', '意見', { admin: true }));
  await assertFails(submit(db, 'alice', '意見', { status: '対応済み' }));
});

test('画面側の trim() で空になる本文は、Rules でも拒否する', async function () {
  const whitespaceChars = [];
  for (let codePoint = 0; codePoint <= 0xFFFF; codePoint += 1) {
    const char = String.fromCharCode(codePoint);
    if (char.trim() === '') {
      whitespaceChars.push(char);
    }
  }
  assert.ok(whitespaceChars.includes('\u3000'));
  const db = createGitHubContext('alice').firestore();
  for (const char of whitespaceChars) {
    await assertFails(submit(db, 'alice', char.repeat(3)));
  }
  await assertFails(submit(db, 'alice', whitespaceChars.join('')));
  await assertFails(submit(db, 'alice', ' \n\t　 '));
  const counter = await getDoc(doc(db, 'feedbackDaily', 'alice', 'days', getTodayKey()));
  assert.equal(counter.exists(), false);
});

test('前後に空白があっても、空白以外の文字があれば保存できる', async function () {
  await assertSucceeds(submit(createGitHubContext('alice').firestore(), 'alice', '　 意見 \n'));
  assert.notEqual('\u200B'.trim(), '');
  await assertSucceeds(submit(createGitHubContext('bob').firestore(), 'bob', '\u200B'));
});

test('一般ユーザーはステータスを変更できない', async function () {
  const aliceDb = createGitHubContext('alice').firestore();
  await submit(aliceDb, 'alice', '意見');
  const posts = await getDocs(collection(createGitHubContext('admin-uid').firestore(), 'feedbackPosts'));
  const postId = posts.docs[0].id;
  await assertFails(updateDoc(doc(aliceDb, 'feedbackPosts', postId), {
    status: '検討中',
    statusChangedAt: serverTimestamp(),
  }));
});

test('管理者はステータスと変更日時だけを更新できる', async function () {
  const aliceDb = createGitHubContext('alice').firestore();
  await submit(aliceDb, 'alice', '意見');
  const adminDb = createGitHubContext('admin-uid').firestore();
  const posts = await getDocs(collection(adminDb, 'feedbackPosts'));
  const postRef = doc(adminDb, 'feedbackPosts', posts.docs[0].id);
  await assertSucceeds(updateDoc(postRef, {
    status: '検討中',
    statusChangedAt: serverTimestamp(),
  }));
  const updated = await getDoc(postRef);
  assert.equal(updated.data().status, '検討中');
  assert.equal(updated.data().body, '意見');
  await assertFails(updateDoc(postRef, {
    body: '改ざん',
    statusChangedAt: serverTimestamp(),
  }));
  await assertFails(deleteDoc(postRef));
});

test('1日3件まで投稿でき、4件目とカウンターの改ざんは拒否する', async function () {
  const db = createGitHubContext('alice').firestore();
  await assertSucceeds(submit(db, 'alice', '1'));
  await assertSucceeds(submit(db, 'alice', '2'));
  await assertSucceeds(submit(db, 'alice', '3'));
  await assert.rejects(submit(db, 'alice', '4'), function (error) {
    return error.message === 'limit';
  });
  const counterRef = doc(db, 'feedbackDaily', 'alice', 'days', getTodayKey());
  const counter = await getDoc(counterRef);
  assert.equal(counter.data().count, 3);
  await assertFails(setDoc(doc(db, 'feedbackPosts', 'alice_' + getTodayKey() + '_4'), createPostData('alice', '抜け道')));
  await assertFails(runTransaction(db, async function (transaction) {
    transaction.set(doc(db, 'feedbackPosts', 'alice_' + getTodayKey() + '_1'), createPostData('alice', '同時に1件目'));
    transaction.set(doc(db, 'feedbackPosts', 'alice_' + getTodayKey() + '_2'), createPostData('alice', '同時に2件目'));
    transaction.set(counterRef, { count: 1 });
  }));
  await assertFails(updateDoc(counterRef, { count: 1 }));
  await assertFails(updateDoc(counterRef, { count: 5 }));
  const posts = await getDocs(collection(createGitHubContext('admin-uid').firestore(), 'feedbackPosts'));
  assert.equal(posts.size, 3);
  const mallory = createGitHubContext('mallory').firestore();
  await assertFails(runTransaction(mallory, async function (transaction) {
    transaction.set(doc(mallory, 'feedbackPosts', 'mallory_' + getTodayKey() + '_1'), createPostData('mallory', '1件目'));
    transaction.set(doc(mallory, 'feedbackPosts', 'mallory_' + getTodayKey() + '_2'), createPostData('mallory', '2件目'));
    transaction.set(doc(mallory, 'feedbackDaily', 'mallory', 'days', getTodayKey()), { count: 1 });
  }));
});

test('別の日のカウンターには書けず、別のユーザーの件数は共有しない', async function () {
  const alice = createGitHubContext('alice').firestore();
  const yesterday = shiftDateKey(getTodayKey(), -1);
  const tomorrow = shiftDateKey(getTodayKey(), 1);
  await assertFails(setDoc(doc(alice, 'feedbackDaily', 'alice', 'days', yesterday), { count: 1 }));
  await assertFails(setDoc(doc(alice, 'feedbackDaily', 'alice', 'days', tomorrow), { count: 1 }));
  await assertSucceeds(submit(alice, 'alice', '今日'));
  await assertFails(getDoc(doc(alice, 'feedbackDaily', 'bob', 'days', getTodayKey())));
  const bob = createGitHubContext('bob').firestore();
  await assertSucceeds(submit(bob, 'bob', 'ボブの意見'));
  const bobCounter = await getDoc(doc(bob, 'feedbackDaily', 'bob', 'days', getTodayKey()));
  assert.equal(bobCounter.data().count, 1);
});

test('投稿IDはユーザーと日付ごとに分かれ、既存の投稿は上書きできない', async function () {
  const alice = createGitHubContext('alice').firestore();
  const bob = createGitHubContext('bob').firestore();
  await assertSucceeds(submit(alice, 'alice', 'アリス1'));
  await assertSucceeds(submit(bob, 'bob', 'ボブ1'));
  const posts = await getDocs(collection(createGitHubContext('admin-uid').firestore(), 'feedbackPosts'));
  const ids = posts.docs.map(function (snap) {
    return snap.id;
  }).sort();
  assert.deepEqual(ids, ['alice_' + getTodayKey() + '_1', 'bob_' + getTodayKey() + '_1']);

  await assertFails(runTransaction(bob, async function (transaction) {
    transaction.set(doc(bob, 'feedbackPosts', 'alice_' + getTodayKey() + '_2'), createPostData('bob', 'なりすまし'));
    transaction.set(doc(bob, 'feedbackDaily', 'bob', 'days', getTodayKey()), { count: 2 });
  }));
  await assertFails(runTransaction(alice, async function (transaction) {
    transaction.set(doc(alice, 'feedbackPosts', 'alice_' + getTodayKey() + '_1'), createPostData('alice', '上書き'));
    transaction.set(doc(alice, 'feedbackDaily', 'alice', 'days', getTodayKey()), { count: 2 });
  }));
  await assertFails(runTransaction(alice, async function (transaction) {
    transaction.set(doc(alice, 'feedbackPosts', 'alice_' + shiftDateKey(getTodayKey(), 1) + '_1'), createPostData('alice', '明日の番号'));
    transaction.set(doc(alice, 'feedbackDaily', 'alice', 'days', getTodayKey()), { count: 2 });
  }));
  const firstPost = await getDoc(doc(createGitHubContext('admin-uid').firestore(), 'feedbackPosts', 'alice_' + getTodayKey() + '_1'));
  assert.equal(firstPost.data().body, 'アリス1');
});

test('同時送信でも投稿数はカウンターと一致し、3件を超えない', async function () {
  const contexts = [createGitHubContext('alice'), createGitHubContext('alice'), createGitHubContext('alice'), createGitHubContext('alice')];
  const results = await Promise.allSettled(contexts.map(function (context, index) {
    return submit(context.firestore(), 'alice', '同時' + (index + 1));
  }));
  const savedCount = results.filter(function (result) {
    return result.status === 'fulfilled';
  }).length;
  const counter = await getDoc(doc(contexts[0].firestore(), 'feedbackDaily', 'alice', 'days', getTodayKey()));
  const posts = await getDocs(collection(createGitHubContext('admin-uid').firestore(), 'feedbackPosts'));
  assert.equal(posts.size, counter.data().count);
  assert.ok(posts.size <= 3);
  assert.equal(savedCount, posts.size);
});
