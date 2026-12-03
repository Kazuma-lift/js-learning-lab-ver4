// スタート画面、LEVEL の切り替え、待機中の表示、イベントの登録を担当する。
// イベントの登録は、このファイルの最後に一箇所だけ置いている。
// このファイルから使う名前：学習パネルの再生（lab.js）、じゃんけん（janken.js）、タスク管理（tasks.js）、renderCatalogForLevel（code-catalog.js）。

const levelInfo = {
  1: {
    name: 'じゃんけん',
    subtitle: '変数・条件分岐・関数・イベント処理の基本を学ぼう',
    lead: 'あなたの手を選んでください。',
  },
  2: {
    name: 'タスク管理',
    subtitle: '真偽値・オブジェクト・配列・DOM操作の基本を学ぼう',
    lead: 'タスクを追加してください。',
  },
};

let currentLevel = '2';

let hasShownTaskLoad = false;

function showIdlePanel() {
  if (currentLevel === '2') {
    renderCodeMessage('タスクを追加するか、チェックを付けると、ここに処理のコードが表示されます。');
    renderVariables(taskRows(tasks, null));
    renderExplanation(
      'タスクを操作すると処理が始まります',
      '追加は、入力を読む、空欄か調べる、タスクを作る、配列に入れる、画面に表示する、の順です。チェックは、状態を読む、対象を探す、done を書き換える、取り消し線を付け外しする、の順です。リセットは、一覧のタスクをすべて消します。操作のあと、「1つ進む」か「再生」を押すと、処理を1段階ずつ進められます。',
      'コードがどの順番で動くかを、1段階ずつ確認するためです。'
    );
  } else {
    renderCodeMessage('手を選ぶと、ここに処理のコードが表示されます。');
    renderVariables([
      { name: 'scores.win', value: '0', changed: false },
      { name: 'scores.lose', value: '0', changed: false },
      { name: 'scores.draw', value: '0', changed: false },
    ]);
    renderExplanation(
      '手を選ぶと処理が始まります',
      'グー・チョキ・パーのボタンを押すと、手の取得、CPU の手、勝敗、スコア更新の順に表示されます。',
      'コードがどの順番で動くかを、1段階ずつ確認するためです。'
    );
  }
  showIdleLog();
  updatePlaybackControls();
}

function emptyPlayback() {
  return {
    round: null,
    steps: null,
    index: 0,
    pastLogs: [],
    logRounds: [],
    isHidingCurrentLogs: false,
  };
}

const playbackByLevel = {
  1: emptyPlayback(),
  2: emptyPlayback(),
};

function capturePlayback() {
  playbackByLevel[currentLevel] = {
    round: currentRound,
    steps: currentSteps,
    index: currentIndex,
    pastLogs: pastLogs,
    logRounds: logRounds,
    isHidingCurrentLogs: isHidingCurrentLogs,
  };
}

function restorePlayback(level) {
  const saved = playbackByLevel[level];
  currentRound = saved.round;
  currentSteps = saved.steps;
  currentIndex = saved.index;
  pastLogs = saved.pastLogs;
  logRounds = saved.logRounds;
  isHidingCurrentLogs = saved.isHidingCurrentLogs;
}

function applyLevel(level) {
  currentLevel = level;
  const info = levelInfo[level];
  $('.app-view').attr('hidden', true);
  $('.app-view[data-level="' + level + '"]').removeAttr('hidden');
  $('.app-name').text(info.name);
  $('.app-subtitle').text(info.subtitle);
  $('.panel-lead').text(info.lead);
  $('.level-select').val(level);
  if (typeof renderCatalogForLevel === 'function') {
    renderCatalogForLevel(level);
  }
  if (level === '2' && !hasShownTaskLoad && !(currentSteps && currentRound) && taskLoadRound && !isGameLocked()) {
    hasShownTaskLoad = true;
    startTaskLoadRound();
    return;
  }
  if (currentSteps && currentRound) {
    showStepAt(currentIndex);
    return;
  }
  showIdlePanel();
  setControlsLocked(false);
}

function onStartClick() {
  const level = $('#start-level').val();
  if (!levelInfo[level]) {
    return;
  }
  $('.start-screen').attr('hidden', true);
  $('.lab').removeAttr('hidden');
  applyLevel(level);
}

function onLevelChange() {
  const next = $('.level-select').val();
  if (isGameLocked()) {
    $('.level-select').val(currentLevel);
    return;
  }
  if (next === currentLevel || !levelInfo[next]) {
    return;
  }
  stopAutoplay();
  capturePlayback();
  restorePlayback(next);
  applyLevel(next);
}

$(function () {
  const $hands = $('.hand-button');
  const $reset = $('.score-reset');
  const $logClear = $('.log-clear');
  const $playback = $('.playback-controls');
  if ($hands.length === 0 || $reset.length === 0 || $logClear.length === 0 || $playback.length === 0) {
    return;
  }
  $hands.on('click', onHandClick);
  $reset.on('click', onResetClick);
  $logClear.on('click', onLogClearClick);
  $('.playback-first').on('click', onFirstClick);
  $('.playback-back').on('click', onBackClick);
  $('.playback-play').on('click', onPlayClick);
  $('.playback-pause').on('click', onPauseClick);
  $('.playback-forward').on('click', onForwardClick);
  $('.playback-last').on('click', onLastClick);
  $('.log-list').on('click', '.log-jump', onLogJumpClick);
  $('.fold-toggle').on('click', onFoldToggleClick);
  $('.task-form').on('submit', onTaskAdd);
  $('.task-reset').on('click', onTaskReset);
  $('.task-list').on('change', '.task-check', onTaskCheck);
  $('.level-select').on('change', onLevelChange);
  $('.start-begin').on('click', onStartClick);
  loadTasks();
  renderScore();
  renderTaskList(tasks);
});
