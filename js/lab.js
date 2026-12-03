// 学習パネル（JS LOG）の表示と、ステップの再生を担当する。
// 実行コード、変数、解説、実行ログと、再生・一時停止・前後移動をここへまとめている。
// ほかのファイルから使う名前：quote、startRound、showStepAt、stopAutoplay、isGameLocked、
// renderCode、renderCodeMessage、renderVariables、renderExplanation、showIdleLog、updatePlaybackControls、setControlsLocked。
// このファイルから使う名前：currentLevel（app.js）、renderAppAt（janken.js）。

let stepTimer = null;
let isAutoPlaying = false;
let currentRound = null;
let currentSteps = null;
let currentIndex = 0;
let pastLogs = [];
// タスク管理だけ、操作ごとのステップを残し、実行ログの記録からそのステップへ移れるようにする。
let logRounds = [];
let isHidingCurrentLogs = false;
const PLAY_INTERVAL = 2000;

function quote(value) {
  return '"' + value + '"';
}

function renderCode(fn, snippets) {
  const $code = $('.code-view');
  if ($code.length === 0) {
    return;
  }
  const lines = fn.toString().split('\n');
  $code.empty();
  lines.forEach(function (line) {
    const $line = $('<span>', {
      class: 'code-line',
      text: line.length ? line : ' ',
    });
    if (snippets.some(function (snippet) {
      return line.includes(snippet);
    })) {
      $line.addClass('is-active');
    }
    $code.append($line);
  });
  const codeElement = $code.get(0);
  const activeLine = $code.find('.is-active').get(0);
  if (codeElement && activeLine) {
    const lineTop = activeLine.offsetTop;
    const lineBottom = lineTop + activeLine.offsetHeight;
    if (lineTop < codeElement.scrollTop) {
      codeElement.scrollTop = lineTop;
    } else if (lineBottom > codeElement.scrollTop + codeElement.clientHeight) {
      codeElement.scrollTop = lineBottom - codeElement.clientHeight;
    }
  }
}

function renderCodeMessage(message) {
  const $code = $('.code-view');
  if ($code.length === 0) {
    return;
  }
  $code.empty();
  $code.append($('<span>', { class: 'code-line', text: message }));
}

function renderVariables(rows) {
  const $list = $('.var-list');
  if ($list.length === 0) {
    return;
  }
  $list.empty();
  rows.forEach(function (row) {
    const $row = $('<div>', { class: 'var-row' });
    $row.append($('<span>', { class: 'var-name', text: row.name }));
    const $value = $('<span>', { class: 'var-value', text: row.value });
    if (row.changed) {
      $value.addClass('is-changed');
    }
    $row.append($value);
    $list.append($row);
  });
}

function renderExplanation(title, what, why) {
  $('.explain-title').text(title);
  $('.explain-body').text(what);
  $('.explain-why').text(why);
}

function appendLogItem($list, count, name, value, active, target) {
  const $item = $('<li>', { class: active ? 'log-item is-active' : 'log-item' });
  let $content = $item;
  if (target) {
    $content = $('<button>', {
      type: 'button',
      class: 'log-jump',
      'data-round': String(target.roundIndex),
      'data-step': String(target.stepIndex),
    });
    if (active) {
      $content.attr('aria-current', 'step');
    }
    $item.addClass('is-jumpable');
    $item.append($content);
  }
  $content.append($('<span>', { class: 'log-step', text: String(count) }));
  $content.append($('<span>', { class: 'log-name', text: name }));
  $content.append($('<span>', { class: 'log-result', text: value }));
  $list.append($item);
}

function showIdleLog() {
  const $list = $('.log-list');
  if ($list.length === 0) {
    return;
  }
  $list.empty();
  $list.append($('<li>', {
    class: 'log-item is-empty',
    text: 'まだログはありません',
  }));
}

function setControlsLocked(locked) {
  $('.hand-button, .score-reset, .task-input, .task-add, .task-check, .task-reset, .level-select').prop('disabled', locked);
}

// タスク管理は続けて操作するため、ステップを自動で送らず、途中でも操作を止めない。
function isManualPlayback() {
  return currentLevel === '2';
}

