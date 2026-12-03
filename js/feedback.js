const feedbackCategories = [
  {
    name: 'リアルタイム意見箱',
    placeholder: '例：説明の「引き分け」の意味が、最初は分かりにくかったです。',
  },
  {
    name: '不具合報告フォーム',
    placeholder: '例：タスクを追加したあと、実行ログの3行目が別の操作のまま残っていました。',
  },
  {
    name: '機能リクエスト',
    placeholder: '例：コード一覧で、今開いているLEVELの項目だけを絞り込めると探しやすいです。',
  },
];

function showFeedbackMessage(message) {
  $('.feedback-message').text(message);
}

function setFeedbackPlaceholder() {
  const categoryName = $('.feedback-category').val();
  let index = 0;
  while (index < feedbackCategories.length) {
    if (feedbackCategories[index].name === categoryName) {
      $('.feedback-body').attr('placeholder', feedbackCategories[index].placeholder);
      return;
    }
    index += 1;
  }
}

function showFeedbackLogin() {
  $('.feedback-login').removeAttr('hidden');
  $('.feedback-form').attr('hidden', true);
}

function showFeedbackForm() {
  $('.feedback-login').attr('hidden', true);
  $('.feedback-form').removeAttr('hidden');
}

function applyFeedbackCount(count, dateKey) {
  if (count >= 3) {
    $('.feedback-submit').prop('disabled', true);
    showFeedbackMessage(feedbackTime.createLimitMessage(dateKey));
    return;
  }
  $('.feedback-submit').prop('disabled', false);
}

function refreshFeedbackCount() {
  return feedbackBackend.readTodayCount().then(function (result) {
    applyFeedbackCount(result.count, result.dateKey);
    return result;
  }).catch(function (error) {
    showFeedbackMessage(error && error.message ? error.message : '投稿状況を確認できませんでした。');
  });
}

function getFeedbackErrorMessage(error) {
  if (error && error.code === 'daily-limit') {
    return error.message;
  }
  if (error && error.code === 'auth/popup-closed-by-user') {
    return 'ログインを完了できませんでした。';
  }
  if (error && error.code === 'auth/unauthorized-domain') {
    return 'このアドレスではログインできません。ローカルでは http://localhost:8765/ で開いてください。';
  }
  if (error && error.code === 'auth/popup-blocked') {
    return 'ログイン画面を開けませんでした。ポップアップを許可して、もう一度押してください。';
  }
  if (error && error.message) {
    return error.message;
  }
  return '送信できませんでした。通信または権限の設定を確認してください。';
}

function openFeedback() {
  $('.feedback-screen').removeAttr('hidden');
  showFeedbackMessage('');
  let user = null;
  try {
    user = feedbackBackend.getCurrentUser();
  } catch (error) {
    showFeedbackLogin();
    showFeedbackMessage(getFeedbackErrorMessage(error));
    return;
  }
  if (!user) {
    showFeedbackLogin();
    return;
  }
  showFeedbackForm();
  refreshFeedbackCount();
}

function closeFeedback() {
  $('.feedback-screen').attr('hidden', true);
}

$(function () {
  if ($('.feedback-screen').length === 0) {
    return;
  }
  let index = 0;
  while (index < feedbackCategories.length) {
    $('.feedback-category').append($('<option>', {
      value: feedbackCategories[index].name,
      text: feedbackCategories[index].name,
    }));
    index += 1;
  }
  setFeedbackPlaceholder();
  $('.feedback-category').on('change', setFeedbackPlaceholder);
  $('.feedback-open').on('click', openFeedback);
  $('.feedback-close').on('click', closeFeedback);
  $('.feedback-login-button').on('click', function () {
    showFeedbackMessage('');
    feedbackBackend.signInWithGitHub().then(function () {
      showFeedbackForm();
      return refreshFeedbackCount();
    }).catch(function (error) {
      showFeedbackMessage(getFeedbackErrorMessage(error));
    });
  });
  $('.feedback-form').on('submit', function (event) {
    event.preventDefault();
    const category = $('.feedback-category').val();
    const body = $('.feedback-body').val();
    $('.feedback-submit').prop('disabled', true);
    showFeedbackMessage('');
    feedbackBackend.submitPost(category, body).then(function (result) {
      $('.feedback-body').val('');
      if (result.count >= 3) {
        applyFeedbackCount(result.count, result.dateKey);
        return;
      }
      showFeedbackMessage('送信しました。');
      $('.feedback-submit').prop('disabled', false);
    }).catch(function (error) {
      if (error && error.code === 'daily-limit') {
        const dateKey = feedbackTime.getJstDateKey(new Date());
        applyFeedbackCount(3, dateKey);
        return;
      }
      showFeedbackMessage(getFeedbackErrorMessage(error));
      return refreshFeedbackCount();
    });
  });
  try {
    feedbackBackend.watchAuth(function (user) {
      if ($('.feedback-screen').is('[hidden]')) {
        return;
      }
      if (!user) {
        showFeedbackLogin();
        return;
      }
      showFeedbackForm();
      refreshFeedbackCount();
    });
  } catch (error) {
    // 設定ファイルが無い状態でも、学習画面は開けるようにする。
    if (error && (error.code === 'missing-config' || error.code === 'missing-sdk')) {
      return;
    }
    console.error(
      '意見箱の初期化に失敗しました。',
      error && error.code ? error.code : 'unknown',
      error && error.message ? error.message : ''
    );
    throw error;
  }
});
