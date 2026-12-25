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

## Versioning

- Semantic Versioning. Tags are GPG-signed and named `vX.Y.Z` only.
- Record changes under `## [Unreleased]` in `CHANGELOG.md`; on release,
  rename that section to `## [X.Y.Z] - YYYY-MM-DD`.
- Keep every version mention (package definition, README, in-app display,
  tests) in sync with the tag. Never tag a version whose mentions are stale.
- Releases are created from the tag by `.github/workflows/release.yml`,
  which verifies that the tag matches the version definition and that the
  CHANGELOG section exists. Release notes come from that section and state
  whether the version is deployed / verified on real devices.
