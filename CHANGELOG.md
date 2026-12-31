# 変更履歴

## [Unreleased]

- ドキュメントを日本語正本へ統一した: `CONTRIBUTING.md`・`SECURITY.md`・`CODE_OF_CONDUCT.md`・`docs/parity.md` は日本語版を正本ファイル名、英語版を `.en.md` とし、言語切替・参照リンクを更新した（旧 `.ja.md` は廃止）。英語のみだった `CODE_OF_CONDUCT.md`・`docs/parity.md` は日本語訳を新規作成した

- READMEを日本語正本へ統一した: 日本語版を `README.md`、英語版を `README.en.md` とし、言語切替リンクを更新した（旧 `README.ja.md` は廃止）

- 依存関係の安定化機構を追加: CIで `npm run audit`（`npm audit --audit-level=high`）によりロックファイルの依存を監査し、Dependabotは週次でminor/patchをグループ化・majorは個別PRとし、更新・戻し手順をCONTRIBUTINGへ明記した

- `/quote` へ `color` オプションを追加: `color:true` でアバターをカラーのまま表示（standard描画のみ。exact描画と既定は従来どおりグレースケール）。類似プロジェクト Make it a Quote の color オプションの考え方を参考（出典: https://makeitaquote.ai/discord-bot/ ）
- バージョンを 1.2.0 へ

- イシューフォーム・PRテンプレートの表記を英日併記の統一形へそろえた。あわせて空イシューを無効化した（リポジトリ固有項目は保持）

- イシュー・プルリクエスト運用を全リポジトリ共通の形へ統一した（小さい話題ごとにイシューを一つ作成し、節目ごとにメモコメントを残す。イシューテンプレート3種、PRテンプレート、ラベル体系、CONTRIBUTINGの明記）。

## [1.1.0] - 2026-12-25

### Note

- 生成画像アーカイブの既定を有効から無効へ変更しました（安全側）。本文とユーザーIDを保存するため、従来どおり保存したい場合は `QUOTE_ARCHIVE=on` の明示 opt-in が必要です。不明値は警告つきで無効扱いになります

### General

- Enhance: README・CONTRIBUTING・SECURITY を英日二本立てに（英語が既定、日本語は `.ja.md`）
- Enhance: バージョン管理を共通形へ統一（SemVer、GPG署名タグ `vX.Y.Z`、タグ起点のReleaseワークフローでタグ・版表記・CHANGELOGの一致を検証）
- Enhance: CIを Node 22 / 24 / 26 と Windows のマトリクスにし、テストの再帰収集と0件ガードを追加
- Enhance: 公開前スキャンは検出値を再掲せず場所と種別だけを表示し、HEAD履歴の追加行も検査（対象0件も失敗扱い）
- Enhance: 境界チェックに対象0件ガード等を追加し、テスト前に古い dist を掃除

### Commands

- Enhance: 機能・コマンド・文面・画像レイアウトは従来と同一に、レイヤー分割（config / platform / domain / discord）と境界チェックを追加（docs/parity.md）
- Enhance: exact バリアントの許可ユーザーをコード内定数から環境変数 `EXACT_ALLOWED_USER_ID(S)` へ移行（未設定時は exact 無効の安全な既定値）

### Server

- Enhance: 設定検証・タイプミス警告・`LOG_LEVEL`・グレースフルシャットダウンを追加
- Enhance: 未使用の Zen Old Mincho フォントの同梱を終了し（取得手順は assets/fonts/LICENSES.md）、同梱フォントの OFL 1.1 ライセンス全文を追加
- Enhance: パリティテスト（コマンド定義・文面フィクスチャ照合、画像ピクセル照合）と設定・exact ゲートのテストを追加

### Verification

- テスト81件全通過。本番反映は未実施（初回タグ付けのみ）

## v1.0.0（2026-11-28）

リポジトリを作り直し、バージョンを振り直した最初のリリース。
