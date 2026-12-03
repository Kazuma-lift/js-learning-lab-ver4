// LEVEL 2 タスク管理と、localStorage への保存・復元・削除。
// 学習パネルに載せる関数（入力、配列、画面表示、JSON、localStorage）もここにある。
// このファイルから使う名前：quote、startRound、isGameLocked（lab.js）、currentLevel（app.js）。

const tasks = [];

// タスク配列を0にする処理を定義。
function resetTasks() {
  tasks.length = 0;
}

function createInitialTasks() {
  tasks.push({ title: 'こわそう', done: false });
  tasks.push({ title: 'つくろう', done: false });
  tasks.push({ title: 'ジブンを', done: false });
  tasks.push({ title: 'セカイを', done: false });
}

// キーの名前を設定する　※なんでもOK!
const taskStorageKey = 'js-learning-lab-tasks';

function readStoredTasks() {
  const storedText = localStorage.getItem(taskStorageKey);
  return storedText;
}

// 保存したタスクをJSON文字列から配列に戻す。
function parseStoredTasks(storedText) {
  const storedTasks = JSON.parse(storedText);
  return storedTasks;
}

// タスクをJSON文字列に変換する。
function tasksToJson(list) {
  const tasksJson = JSON.stringify(list);
  return tasksJson;
}

// localStorageに保存する。
function writeStoredTasks(tasksJson) {
  localStorage.setItem(taskStorageKey, tasksJson);
}

// localStorageに保存したタスクを削除する。
function removeStoredTasks() {
  localStorage.removeItem(taskStorageKey);
}

function isTaskList(value) {
  if (!Array.isArray(value)) {
    return false;
  }
  let index = 0;
  while (index < value.length) {
    const task = value[index];
    if (!task || typeof task.title !== 'string' || typeof task.done !== 'boolean') {
      return false;
    }
    index += 1;
  }
  return true;
}

function replaceTasks(list) {
  tasks.length = 0;
  let index = 0;
  while (index < list.length) {
    tasks.push({
      title: list[index].title,
      done: list[index].done,
    });
    index += 1;
  }
}

let isRenderingTasks = false;
let hasSavedTasks = false;

let taskLoadRound = null;

// 入力欄の内容を読む　→　タスクを取得する。
function readTaskTitle() {
  const title = $('.task-input').val();
  return title;
}

// タスクの名前が空欄か調べる。　→ 空欄の場合はタスクを作らない
function isBlankTitle(title) {
  return title.trim() === '';
}

function createTask(title) {
  const task = {
    title: title,
    done: false,
  };
  return task;
}

function addTaskToList(task) {
  tasks.push(task);
  return tasks.length - 1;
}

function showTask(task, index) {
  const $item = $('<li>', { class: 'task-item' });
  const $check = $('<input>', { type: 'checkbox', class: 'task-check' });
  $check.attr('data-index', String(index));
  if (task.done === true) {
    $check.prop('checked', true);
  }
  const $title = $('<span>', { class: 'task-title', text: task.title });
  if (task.done === true) {
    $title.addClass('is-done');
  } else {
    $title.removeClass('is-done');
  }
  $item.append($check);
  $item.append($title);
  $('.task-list').append($item);
}

function readChecked(event) {
  const checked = $(event.currentTarget).prop('checked') === true;
  return checked;
}

function findTaskIndex(event) {
  const index = Number($(event.currentTarget).attr('data-index'));
  return index;
}

function setTaskDone(index, done) {
  tasks[index].done = done;
}

function copyTasks() {
  const copy = [];
  let index = 0;
  while (index < tasks.length) {
    copy.push({
      title: tasks[index].title,
      done: tasks[index].done,
    });
    index += 1;
  }
  return copy;
}

function renderTaskList(list) {
  const $list = $('.task-list');
  isRenderingTasks = true;
  $list.empty();
  let index = 0;
  while (index < list.length) {
    showTask(list[index], index);
    index += 1;
  }
  isRenderingTasks = false;
}

function taskRows(list, changedIndex) {
  const rows = [
    { name: 'tasks.length', value: String(list.length), changed: false },
  ];
  let index = 0;
  while (index < list.length) {
    const changed = changedIndex === index;
    rows.push({
      name: 'tasks[' + index + '].title',
      value: quote(list[index].title),
      changed: changed,
    });
    rows.push({
      name: 'tasks[' + index + '].done',
      value: String(list[index].done),
      changed: changed,
    });
    index += 1;
  }
  return rows;
}

