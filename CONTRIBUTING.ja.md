# 貢献ガイド

[English](CONTRIBUTING.md) | [日本語](CONTRIBUTING.ja.md)

## 開発

```bash
npm ci
npm run typecheck
npm test
npm run check        # レイヤー境界 + 公開前スキャン
npm run format:check
```

- レイヤー分割を守ってください: `src/config` → `src/platform` → `src/domain` →
  `src/discord`。discord.js を import できるのは `src/discord` のみです。
- ユーザー向け文面は `src/domain/messages.ts`、コマンド定義は
  `src/discord/commands.ts` に置きます。`tests/fixtures/` のパリティ用フィクスチャは、
  理由をコミットメッセージに書いたうえで意図的に更新してください。
- exact バリアントのゲートを広げないでください（`src/domain/variant.ts` 参照）。
- 秘密情報、実在のユーザー/ギルド/チャンネル ID、本番のアーカイブデータを
  コミットしないでください。テスト用 ID は明らかに偽物と分かるもの
  （例: `111...`）を使ってください。

## コミットメッセージ

英語の Conventional Commits（`feat:`、`fix:`、`docs:`、`test:`、`chore:`、
`refactor:`）で書いてください。
