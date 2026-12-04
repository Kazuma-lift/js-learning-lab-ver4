# JavaScript Learning Lab｜Ver.4

## （1）制作アプリのタイトル

「JavaScript Learning Lab｜Ver.4」

## （2）制作アプリの説明

JavaScript初心者が、アプリの操作を通してコードの処理過程を視覚的に学べるWebアプリ。

- 画面左側でアプリを操作すると、右側にJavaScriptの実行コード・変数の変化・処理ログ・解説が段階的に表示される。
- さまざまなWebアプリの操作を通してJavaScriptの処理を学べる。タスク管理アプリでは、`localStorage` を使ったデータの保存・復元を体験できる。
- **Ver.4では「意見箱」を追加。** 学習機能はログイン不要のまま、意見箱を開く際にGitHub認証を行い、意見・不具合報告・機能リクエストを送信できる。
- コードを自分で読み解き、処理の仕組みや妥当性を理解して、AIに適切な修正指示を出せるようになることを目指す。

## （3）Ver変更ログ

### Ver.4：意見箱・Firebase連携・運営管理機能

- **意見箱の追加：** スタート画面と学習画面のヘッダーから、サイト内の意見箱画面を開けるようにした。
- **投稿カテゴリ：** 「リアルタイム意見箱」「不具合報告フォーム」「機能リクエスト」の3種類。本文は最大5,000文字で、対象LEVELの選択欄は設けない。
- **GitHub認証：** 意見箱を利用するときだけFirebase AuthenticationでGitHubログインを確認する。通常の学習機能にはログインを要求しない。
- **投稿の保存：** Cloud Firestoreの `feedbackPosts` に投稿を保存し、`feedbackDaily` でユーザー別・日付別の投稿件数を管理する。
- **投稿回数制限：** 1アカウントにつき日本時間で1日3件まで。投稿と件数の更新にはトランザクションを利用し、Firestore Security Rulesでも制限する。上限到達時はリセット日時を表示し、送信ボタンを無効化する。
- **管理画面：** 一般向けの学習画面とは別に管理画面を作成。管理者UIDでアクセスを制限し、投稿一覧・本文の確認と、5種類の対応ステータス（未確認／検討中／対応中／対応済み／見送り）の変更に対応した。
- **日時と安全性：** 投稿・ステータス変更の日時を記録。投稿内のHTML・JavaScriptは実行せず、文字列として安全に表示する。
- **動作確認：** Firestore Security Rulesを反映し、意見箱の投稿動作とデータベースへの保存を確認した。
- **公開用設定の分離：** 実際のFirebase接続設定を記載する `js/firebase-config.local.js` はGitの管理対象から除外し、サンプルの `js/firebase-config.example.js` を用意した。

### Ver.3：タスク管理の保存・復元（継続機能）

- **保存のタイミング：** 保存ボタンは設けず、タスクの追加や完了・未完了の切り替え直後に最新の配列を保存する。
- **復元と削除：** 保存データがあれば一覧を復元し、なければ初期の4件を表示する。リセット時には一覧と保存データを削除し、再読み込みすると初期の4件に戻る。
- **学習画面の動作：** タスク管理では結果をすぐに表示し、解説は「1つ進む」または「再生」で進める。じゃんけんは従来どおり2秒間隔で進む。
- **実行ログ：** タスク管理は過去の記録から実行コード・変数・解説を見返せる。じゃんけんの仕様は維持した。
- **命名規則：** 変数・関数・引数・プロパティはcamelCase、jQueryオブジェクトの変数は `$` 付き、HTMLの `id`・`class` はkebab-caseを基本とし、既存コードとの互換性を優先する。

## （4）今後の開発ロードマップ・残タスク

### 優先1：Ver.4の動作確認・調整

- **日付変更時の画面更新：** 投稿上限に達したまま画面を開き続けた場合も、日本時間の午前0時以降に送信ボタンを再び使えるようにする。
- **日付境界・認証の最終確認：** JST午前0時前後のSecurity Rulesの動作、および管理画面での権限制御・ステータス更新を実環境で確認する。PCの時刻がずれた場合の投稿エラーも確認事項とする。

