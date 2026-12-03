// LEVEL 1 じゃんけんの計算、画面表示、ステップの組み立てを担当する。
// 学習パネルに載せる関数（getPlayerHand、decideCpuHand、judge、updateScore、resetScore）もここにある。
// このファイルから使う名前：quote、startRound、isGameLocked（lab.js）、currentLevel（app.js）。

const hands = ['グー', 'チョキ', 'パー'];

const scores = {
  win: 0,
  lose: 0,
  draw: 0,
};

function getPlayerHand(hand) {
  const playerHand = hand;
  return playerHand;
}

function decideCpuHand() {
  const index = Math.floor(Math.random() * hands.length);
  const cpuHand = hands[index];
  return {
    index: index,
    cpuHand: cpuHand,
  };
}

function judge(playerHand, cpuHand) {
  if (playerHand === cpuHand) {
    return '引き分け';
  }
  if (
    (playerHand === 'グー' && cpuHand === 'チョキ') ||
    (playerHand === 'チョキ' && cpuHand === 'パー') ||
    (playerHand === 'パー' && cpuHand === 'グー')
  ) {
    return '勝ち';
  }
  return '負け';
}

function updateScore(result) {
  if (result === '勝ち') {
    scores.win += 1;
  } else if (result === '負け') {
    scores.lose += 1;
  } else {
    scores.draw += 1;
  }
}

function resetScore() {
  scores.win = 0;
  scores.lose = 0;
  scores.draw = 0;
}

function renderDisplayedScore(score) {
  $('.score-win').text(String(score.win));
  $('.score-lose').text(String(score.lose));
  $('.score-draw').text(String(score.draw));
}

function renderAppAt(round, index) {
  // タスク管理のAPPは操作の直後に更新済み。ステップを前後させても表示は変えない。
  if (round.level === '2') {
    return;
  }
  if (round.kind === 'reset') {
    $('.hand-button').removeClass('is-selected').attr('aria-pressed', 'false');
    $('.player-hand').text('—');
    $('.cpu-hand').text('—');
    renderJudgment('');
    renderDisplayedScore(round.scoreAfter);
    return;
  }
  markSelected(round.playerHand);
  $('.player-hand').text(round.playerHand);
  $('.cpu-hand').text(index >= 1 ? round.cpuHand : '—');
  renderJudgment(index >= 2 ? round.result : '');
  renderDisplayedScore(index >= 3 ? round.scoreAfter : round.scoreBefore);
}

function renderScore() {
  renderDisplayedScore(scores);
}

function scoreRows(before, after) {
  return [
    {
      name: 'scores.win',
      value: before.win + ' → ' + after.win,
      changed: before.win !== after.win,
    },
    {
      name: 'scores.lose',
      value: before.lose + ' → ' + after.lose,
      changed: before.lose !== after.lose,
    },
    {
      name: 'scores.draw',
      value: before.draw + ' → ' + after.draw,
      changed: before.draw !== after.draw,
    },
  ];
}

function copyScores() {
  return {
    win: scores.win,
    lose: scores.lose,
    draw: scores.draw,
  };
}