function buildAddSteps(round) {
  return [
    {
      code: readTaskTitle,
      snippets: ['const title'],
      title: '入力を読む',
      what: '入力欄に書かれた文字を、title という名前で受け取っています。',
      why: '追加するタスクの名前を、このあとの処理で使うためです。',
      logValue: quote(round.title),
      variables: [
        { name: 'title', value: '未定 → ' + quote(round.title), changed: true },
      ],
    },
    {
      code: isBlankTitle,
      snippets: ["title.trim() === ''"],
      title: '空欄か調べる',
      what: '前後の空白を除いた文字が空なら true、文字があれば false です。今回は文字があるので false です。',
      why: '名前のないタスクを配列に入れないためです。',
      logValue: 'false',
      variables: [
        { name: 'title', value: quote(round.title), changed: false },
        { name: '空欄か', value: 'false', changed: true },
      ],
    },
    {
      code: createTask,
      snippets: ['done: false'],
      title: 'タスクを作る',
      what: '名前と、完了したかを表す done を、一つのオブジェクトにまとめています。追加したばかりなので done は false です。',
      why: '表示する文字と、完了したかどうかを、一つのタスクとして扱うためです。',
      logValue: quote(round.task.title),
      variables: [
        { name: 'task.title', value: quote(round.task.title), changed: true },
        { name: 'task.done', value: 'false', changed: true },
      ],
    },
    {
      code: addTaskToList,
      snippets: ['tasks.push(task)'],
      title: '配列に入れる',
      what: '作ったタスクを、tasks という配列の末尾に加えています。length は入っている個数です。',
      why: 'タスクを一つの並びで管理し、あとから番号で取り出せるようにするためです。',
      logValue: String(round.tasksAfter.length),
      variables: [
        {
          name: 'tasks.length',
          value: round.tasksBefore.length + ' → ' + round.tasksAfter.length,
          changed: true,
        },
        { name: 'tasks[' + round.index + '].title', value: quote(round.task.title), changed: true },
        { name: 'tasks[' + round.index + '].done', value: 'false', changed: true },
      ],
    },
    {
      code: showTask,
      snippets: ['.append($item)'],
      title: '画面に表示する',
      what: '配列に入ったタスクを、チェックボックスと名前にして一覧の末尾に表示しています。',
      why: '配列の中のデータを、画面で見て操作できるようにするためです。',
      logValue: quote(round.task.title),
      variables: taskRows(round.tasksAfter, round.index),
    },
  ].concat(buildSaveSteps(round));
}

function buildSaveSteps(round) {
  return [
    {
      code: tasksToJson,
      snippets: ['JSON.stringify'],
      title: 'JSON文字列に変換する',
      what: 'tasks の配列を、1本の文字列に変換しています。配列そのものと、この文字列は別の形です。',
      why: 'localStorage には文字列を保存するためです。',
      logValue: '文字列にした',
      variables: [
        { name: 'tasksJson', value: quote(round.tasksJson), changed: true },
      ],
    },
    {
      code: writeStoredTasks,
      snippets: ['localStorage.setItem'],
      title: 'localStorageに保存する',
      what: '変換した文字列を、ブラウザの localStorage に保存しています。追加と完了の切り替えのときに保存します。',
      why: 'ページを再読み込みしたあとにも、同じタスクを戻すためです。',
      logValue: '保存した',
      variables: [
        {
          name: '保存データ',
          value: (round.hadSavedTasks ? 'あり' : 'なし') + ' → あり',
          changed: true,
        },
      ],
    },
  ];
}

