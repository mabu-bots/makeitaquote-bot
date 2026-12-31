# パリティチェックリスト — makeitaquote-bot

[English](parity.en.md) | [日本語](parity.md)

再設計では本番の挙動を保持しました。機械で確認できる項目は、元のソースから抽出したフィクスチャ（`tests/fixtures/`）に対するテストで強制し、残りは移植したテストまたはコードレビューです。

## コマンド（2件）

| 項目 | 検証 |
| --- | --- |
| メッセージコンテキストメニュー `Make it a Quote`（type 3） | `tests/parity.test.ts` と `fixtures/commands.json`（元の `buildCommands()` からダンプ） |
| `/quote user text` — 説明、必須、`max_length=300` | 同じフィクスチャ、深く一致 |
| 登録: `GUILD_ID` 設定時はギルド、そうでなければグローバル。起動時＋ `npm run deploy` | コードレビュー（`src/discord/commands.ts`、`src/discord/bot.ts`、`src/deploy.ts`） |

## ユーザー向け文字列

すべての日本語返信（クールダウン、ビジー、削除拒否・失敗、空、件数付きの長すぎ、生成失敗、オプション説明、ボタンラベル）は `src/domain/messages.ts` にあり、`tests/parity.test.ts` で `tests/fixtures/strings.json` と深く比較します。

## 機能

| 機能 | 検証 |
| --- | --- |
| 両経路での300コードポイント制限、暗黙の切り詰めなし | 移植した `tests/guard.test.ts` |
| ユーザーあたり10秒クールダウン、ビジー拒否時は消費しない | 移植したガードテスト＋コードレビュー |
| 最大2件の同時描画、ビジー返信 | 移植したガードテスト |
| 削除ボタン `quote-delete:<quoted>:<requester>`、引用対象・作成者のみ、再起動をまたいでステートレス | 移植した `tests/quote-delete.test.ts` |
| グローバル表示名（ニックネームではない） | コードレビュー（`displayNameOf`） |
| アバター取得の防御（CDN許可リスト、10秒、5MB、content-type）＋フォールバックアバター | 移植した `tests/avatar.test.ts` |
| 絵文字のトークン化・描画（Unicode ZWJ・肌色・旗・キーキャップ、カスタム絵文字、Twemoji/Discord CDNのみ、5秒/1MB、テキストフォールバック） | 移植した `tests/emoji.test.ts` |
| 日本語禁則ルールによる折り返し、サイズ調整、省略記号による切り詰め | 移植した `tests/wrap.test.ts` |
| アーカイブ: `data/archive/*.png` + `index.jsonl`、30日 / 1000件、`QUOTE_ARCHIVE=on`（オプトイン、既定は無効）、ベストエフォート | 移植した `tests/quote-archive.test.ts` |
| `[exec]` の1行ログ、本文テキストなし、文字数のみ | 移植した `tests/execution-log.test.ts` |
| プレゼンスサイクル（1分ごとに交互、Unix分のパリティ、200ms先行、JST） | 移植した `tests/presence-cycle.test.ts` |
| READYウォッチドッグ 120秒 / 30秒間隔 / exit(1) | 移植した `tests/watchdog.test.ts` |
| exactバリアントのゲート | **仕組みは変更、ポリシーは同一**: ハードコードされたユーザーID → `EXACT_ALLOWED_USER_ID(S)` 環境変数、空 = exact無効。`tests/config.test.ts` がゲートの真理値表をカバー |

## 画像描画（1200×630）

描画・折り返し・絵文字・アバターのコードは、レイアウト定数を変えずに引き継ぎました（アバター幅640、テキスト幅596、引用の最大高さ372、行の高さ1.42、名前29px。exact: クレジット `Make it a Quote#6660` 21px、centerX 855、gap 30、slant 0.25、サイズ [60,56,50,44,38,32,27]、BT.709、斜めの霧。standard: 自タグのクレジット17px、centerX 862、gap 22、slant 0.2、サイズ [62,56,50,44,38,32,27]、BT.601＋コントラスト1.06、線形フェード280→620）。

| チェック | 検証 |
| --- | --- |
| PNGシグネチャ＋1200×630、長文描画、フォールバックアバター630×630、exact ≠ standard、既定 = standard | 移植した `tests/render.test.ts` |
| ピクセル配置: 黒背景、グレースケールのアバター領域、右中央の明るい引用・名前ブロック、右下のクレジット、両バリアント | 追加した `tests/render-pixels.test.ts` |
| Discordなしのサンプル画像生成 | `npm run sample`（一般的なサンプルユーザー） |

## 本番との意図的な差分

- exactを許可するユーザーは設定であり、ハードコードされたIDではありません（移行: `EXACT_ALLOWED_USER_ID` を設定。未設定ではexactは無効 — 安全な既定値）。
- 未使用のZen Old Minchoフォントは同梱しません（再取得については `assets/fonts/LICENSES.md` 参照）。描画には影響しません。
- サンプル画像は個人名ではなく一般的なサンプルユーザーを使います。
- `LOG_LEVEL`、設定検証・タイプミス警告、グレースフルシャットダウン、構造化ログプレフィックスを追加しました。`[exec]` と `[presence-cycle]` / `[watchdog]` の行形式は保持します。
- CIでの境界チェックと公開準備チェックを伴うレイヤー構造（`config/platform/domain/discord`）。
