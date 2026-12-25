# makeitaquote-bot

[English](README.md) | [日本語](README.ja.md)

## 概要

メッセージを「Make it a Quote」風の名言画像 (1200×630 PNG) にする Discord Bot です。
TypeScript + discord.js v14 / @napi-rs/canvas。

![サンプル](docs/sample.png)

入口は2つあります。

- **メッセージの右クリック →「Make it a Quote」** : 実在する発言をそのまま画像にします
- **`/quote user:<ユーザー> text:<文章>`** : 任意の文章をその人の発言のように描く、いわゆる捏造用です

どちらの入口でも、生成した画像には **削除ボタン (🗑️ 削除する)** が付き、引用された本人と作成者だけがその場で消せます。

> ⚠️ **注意**: これは言っていないことを言ったことにする、お遊び用の捏造画像ジェネレータです。
> 内輪の冗談として楽しむ範囲で使ってください。本人が言っていない発言を本物らしく見せて
> 第三者を欺く用途には使わないでください。

## レンダリングの2バリアントと高精度版のゲート

| バリアント | 内容 |
| --- | --- |
| exact | 本家 (Make it a Quote) と完全一致を目指した高精度版。クレジット表記・色・余白・アバター配置まで本家準拠 |
| standard | 本家と見分けがつく従来版。クレジットはこの Bot 自身のタグ表記、色味と余白も本家とは変えてある |

**exact が使われるのは「メッセージの右クリック経路」かつ「`EXACT_ALLOWED_USER_ID(S)` に設定されたユーザー本人の操作」のときだけ** です。
`/quote` は誰の名前でも任意の文章を捏造できるため、本家と完全に見分けがつかない画像が出ると悪用時に本物と区別できなくなります。
実発言の右クリックは元メッセージが実在しますが、それでも操作できるのは許可ユーザー本人に限ります。
**`EXACT_ALLOWED_USER_ID(S)` 未設定（既定）では exact は無効で、全件 standard になります。**

## コマンド

| コマンド | 種別 | 説明 |
| --- | --- | --- |
| Make it a Quote | メッセージコマンド (右クリック) | 対象メッセージの本文を、その発言者の名言画像にする |
| /quote | スラッシュコマンド | `user` (必須) のアバター・表示名で、`text` (必須・最大300文字) の名言画像を作る |

コマンドは起動時に自動登録されます (GUILD_ID 設定時はそのギルドへ、未設定ならグローバル)。手動登録は `npm run deploy` でもできます。

Bot に必要な権限は「メッセージを送信」「ファイルを添付」のみで、特権 Intent は使いません (Intent は Guilds のみ)。
招待スコープは `bot` と `applications.commands` です。

## 表示名とアバター

- 表示名は **グローバル表示名** を使います (本家がサーバーニックネームではなくグローバル表示名で描画するため)
- アバターは Discord CDN からのみ取得します (https + ホスト許可リスト、10秒タイムアウト、5MB 上限、Content-Type チェック)。取得できない場合は名前から決まる色のグラデーションに頭文字を描いた代替アバターになります
- 絵文字は Unicode 絵文字 (ZWJ 結合・肌色・国旗・キートップ対応) と Discord カスタム絵文字を画像として描画します。画像は Twemoji (jsDelivr) と Discord CDN からのみ取得し (5秒タイムアウト、1MB 上限)、取得できなければ文字のまま描画します

## 利用制限

| 制限 | 値 | 備考 |
| --- | --- | --- |
| テキスト最大文字数 | 300文字 | コードポイント単位。/quote はオプション上限でも強制し、右クリック経路でも超過はエラーで返す (黙って切り捨てない) |
| クールダウン | 10秒 / ユーザー | 混雑で弾かれた場合は消費しない |
| 同時描画数 | 2件まで | 超えた分は「混み合っています」で返す |

## 生成画像のアーカイブ

不適切利用の確認のため、生成した PNG とメタ情報 (生成時刻・経路・ギルド/チャンネル/メッセージ ID・作成者・引用された人・テキスト) をサーバー側に保存できます。ユーザー ID と引用テキストを保存するため、**既定では無効** (opt-in) です。

- 保存先: `data/archive/` (環境変数 `QUOTE_ARCHIVE_DIR` で変更可)
- メタ情報: `index.jsonl` (1行1件の JSON)
- 保持: 30日 かつ 最大1,000件 (古い順に削除。index.jsonl 自体は残ります)
- 有効化: 環境変数 `QUOTE_ARCHIVE=on` (既定では無効)
- 保存に失敗しても画像生成自体は成功扱いになります

## 運用まわり