function buildToggleSteps(round) {
  return [
    {
      code: readChecked,
      snippets: ['.prop(\'checked\')'],
      title: 'チェック状態を読む',
      what: 'チェックボックスが付いているかを読んでいます。付いていれば true、外れていれば false です。',
      why: '画面のチェックを、タスクの done に反映するためです。',
      logValue: String(round.doneAfter),
      variables: [
        { name: 'checked', value: String(round.doneBefore) + ' → ' + String(round.doneAfter), changed: true },
      ],
    },
    {
      code: findTaskIndex,
      snippets: ['data-index'],
      title: '対象のタスクを探す',
      what: 'チェックボックスに付けた data-index から、配列の何番目かを読んでいます。最初のタスクは 0 番です。',
      why: 'どのタスクの done を書き換えるかを決めるためです。',
      logValue: String(round.index),
      variables: [
        { name: 'index', value: String(round.index), changed: true },
        { name: 'tasks[' + round.index + '].title', value: quote(round.title), changed: false },
      ],
    },
    {
      code: setTaskDone,
      snippets: ['tasks[index].done = done'],
      title: 'done を書き換える',
      what: '配列のその番号のタスクの done を、チェックの true / false に書き換えています。',
      why: '完了したかどうかを、画面とは別にデータとして残すためです。',
      logValue: String(round.doneAfter),
      variables: [
        {
          name: 'tasks[' + round.index + '].done',
          value: String(round.doneBefore) + ' → ' + String(round.doneAfter),
          changed: true,
        },
      ],
    },
    {
      code: showTask,
      snippets: [round.doneAfter ? ".addClass('is-done')" : ".removeClass('is-done')"],
      title: '取り消し線を付け外しする',
      what: 'done が true なら名前に is-done を付けて取り消し線を出し、false ならその class を外します。',
      why: '完了したタスクを、見た目で区別するためです。',
      logValue: String(round.doneAfter),
      variables: [
        { name: 'tasks[' + round.index + '].title', value: quote(round.title), changed: false },
        { name: 'tasks[' + round.index + '].done', value: String(round.doneAfter), changed: false },
      ],
    },
  ].concat(buildSaveSteps(round));
}

function onTaskAdd(event) {
  event.preventDefault();
  if (isGameLocked() || currentLevel !== '2') {
    return;
  }
  const title = readTaskTitle();
  if (isBlankTitle(title)) {
    return;
  }

  // タスクを作る。　→　タスクを配列に追加する。　
  const tasksBefore = copyTasks();
  const task = createTask(title.trim());
  const index = addTaskToList(task);
  showTask(task, index);
  $('.task-input').val('');
  const tasksAfter = copyTasks();
  const hadSavedTasks = hasSavedTasks;
  const tasksJson = tasksToJson(tasksAfter);
  writeStoredTasks(tasksJson);
  hasSavedTasks = true;
  const round = {
    level: '2',
    kind: 'add',
    title: title,
    task: task,
    index: index,
    tasksBefore: tasksBefore,
    tasksAfter: tasksAfter,
    tasksJson: tasksJson,
    hadSavedTasks: hadSavedTasks,
  };
  startRound(round, buildAddSteps(round));
}

function resetRows(before, after) {
  const rows = [
    {
      name: 'tasks.length',
      value: before.length + ' → ' + after.length,
      changed: before.length !== after.length,
    },
  ];
  let index = 0;
  while (index < after.length) {
    const previous = before[index];
    rows.push({
      name: 'tasks[' + index + '].title',
      value: quote(after[index].title),
      changed: !previous || previous.title !== after[index].title,
    });
    rows.push({
      name: 'tasks[' + index + '].done',
      value: String(after[index].done),
      changed: !previous || previous.done !== after[index].done,
    });
    index += 1;
  }
  return rows;
}

