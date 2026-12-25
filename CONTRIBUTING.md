# Contributing

[English](CONTRIBUTING.md) | [日本語](CONTRIBUTING.ja.md)

## Development

```bash
npm ci
npm run typecheck
npm test
npm run check        # layer boundaries + public-readiness scan
npm run format:check
```

- Keep the layering: `src/config` → `src/platform` → `src/domain` →
  `src/discord`. Only `src/discord` may import discord.js.
- User-facing strings belong in `src/domain/messages.ts`; command
  definitions in `src/discord/commands.ts`. Parity fixtures in
  `tests/fixtures/` must be updated deliberately, with the reason in
  the commit message.
- Do not widen the exact-variant gate (see `src/domain/variant.ts`).
- Never commit secrets, real user/guild/channel IDs, or production
  archive data. Test IDs must be obviously fake (e.g. `111...`).

## Commit messages

English Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`,
`chore:`, `refactor:`).
