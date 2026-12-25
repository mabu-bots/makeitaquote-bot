# 変更履歴

## [Unreleased]

- README・CONTRIBUTING・SECURITY を英日二本立てにした（英語が既定、日本語は `.ja.md`）。

## v1.1.0（2026-12-12）

公開可能な設計への再設計。機能・コマンド・文面・画像レイアウトは従来と同一
（[docs/parity.md](docs/parity.md)）。

### 変更

- レイヤー分割（config / platform / domain / discord）と境界チェックを追加
- exact バリアントの許可ユーザーをコード内定数から環境変数
  `EXACT_ALLOWED_USER_ID(S)` へ移行（未設定時は exact 無効の安全な既定値）
- 設定検証・タイプミス警告・`LOG_LEVEL`・グレースフルシャットダウンを追加
- 未使用の Zen Old Mincho フォントの同梱を終了（取得手順は
  assets/fonts/LICENSES.md）。同梱フォントの OFL 1.1 ライセンス全文を追加
- 公開前スキャン（秘密・個人インフラ情報）を CI に追加

### 追加

- パリティテスト（コマンド定義・文面フィクスチャ照合、画像ピクセル照合）
- 設定・exact ゲートのテスト

## v1.0.0（2026-11-28）

リポジトリを作り直し、バージョンを振り直した最初のリリース。