// タスクをリセットする。　→　保存データを削除する。　→　タスクを画面に表示する。
function onTaskReset() {
  if (isGameLocked() || currentLevel !== '2') {
    return;
  }
  const tasksBefore = copyTasks();
  const hadSavedTasks = hasSavedTasks;
  // タスク”配列”をリセットする（ln7でresetTasks()の処理を定義（tasks.length =0））
  resetTasks();
  // localStorageに保存したタスクを削除する
  removeStoredTasks();
  // 保存データがないことを記録する
  hasSavedTasks = false;
  // アプリ画面のタスク一覧を空にする
  renderTaskList(tasks);
  // 入力欄を空にする
  $('.task-input').val('');
  // リセットした後の空の配列をコピーする
  const tasksAfter = copyTasks();

  const round = {
    level: '2',
    kind: 'reset',
    tasksBefore: tasksBefore,
    tasksAfter: tasksAfter,
    hadSavedTasks: hadSavedTasks,
  };

  startRound(round, [
    {
      code: resetTasks,
      snippets: ['tasks.length = 0'],
      title: 'タスクをリセット',
      what: '配列に入っているタスクを、すべて消しています。件数を表す length は 0 になります。',
      why: '追加したタスクと完了のチェックをまとめて消し、空の一覧からやり直すためです。',
      logValue: String(tasksAfter.length),
      variables: resetRows(tasksBefore, tasksAfter),
    },
    {
      code: removeStoredTasks,
      snippets: ['localStorage.removeItem'],
      title: '保存データを削除する',
      what: 'localStorage に保存していたタスクの文字列を削除しています。画面の一覧は空のままです。',
      why: '再読み込みすると、保存が無いので初期の4件を表示するためです。',
      logValue: '削除した',
      variables: [
        {
          name: '保存データ',
          value: (round.hadSavedTasks ? 'あり' : 'なし') + ' → なし',
          changed: true,
        },
      ],
    },
  ]);
}

function onTaskCheck(event) {
  if (isRenderingTasks || isGameLocked() || currentLevel !== '2') {
    return;
  }
  const index = findTaskIndex(event);
  if (!tasks[index]) {
    return;
  }
  const doneBefore = tasks[index].done;
  const doneAfter = readChecked(event);
  setTaskDone(index, doneAfter);
  renderTaskList(tasks);
  $('.task-check').eq(index).trigger('focus');
  const tasksAfter = copyTasks();
  const hadSavedTasks = hasSavedTasks;
  const tasksJson = tasksToJson(tasksAfter);
  writeStoredTasks(tasksJson);
  hasSavedTasks = true;
  const round = {
    level: '2',
    kind: 'toggle',
    index: index,
    title: tasks[index].title,
    doneBefore: doneBefore,
    doneAfter: doneAfter,
    tasks: tasksAfter,
    tasksJson: tasksJson,
    hadSavedTasks: hadSavedTasks,
  };
  startRound(round, buildToggleSteps(round));
}

function buildLoadSteps(round) {
  const steps = [
    {
      code: readStoredTasks,
      snippets: ['localStorage.getItem'],
      title: '保存データを取得する',
      what: round.storedText === null
        ? 'localStorage から保存した文字列を取り出しています。保存が無いので結果は null です。このときは初期の4件を表示します。'
        : 'localStorage から、以前保存した JSON 文字列を取り出しています。',
      why: 'ページを開いたときに、前回のタスクがあるかを知るためです。',
      logValue: round.storedText === null ? 'null' : '取得した',
      variables: [
        {
          name: 'storedText',
          value: round.storedText === null ? 'null' : quote(round.storedText),
          changed: true,
        },
      ],
    },
  ];
  if (round.storedText !== null) {
    const rows = taskRows(round.tasksAfter, -1);
    let rowIndex = 0;
    while (rowIndex < rows.length) {
      rows[rowIndex].changed = true;
      rowIndex += 1;
    }
    steps.push({
      code: parseStoredTasks,
      snippets: ['JSON.parse'],
      title: '配列に戻す',
      what: 'JSON 文字列を、タスクの配列に戻しています。戻した配列の title と done を画面に表示します。',
      why: 'localStorage に入っているのは文字列なので、タスクとして使うには配列に戻す必要があるためです。',
      logValue: String(round.tasksAfter.length),
      variables: rows,
    });
  }
  return steps;
}

function loadTasks() {
  const storedText = readStoredTasks();
  let storedTasks = null;
  if (storedText !== null) {
    try {
      storedTasks = parseStoredTasks(storedText);
    } catch (error) {
      storedTasks = null;
    }
  }
  if (!isTaskList(storedTasks)) {
    if (storedText !== null) {
      removeStoredTasks();
    }
    createInitialTasks();
    hasSavedTasks = false;
    storedTasks = null;
  } else {
    replaceTasks(storedTasks);
    hasSavedTasks = true;
  }
  taskLoadRound = {
    level: '2',
    kind: 'load',
    storedText: storedTasks === null ? null : storedText,
    tasksAfter: copyTasks(),
  };
}

function startTaskLoadRound() {
  startRound(taskLoadRound, buildLoadSteps(taskLoadRound));
}
