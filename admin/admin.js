let adminPosts = [];
let selectedPostId = '';

function showAdminMessage(message, isError) {
  const $messageElement = $('.admin-message');
  $messageElement.text(message);
  $messageElement.toggleClass('is-error', isError === true);
}

function formatAdminTime(timestamp) {
  if (!timestamp || typeof timestamp.toDate !== 'function') {
    return '—';
  }
  return timestamp.toDate().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
}

function fillAdminStatusOptions(selectedStatus) {
  const $statusSelect = $('.admin-status');
  $statusSelect.empty();
  feedbackBackend.statuses.forEach(function (status) {
    const $option = $('<option>');
    $option.val(status);
    $option.text(status);
    if (status === selectedStatus) {
      $option.prop('selected', true);
    }
    $statusSelect.append($option);
  });
}

function renderAdminDetail() {
  let post = null;
  adminPosts.forEach(function (storedPost) {
    if (storedPost.id === selectedPostId) {
      post = storedPost;
    }
  });
  const $emptyMessage = $('.admin-empty');
  const $detailBody = $('.admin-detail-body');
  if (!post) {
    $emptyMessage.prop('hidden', false);
    $detailBody.prop('hidden', true);
    return;
  }
  $emptyMessage.prop('hidden', true);
  $detailBody.prop('hidden', false);
  $('.admin-meta').text(post.category
    + ' / 投稿 ' + formatAdminTime(post.createdAt)
    + ' / ステータス変更 ' + formatAdminTime(post.statusChangedAt));
  $('.admin-post-body').text(post.body);
  fillAdminStatusOptions(post.status);
}

function renderAdminList() {
  const $list = $('.admin-list');
  $list.empty();
  if (adminPosts.length === 0) {
    const $emptyMessage = $('<li>');
    $emptyMessage.text('投稿はまだありません。');
    $list.append($emptyMessage);
    renderAdminDetail();
    return;
  }
  adminPosts.forEach(function (post) {
    const $listItem = $('<li>');
    const $button = $('<button>', { type: 'button', class: 'admin-post' });
    if (post.id === selectedPostId) {
      $button.addClass('is-selected');
    }
    $button.text(post.category + ' / ' + formatAdminTime(post.createdAt) + ' / ' + post.status);
    $button.on('click', function () {
      selectedPostId = post.id;
      renderAdminList();
    });
    $listItem.append($button);
    $list.append($listItem);
  });
  renderAdminDetail();
}

let isListeningPosts = false;

function showAdminBoard() {
  $('.admin-login').prop('hidden', true);
  $('.admin-board').prop('hidden', false);
  if (isListeningPosts) {
    return;
  }
  isListeningPosts = true;
  feedbackBackend.watchPosts(function (posts) {
    adminPosts = posts;
    let hasSelectedPost = false;
    posts.forEach(function (post) {
      if (post.id === selectedPostId) {
        hasSelectedPost = true;
      }
    });
    if (!hasSelectedPost) {
      selectedPostId = posts.length > 0 ? posts[0].id : '';
    }
    renderAdminList();
  }, function (error) {
    const isDenied = error && error.code === 'permission-denied';
    showAdminMessage(isDenied
      ? '管理者として登録されたアカウントだけが投稿を閲覧できます。'
      : '投稿一覧を取得できませんでした。', true);
  });
}

$('.admin-login-button').on('click', function () {
  showAdminMessage('', false);
  feedbackBackend.signInWithGitHub().then(function () {
    showAdminBoard();
  }).catch(function (error) {
    if (error && error.code === 'auth/unauthorized-domain') {
      showAdminMessage('このアドレスではログインできません。ローカルでは http://localhost:8765/admin/ で開いてください。', true);
      return;
    }
    showAdminMessage(error && error.message ? error.message : 'ログインできませんでした。', true);
  });
});

$('.admin-save').on('click', function () {
  if (!selectedPostId) {
    return;
  }
  const status = $('.admin-status').val();
  feedbackBackend.updateStatus(selectedPostId, status).then(function () {
    showAdminMessage('ステータスを更新しました。', false);
  }).catch(function (error) {
    const isDenied = error && error.code === 'permission-denied';
    showAdminMessage(isDenied
      ? 'ステータスを変更できるのは管理者だけです。'
      : 'ステータスを更新できませんでした。', true);
  });
});

try {
  feedbackBackend.watchAuth(function (user) {
    if (user) {
      showAdminBoard();
    }
  });
} catch (error) {
  showAdminMessage(error && error.message ? error.message : '管理画面を開始できませんでした。', true);
}
