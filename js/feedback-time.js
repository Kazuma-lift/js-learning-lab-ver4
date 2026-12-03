// 意見箱の投稿回数制限で使う「日本時間の日付」と「リセット案内」処理を担当する
// 3つの関数をまとめたオブジェクトの名前を「feedbackTime」とする。
const feedbackTime = (function () {
  // 日本時間=UTC+9h_「9 * 60 * 60 * 1000」:9時間をミリ秒で表す。
  const jstOffsetMs = 9 * 60 * 60 * 1000;

  // 日本時間の日付を作る
  function getJstDateKey(date) {
    const jstDate = new Date(date.getTime() + jstOffsetMs);
    const month = jstDate.getUTCMonth() + 1;
    const day = jstDate.getUTCDate();
    return jstDate.getUTCFullYear()
      + '-' + (month < 10 ? '0' : '') + month
      + '-' + (day < 10 ? '0' : '') + day;
  }

  // リセットされる日付を作る
  function formatNextResetLabel(dateKey) {
    const parts = dateKey.split('-');
    const nextDate = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    // 主な処理はここ！　setUTCDate()：進めた日付、getUTCDate()：現在の日付の「日」を取得
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    return (nextDate.getUTCMonth() + 1) + '月' + nextDate.getUTCDate() + '日';
  }

  // 投稿上限のエラーメッセージを作る
  function createLimitMessage(dateKey) {
    return '本日の投稿上限（3件）に達しました。次回のリセットは'
      + formatNextResetLabel(dateKey)
      + ' 午前0時（日本時間）です。';
  }

  return {
    getJstDateKey: getJstDateKey,
    formatNextResetLabel: formatNextResetLabel,
    createLimitMessage: createLimitMessage,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = feedbackTime;
}
