# Security Policy

[English](SECURITY.md) | [日本語](SECURITY.ja.md)

## Reporting a vulnerability

Please report security issues privately to the maintainer (for example
via GitHub's private vulnerability reporting if enabled on the
repository) rather than opening a public issue. Include reproduction
steps and the impact you observed.

## Notes for operators

- Keep `DISCORD_TOKEN` only in `.env` (git-ignored); never commit it.
- The "exact" rendering variant is indistinguishable from the original
  Make it a Quote bot. It is disabled unless `EXACT_ALLOWED_USER_ID(S)`
  is set, and even then only works via the message context-menu route.
  Think carefully before enabling it.
- Generated-image archiving under `data/archive/` is disabled by default;
  enable it only with `QUOTE_ARCHIVE=on` for abuse review. That directory
  contains user IDs and quoted text, so restrict its permissions.
- Avatar/emoji image fetching is restricted to an HTTPS host allowlist
  with timeout and size caps; do not widen it without review.