- **プレゼンス・サイクル**: Playing 表示を1分ごとに「起動して N分 / 現在時刻 HH:MM JST」で切り替えます (境界の200ms前に先行送信)
- **実行ログ**: コマンド実行ごとに `[exec]` 形式の1行ログを出します。本文そのものは残さず、文字数だけを記録します
- **READY ウォッチドッグ**: ログイン後に READY が120秒来ない (または喪失したまま120秒経つ) と、プロセスを終了してスーパーバイザ (pm2/systemd) に再起動させます
- **グレースフルシャットダウン**: SIGINT/SIGTERM でプレゼンス・ウォッチドッグを止め、クライアントを切断して終了します
- **ログレベル**: `LOG_LEVEL` (debug/info/warn/error、既定 info)

## クイックスタート

前提: Node.js 22 以上。

```bash
npm ci
cp .env.example .env   # DISCORD_TOKEN と CLIENT_ID を設定
npm run build
npm start
```

Discord に接続せず描画だけ確認する場合は `npm run sample` で `docs/sample.png` を生成できます。

## 環境変数

| 変数 | 必須 | 説明 |
| --- | --- | --- |
| DISCORD_TOKEN | ✅ | Bot のトークン |
| CLIENT_ID | ✅ | アプリケーション ID (コマンド登録用) |
| GUILD_ID | | 設定するとそのギルドにのみコマンドを登録 (開発用)。未設定ならグローバル登録 |
| EXACT_ALLOWED_USER_ID | | exact バリアントを使えるユーザー ID (単数)。未設定なら exact 無効 |
| EXACT_ALLOWED_USER_IDS | | 同上、カンマ区切りで複数指定可 |
| QUOTE_ARCHIVE | | `on` / `true` / `1` で生成画像のアーカイブを有効化 (既定では無効) |
| QUOTE_ARCHIVE_DIR | | アーカイブ保存先 (既定: `data/archive`) |
| LOG_LEVEL | | `debug` / `info` / `warn` / `error` (既定: `info`) |

設定の検証は起動時に行われ、不正な ID や LOG_LEVEL は分かりやすいエラーで即終了します。
既知の変数名に似たタイプミス (例: `DISCORD_TOKNE`) は警告ログで知らせます。

## 開発

```bash
./build.sh          # 依存インストール → 型チェック → ビルド → テスト → 境界/公開チェック
npm test            # ビルド + Node 標準テストランナー
npm run check       # レイヤー境界 + 公開前スキャン
npm run sample      # Discord に接続せず docs/sample.png を生成
npm run deploy      # コマンドだけを手動登録
```

構成は `src/config` (設定) / `src/platform` (ログ・アーカイブ・ウォッチドッグ判定) /
`src/domain` (純ロジックと描画。discord.js 非依存) / `src/discord` (discord.js アダプタ) /
`src/index.ts` (合成ルート) のレイヤー分割で、依存方向は `scripts/check-boundaries.mjs` で強制します。

## フォントとライセンス

同梱フォントはどちらも **SIL Open Font License 1.1** です (詳細と取得手順は
[assets/fonts/LICENSES.md](assets/fonts/LICENSES.md)、ライセンス全文は
[assets/fonts/OFL.txt](assets/fonts/OFL.txt))。

- M PLUS Rounded 1c (引用文・発言者名)
- Noto Sans JP (クレジット・代替アバター)

コード本体は MIT License ([LICENSE](LICENSE)) です。

## 本番からの移行

- 環境変数は従来どおり (`DISCORD_TOKEN` / `CLIENT_ID` / `GUILD_ID` / `QUOTE_ARCHIVE` / `QUOTE_ARCHIVE_DIR`)。
  **追加で必須**: 従来の exact ゲート対象ユーザーを維持するには `EXACT_ALLOWED_USER_ID` にそのユーザー ID を設定してください
  (従来はコード内定数でした。未設定だと exact が無効化され、全件 standard になります)。
- アーカイブ形式 (`data/archive/*.png` + `index.jsonl`) は従来と同一で、そのまま引き継げます。
- コマンド定義・文面・画像レイアウトは従来と同一です ([docs/parity.md](docs/parity.md))。

## 既知の問題

レンダリング系の負荷が高い状態では、@napi-rs/canvas のネイティブ層でまれに SIGSEGV が発生することがあります。
通常のテスト実行範囲では発生しません。クールダウン10秒 + 同時描画2件で描画頻度は抑えられ、
スーパーバイザの自動再起動が安全網になります。

## 関連文書

- [貢献ガイド](CONTRIBUTING.ja.md)
- [セキュリティポリシー](SECURITY.ja.md)
- [変更履歴](CHANGELOG.md)
- [行動規範](CODE_OF_CONDUCT.md)（英語）
- [従来版との一致確認](docs/parity.md)（日本語）