### 将来の実装：投稿の自動非表示・自動削除（延期中）

- **保存ルール：** 「未確認」「検討中」は最後の対象イベントから30日間変化がなければ非表示。「対応中」は原則保存。「対応済み」「見送り」はステータス変更から1ヶ月後に非表示。
- **2段階削除：** 非表示からさらに30日後に完全削除する。復元時の扱いなど詳細仕様は未決定。
- **実装方式：** GitHub Actionsの採用は見送り。将来、Firebase BlazeプランのCloud Functions・Cloud Scheduler・Firestore TTLなどを検討する。

### 追加機能の検討候補（導入未決定）

- **利用状況の分析：** GA4によるアクティブユーザー数・LEVEL別アクセス数などの計測や、管理画面への統計表示。
- **荒らし対策の強化：** App Check、アカウントの投稿停止、追加の利用状況監視。
- **管理画面の改善：** 投稿の検索・絞り込みなど、必要に応じた操作性の向上。

## （5）フォルダ構成・ファイルの役割

```text
JS-Learning-Lab/
│
├── index.html
│   # 目的と役割：学習画面・意見箱のHTML構造とスクリプトの読み込み
│   # 連携：学習用JS、Firebase SDK、意見箱用JSを読み込む
│
├── css/
│   └── style.css
│       # 目的と役割：学習画面・意見箱のスタイルを管理
│       # 連携：index.htmlに適用
│
├── js/
│   │
│   ├── lab.js
│   │   # 目的と役割：LEVEL共通の再生・実行ログ・コード表示
│   │   # 連携：app.jsのLEVEL情報、janken.jsの画面描画
│   │
│   ├── janken.js
│   │   # 目的と役割：LEVEL 1のじゃんけん・勝敗・スコア管理
│   │   # 連携：学習パネルの表示をlab.jsへ渡す
│   │
│   ├── tasks.js
│   │   # 目的と役割：LEVEL 2のタスク管理、localStorageへの保存・復元・削除
│   │   # 連携：lab.jsの再生処理、app.jsのLEVEL情報
│   │
│   ├── app.js
│   │   # 目的と役割：LEVEL管理、スタート画面、画面切り替え、初期処理
│   │   # 連携：lab.js、janken.js、tasks.js、code-catalog.js
│   │
│   ├── code-catalog.js
│   │   # 目的と役割：コードカタログ関連の処理
│   │   # 連携：app.js
│   │
│   ├── feedback-time.js
│   │   # 目的と役割：日本時間の日付計算、投稿上限メッセージの生成
│   │   # 連携：firebase-backend.js、feedback.js、日付テスト
│   │
│   ├── firebase-backend.js
│   │   # 目的と役割：Firebase認証、投稿保存、件数管理、投稿監視、ステータス変更
│   │   # 連携：feedback.js、admin/admin.js、feedback-time.js、Firebase設定
│   │
│   ├── feedback.js
│   │   # 目的と役割：意見箱の開閉、ログイン案内、投稿、上限時の画面制御
│   │   # 連携：feedbackBackend、feedbackTime
│   │
│   ├── firebase-config.example.js
│   │   # 目的と役割：Firebase接続設定8項目の公開用サンプル
│   │   # 連携：実行時には読み込まない
│   │
│   └── firebase-config.local.js（ローカル専用・Git管理対象外）
│       # 目的と役割：実際のFirebase接続設定
│       # 連携：index.html、admin/index.htmlから読み込む
│       # 公開リポジトリには含めていない
│
├── admin/
│   │
│   ├── index.html
│   │   # 目的と役割：独立した運営管理ダッシュボードのHTML構造
│   │   # 連携：jQuery、Firebase SDK、共通JS、admin.jsを読み込む
│   │
│   ├── admin.js
│   │   # 目的と役割：投稿一覧・詳細表示、対応ステータスの変更
│   │   # 連携：feedbackBackend.watchPosts()、updateStatus()
│   │
│   └── admin.css
│       # 目的と役割：運営管理ダッシュボード専用のスタイル
│       # 連携：admin/index.htmlに適用
│
├── tests/
│   # 目的と役割：仕様どおりの動作を後から再確認し、
│   #             将来の変更による不具合を防ぐためのローカルテスト
│   # 連携：テスト対象のJS、firestore.rules、Firestoreエミュレーター
│   │
│   ├── jst-date.test.mjs
│   │   # 目的と役割：日本時間の日付計算と投稿上限メッセージを検証
│   │   #             日付処理の変更後も期待どおりか確認する
│   │   # 連携：feedback-time.js
│   │
│   └── firestore-rules.test.mjs
│       # 目的と役割：Security Rulesが意図どおり機能するか検証
│       #             将来Rulesを更新する際、本番反映前にローカルで再テストする
│       #             未認証・GitHub以外・投稿上限・管理者権限などを確認
│       # 連携：firestore.rules、Firestoreエミュレーター
│
├── firestore.rules
│   # 目的と役割：投稿・閲覧・更新のアクセス制御、入力検証
│   # 連携：Cloud Firestore、Firebase Authentication
│
├── firebase.json
│   # 目的と役割：Security Rulesの配置先とエミュレーター設定
│   # 連携：firestore.rules
│
├── package.json
│   # 目的と役割：ローカルテストの実行コマンドと必要なパッケージを定義
│   # 連携：tests/、Firebaseエミュレーター、package-lock.json
│   # 実行コマンド：npm run test:jst / npm run test:rules
│
├── package-lock.json
│   # 目的と役割：テスト用パッケージのバージョンと依存関係を固定・記録
│   #             将来も同じテスト環境を再現しやすくする
│   # 連携：package.json、npm install / npm ci
│
├── .gitignore
│   # 目的と役割：Firebase実設定、依存パッケージ、ログなどをGit管理から除外
│   # 連携：firebase-config.local.js、node_modules/など
│
├── mini PRD.md
│   # 目的と役割：プロジェクトの設計方針・命名規則の適用方針
│   # 連携：naming_rules.mdを参照
│
└── README.md
    # 目的と役割：アプリ概要、変更履歴、ロードマップ、ファイル構成の記録
    # 連携：プロジェクト全体の説明資料
```