function buildPlaySteps(round) {
  const judgmentSnippet = round.result === '引き分け'
    ? "return '引き分け'"
    : round.result === '勝ち'
      ? "return '勝ち'"
      : "return '負け'";
  const scoreSnippet = round.result === '勝ち'
    ? 'scores.win += 1'
    : round.result === '負け'
      ? 'scores.lose += 1'
      : 'scores.draw += 1';

  return [
    {
      code: getPlayerHand,
      snippets: ['const playerHand'],
      title: 'プレイヤーの手を取得',
      what: '押したボタンの文字を、playerHand という変数に入れています。変数は、値に名前を付けて覚えておく入れ物です。',
      why: 'この後の勝敗判定で、あなたの手が何かを参照するためです。',
      logValue: round.playerHand,
      variables: [
        { name: 'playerHand', value: '未定 → ' + quote(round.playerHand), changed: true },
      ],
    },
    {
      code: decideCpuHand,
      snippets: ['Math.floor'],
      title: 'CPUの手を決定',
      what: 'Math.random() は 0 以上 1 未満の小数を作ります。それを手の数だけ倍にして小数を切り捨てると、0、1、2 のどれかになります。hands はグー・チョキ・パーを並べたもので、その番号の手を CPU の手にしています。',
      why: 'CPU の手を、実行のたびに選び直すためです。',
      logValue: round.cpuHand,
      variables: [
        { name: 'index', value: '未定 → ' + round.cpuIndex, changed: true },
        { name: 'cpuHand', value: '未定 → ' + quote(round.cpuHand), changed: true },
      ],
    },
    {
      code: judge,
      snippets: [judgmentSnippet],
      title: '勝敗を判定',
      what: 'あなたの手と CPU の手が同じなら引き分けです。違う場合は、グーはチョキに勝ち、チョキはパーに勝ち、パーはグーに勝ちます。どの勝ち筋にも当てはまらなければ負けです。',
      why: '画面に出す前に、結果を「勝ち」「負け」「引き分け」のどれか一つに決めるためです。',
      logValue: round.result,
      variables: [
        { name: 'playerHand', value: quote(round.playerHand), changed: false },
        { name: 'cpuHand', value: quote(round.cpuHand), changed: false },
        { name: 'result', value: '未定 → ' + quote(round.result), changed: true },
      ],
    },
    {
      code: updateScore,
      snippets: [scoreSnippet],
      title: 'スコアを更新',
      what: '判定が勝ちなら勝ちの回数、負けなら負けの回数、引き分けなら引き分けの回数に 1 を足しています。回数は scores という名前でまとめて覚えています。',
      why: '1回ごとの結果に加えて、これまでの合計を画面に残すためです。',
      logValue: scoreText(round.scoreAfter),
      variables: scoreRows(round.scoreBefore, round.scoreAfter),
    },
  ];
}

function scoreText(score) {
  return '勝ち ' + score.win + ' / 負け ' + score.lose + ' / 引き分け ' + score.draw;
}

function markSelected(hand) {
  $('.hand-button').removeClass('is-selected').attr('aria-pressed', 'false');
  $('.hand-button').filter(function () {
    return $(this).attr('data-hand') === hand;
  }).addClass('is-selected').attr('aria-pressed', 'true');
}

function renderJudgment(result) {
  const $judgment = $('.judgment-value');
  $judgment.removeClass('is-win is-lose is-draw');
  if (result === '勝ち') {
    $judgment.text('勝ち').addClass('is-win');
  } else if (result === '負け') {
    $judgment.text('負け').addClass('is-lose');
  } else if (result === '引き分け') {
    $judgment.text('引き分け').addClass('is-draw');
  } else {
    $judgment.text('—');
  }
}

function onHandClick(event) {
  if (isGameLocked() || currentLevel !== '1') {
    return;
  }
  const hand = $(event.currentTarget).attr('data-hand');
  if (!hands.includes(hand)) {
    return;
  }

  const scoreBefore = copyScores();
  const playerHand = getPlayerHand(hand);
  const cpu = decideCpuHand();
  const result = judge(playerHand, cpu.cpuHand);
  updateScore(result);
  const round = {
    kind: 'play',
    playerHand: playerHand,
    cpuIndex: cpu.index,
    cpuHand: cpu.cpuHand,
    result: result,
    scoreBefore: scoreBefore,
    scoreAfter: copyScores(),
  };
  startRound(round, buildPlaySteps(round));
}

function onResetClick() {
  if (isGameLocked() || currentLevel !== '1') {
    return;
  }
  const scoreBefore = copyScores();
  resetScore();
  const round = {
    kind: 'reset',
    scoreBefore: scoreBefore,
    scoreAfter: copyScores(),
  };
  startRound(round, [
    {
      code: resetScore,
      snippets: ['scores.win = 0', 'scores.lose = 0', 'scores.draw = 0'],
      title: 'スコアをリセット',
      what: '勝ち・負け・引き分けの回数を、すべて 0 に戻しています。',
      why: '合計を消して、最初から数え直せるようにするためです。',
      logValue: scoreText(round.scoreAfter),
      variables: scoreRows(round.scoreBefore, round.scoreAfter),
    },
  ]);
}
