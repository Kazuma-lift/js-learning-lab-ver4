// 一言で言うとFirebaseとの通信係
// Authentication と Cloud Firestore への接続だけを担当する。
// 画面の操作は feedback.js と admin/admin.js に置く。
const feedbackBackend = (function () {
  let isAppReady = false;
  const statuses = ['未確認', '検討中', '対応中', '対応済み', '見送り'];

  function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
  }

  function isConfigReady() {
    return typeof firebaseConfig !== 'undefined'
      && firebaseConfig
      && firebaseConfig.apiKey
      && firebaseConfig.apiKey !== 'XXXXXXXXXXXXX'
      && firebaseConfig.projectId
      && firebaseConfig.projectId !== 'XXXXXXXXXXXXX';
  }

  // Firebaseを初期化して利用できるようにする。
  function ensureApp() {
    if (typeof firebase === 'undefined') {
      throw createError('missing-sdk', 'Firebase SDKが読み込まれていません。');
    }
    if (!isConfigReady()) {
      throw createError('missing-config', 'Firebaseのローカル設定がありません。js/firebase-config.example.js を js/firebase-config.local.js にコピーし、実際の値を入れてください。');
    }
    if (!isAppReady) {
      firebase.initializeApp(firebaseConfig);
      isAppReady = true;
    }
  }

  // ログイン状態の変化を監視する。
  function watchAuth(callback) {
    ensureApp();
    return firebase.auth().onAuthStateChanged(callback);
  }

  // GitHubでログインする処理
  function signInWithGitHub() {
    ensureApp();
    const provider = new firebase.auth.GithubAuthProvider();
    return firebase.auth().signInWithPopup(provider);
  }

  function getCurrentUser() {
    if (!isAppReady || typeof firebase === 'undefined') {
      return null;
    }
    return firebase.auth().currentUser;
  }

  // 投稿回数をカウントするためのドキュメントへの参照を作る。
  function getDailyCountRef(uid, dateKey) {
    return firebase.firestore().collection('feedbackDaily').doc(uid).collection('days').doc(dateKey);
  }

  // 投稿回数をカウントする。
  function readTodayCount() {
    ensureApp();
    const user = firebase.auth().currentUser;
    if (!user) {
      return Promise.reject(createError('signed-out', 'ログインが必要です。'));
    }
    const dateKey = feedbackTime.getJstDateKey(new Date());
    return getDailyCountRef(user.uid, dateKey).get().then(function (snap) {
      const count = snap.exists && snap.data() ? snap.data().count : 0;
      return { count: count, dateKey: dateKey };
    });
  }

  // 意見箱に投稿する処理
  function submitPost(category, body) {
    ensureApp();
    const user = firebase.auth().currentUser;
    if (!user) {
      return Promise.reject(createError('signed-out', 'ログインが必要です。'));
    }
    if (typeof body !== 'string' || body.trim() === '') {
      return Promise.reject(createError('invalid-body', '本文を入力してください。'));
    }
    if (body.length > 5000) {
      return Promise.reject(createError('invalid-body', '本文は5,000文字以内にしてください。'));
    }
    // 日本時間の日付を作る
    const dateKey = feedbackTime.getJstDateKey(new Date());
    // Firebaseのデータベースに接続する。
    const db = firebase.firestore();
    // 投稿回数をカウントするためのドキュメントへの参照を作る。
    const dailyCountRef = getDailyCountRef(user.uid, dateKey);
    // 投稿回数をカウントする。カウントが3回以上の場合はエラーを返す。
    let savedCount = 0;
    return db.runTransaction(function (transaction) {
      return transaction.get(dailyCountRef).then(function (snap) {
        const count = snap.exists && snap.data() ? snap.data().count : 0;
        if (count >= 3) {
          throw createError('daily-limit', feedbackTime.createLimitMessage(dateKey));
        }
        savedCount = count + 1;
        const postRef = db.collection('feedbackPosts').doc(user.uid + '_' + dateKey + '_' + savedCount);
        transaction.set(postRef, {
          authorUid: user.uid,
          category: category,
          body: body,
          status: '未確認',
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          statusChangedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        transaction.set(dailyCountRef, { count: savedCount });
      });
    }).then(function () {
      return { count: savedCount, dateKey: dateKey };
    });
  }

  // 意見箱の投稿一覧を取得する処理
  function watchPosts(onData, onError) {
    ensureApp();
    return firebase.firestore().collection('feedbackPosts').orderBy('createdAt', 'desc').onSnapshot(function (snap) {
      const posts = [];
      snap.forEach(function (doc) {
        const data = doc.data();
        posts.push({
          id: doc.id,
          authorUid: data.authorUid,
          category: data.category,
          body: data.body,
          status: data.status,
          createdAt: data.createdAt,
          statusChangedAt: data.statusChangedAt,
        });
      });
      onData(posts);
    }, onError);
  }

  // 意見箱の投稿のステータスを更新する処理
  function updateStatus(postId, status) {
    ensureApp();
    if (statuses.indexOf(status) === -1) {
      return Promise.reject(createError('invalid-status', '対応ステータスが正しくありません。'));
    }
    return firebase.firestore().collection('feedbackPosts').doc(postId).update({
      status: status,
      statusChangedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }

  return {
    statuses: statuses,
    isConfigReady: isConfigReady,
    watchAuth: watchAuth,
    signInWithGitHub: signInWithGitHub,
    getCurrentUser: getCurrentUser,
    readTodayCount: readTodayCount,
    submitPost: submitPost,
    watchPosts: watchPosts,
    updateStatus: updateStatus,
  };
})();