function isGameLocked() {
  if (isManualPlayback()) {
    return false;
  }
  if (!currentSteps || currentSteps.length === 0) {
    return false;
  }
  if (isAutoPlaying) {
    return true;
  }
  return currentIndex < currentSteps.length - 1;
}

function updatePlaybackControls() {
  const hasSteps = Boolean(currentSteps && currentSteps.length > 0);
  const lastIndex = hasSteps ? currentSteps.length - 1 : 0;
  const atStart = !hasSteps || currentIndex <= 0;
  const atEnd = !hasSteps || currentIndex >= lastIndex;
  $('.playback-controls').toggleClass('is-playing', isAutoPlaying);
  $('.playback-first, .playback-back').prop('disabled', atStart);
  $('.playback-forward, .playback-last').prop('disabled', atEnd);
  $('.playback-play').prop('disabled', !hasSteps);
}

function findLogRound(round) {
  let roundIndex = 0;
  while (roundIndex < logRounds.length) {
    if (logRounds[roundIndex].round === round) {
      return logRounds[roundIndex];
    }
    roundIndex += 1;
  }
  return null;
}

function renderRoundLogs() {
  const $list = $('.log-list');
  if ($list.length === 0) {
    return;
  }
  $list.empty();
  let count = 0;
  logRounds.forEach(function (entry, roundIndex) {
    for (let stepIndex = 0; stepIndex <= entry.reached; stepIndex += 1) {
      count += 1;
      appendLogItem(
        $list,
        count,
        entry.steps[stepIndex].title,
        entry.steps[stepIndex].logValue,
        entry.round === currentRound && stepIndex === currentIndex,
        { roundIndex: roundIndex, stepIndex: stepIndex }
      );
    }
  });
  if (count === 0) {
    showIdleLog();
    return;
  }
  const listElement = $list.get(0);
  const activeItem = $list.find('.log-item.is-active').get(0);
  if (listElement && activeItem) {
    const itemTop = activeItem.getBoundingClientRect().top
      - listElement.getBoundingClientRect().top
      + listElement.scrollTop;
    const itemBottom = itemTop + activeItem.offsetHeight;
    if (itemTop < listElement.scrollTop) {
      listElement.scrollTop = itemTop;
    } else if (itemBottom > listElement.scrollTop + listElement.clientHeight) {
      listElement.scrollTop = itemBottom - listElement.clientHeight;
    }
  }
}

function renderPlaybackLog(index) {
  if (isManualPlayback()) {
    renderRoundLogs();
    return;
  }
  const $list = $('.log-list');
  if ($list.length === 0) {
    return;
  }
  $list.empty();
  let count = 0;
  pastLogs.forEach(function (entry) {
    count += 1;
    appendLogItem($list, count, entry.title, entry.logValue, false);
  });
  if (!isHidingCurrentLogs && currentSteps) {
    for (let stepIndex = 0; stepIndex <= index; stepIndex += 1) {
      count += 1;
      appendLogItem(
        $list,
        count,
        currentSteps[stepIndex].title,
        currentSteps[stepIndex].logValue,
        stepIndex === index
      );
    }
  }
  if (count === 0) {
    showIdleLog();
    return;
  }
  const listElement = $list.get(0);
  if (listElement) {
    listElement.scrollTop = listElement.scrollHeight;
  }
}

function showStepAt(index) {
  if (!currentSteps || !currentRound) {
    return;
  }
  currentIndex = index;
  if (isManualPlayback()) {
    const entry = findLogRound(currentRound);
    if (entry) {
      entry.reached = Math.max(entry.reached, index);
    } else {
      logRounds.push({ round: currentRound, steps: currentSteps, reached: index });
    }
  }
  const step = currentSteps[index];
  renderAppAt(currentRound, index);
  renderCode(step.code, step.snippets);
  renderVariables(step.variables);
  renderExplanation(step.title, step.what, step.why);
  renderPlaybackLog(index);
  updatePlaybackControls();
  setControlsLocked(isGameLocked());
}

function stopAutoplay() {
  if (stepTimer !== null) {
    clearTimeout(stepTimer);
    stepTimer = null;
  }
  isAutoPlaying = false;
  updatePlaybackControls();
  setControlsLocked(isGameLocked());
}