### ファイル間の連携

```text
【学習機能】

index.html
    │
    ├── app.js ─────── LEVEL管理・画面切り替え
    │     │
    │     ├── lab.js ─────── 共通学習パネル
    │     ├── janken.js ──── LEVEL 1
    │     ├── tasks.js ───── LEVEL 2
    │     └── code-catalog.js
    │
    └── 意見箱画面
          │
          └── feedback.js
                │
                ├── feedback-time.js
                └── firebase-backend.js
                       │
                       ▼
                Firebase Authentication
                Cloud Firestore


【運営管理機能】

admin/index.html
        │
        ▼
    admin.js
        │
        ▼
  firebase-backend.js
        │
        ▼
    Cloud Firestore
        │
        └── firestore.rules
              認証・権限・投稿制限を判定
```

### 補足事項

- **学習機能と意見箱の分離：** `lab.js`、`janken.js`、`tasks.js`、`app.js` は意見箱の処理を直接参照しない。
- **Firebase処理の共通化：** `firebase-backend.js` を、一般向け意見箱と管理画面で共用する。
- **設定ファイルの公開制限：** `firebase-config.local.js` はローカル専用であり、GitHubには含めない。
- **旧ファイル：** `js/script.js` は役割別のファイルへ分割されたため削除済み。
- **命名規則：** `naming_rules.md` v1.0を基準とする。既存コードとの互換性を優先する。
- ・変数・定数・関数・引数・プロパティは `camelCase`、関数は可能な範囲で動詞から始める。
- ・真偽値は `is` / `has` / `can` などで状態が分かる名前。
- ・jQueryオブジェクトを持つ変数は先頭に `$` を付ける。
- ・HTMLの `id`・`class` は `kebab-case`、状態クラスは `.is-*` に揃える。
- ・意味が分かりにくい名前やむやみな略語を避け、同じ概念には同じ単語を使う。
- ・既存コードを壊さないことを優先し、定着した名前（タスクの `done` など）や標準API・データ形式で決まった名前は変えない。