function scheduleAdvance() {
  if (stepTimer !== null) {
    clearTimeout(stepTimer);
  }
  stepTimer = setTimeout(function () {
    stepTimer = null;
    if (!isAutoPlaying || !currentSteps) {
      return;
    }
    if (currentIndex >= currentSteps.length - 1) {
      stopAutoplay();
      return;
    }
    showStepAt(currentIndex + 1);
    if (!isAutoPlaying || currentIndex >= currentSteps.length - 1) {
      stopAutoplay();
      return;
    }
    scheduleAdvance();
  }, PLAY_INTERVAL);
}

function beginAutoplay() {
  if (!currentSteps || currentSteps.length === 0 || isAutoPlaying) {
    return;
  }
  if (currentIndex >= currentSteps.length - 1) {
    isHidingCurrentLogs = false;
    showStepAt(0);
  }
  if (currentSteps.length === 1 || currentIndex >= currentSteps.length - 1) {
    stopAutoplay();
    return;
  }
  isAutoPlaying = true;
  updatePlaybackControls();
  setControlsLocked(isGameLocked());
  scheduleAdvance();
}

function commitPreviousRound() {
  if (currentSteps && !isHidingCurrentLogs) {
    currentSteps.forEach(function (step) {
      pastLogs.push({
        title: step.title,
        logValue: step.logValue,
      });
    });
  }
  isHidingCurrentLogs = false;
}

// アプリ本体の処理は操作の直後に確定する。
// じゃんけんは、APPとJS LOGが同じステップを2秒間隔で自動再生する。
// タスク管理は最初のステップだけを表示し、続きは再生操作で進める。
function startRound(round, steps) {
  if (isGameLocked()) {
    return;
  }
  stopAutoplay();
  if (isManualPlayback()) {
    logRounds.forEach(function (entry) {
      entry.reached = entry.steps.length - 1;
    });
    logRounds.push({ round: round, steps: steps, reached: 0 });
  } else {
    commitPreviousRound();
  }
  currentRound = round;
  currentSteps = steps;
  isHidingCurrentLogs = false;
  showStepAt(0);
  if (!isManualPlayback()) {
    beginAutoplay();
  }
}

function moveTo(index) {
  if (!currentSteps) {
    return;
  }
  if (index < 0 || index >= currentSteps.length || index === currentIndex) {
    return;
  }
  stopAutoplay();
  isHidingCurrentLogs = false;
  showStepAt(index);
}

function onPlayClick() {
  beginAutoplay();
}

function onPauseClick() {
  stopAutoplay();
}

function onFirstClick() {
  moveTo(0);
}

function onBackClick() {
  moveTo(currentIndex - 1);
}

function onForwardClick() {
  moveTo(currentIndex + 1);
}

function onLastClick() {
  if (!currentSteps) {
    return;
  }
  moveTo(currentSteps.length - 1);
}

function onLogJumpClick(event) {
  const roundIndex = Number($(event.currentTarget).attr('data-round'));
  const stepIndex = Number($(event.currentTarget).attr('data-step'));
  const entry = logRounds[roundIndex];
  if (!isManualPlayback() || !entry || !entry.steps[stepIndex]) {
    return;
  }
  stopAutoplay();
  currentRound = entry.round;
  currentSteps = entry.steps;
  isHidingCurrentLogs = false;
  showStepAt(stepIndex);
  $('.log-jump[data-round="' + roundIndex + '"][data-step="' + stepIndex + '"]').trigger('focus');
}

function onLogClearClick() {
  const wasPlaying = isAutoPlaying || stepTimer !== null;
  stopAutoplay();
  if (wasPlaying && currentSteps && currentIndex < currentSteps.length - 1) {
    isHidingCurrentLogs = false;
    showStepAt(currentSteps.length - 1);
  }
  pastLogs = [];
  logRounds = [];
  isHidingCurrentLogs = true;
  showIdleLog();
  updatePlaybackControls();
  setControlsLocked(isGameLocked());
}

function onFoldToggleClick(event) {
  const $button = $(event.currentTarget);
  const $block = $button.closest('.log-block');
  const expanded = $button.attr('aria-expanded') === 'true';
  $block.find('.fold-toggle').attr('aria-expanded', expanded ? 'false' : 'true');
  $block.toggleClass('is-folded', expanded);
}
