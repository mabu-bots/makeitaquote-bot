# Parity checklist — makeitaquote-bot

[English](parity.en.md) | [日本語](parity.md)

Production behavior preserved in the redesign. Machine-checkable items
are enforced by tests against fixtures extracted from the original
source (`tests/fixtures/`); the rest are ported tests or code review.

## Commands (2)

| Item | Verification |
| --- | --- |
| Message context menu `Make it a Quote` (type 3) | `tests/parity.test.ts` vs `fixtures/commands.json` (dumped from original `buildCommands()`) |
| `/quote user text` — descriptions, required, `max_length=300` | same fixture, deep-equal |
| Registration: guild when `GUILD_ID` set, else global; on startup + `npm run deploy` | code review (`src/discord/commands.ts`, `src/discord/bot.ts`, `src/deploy.ts`) |

## User-facing strings

All Japanese replies (cooldown, busy, delete denied/failed, empty,
too-long with counts, generation failed, option descriptions, button
label) live in `src/domain/messages.ts` and are deep-compared against
`tests/fixtures/strings.json` in `tests/parity.test.ts`.

## Features

| Feature | Verification |
| --- | --- |
| 300-codepoint limit on both routes, no silent truncation | ported `tests/guard.test.ts` |
| Cooldown 10s/user, not consumed when busy-rejected | ported guard tests + code review |
| Max 2 concurrent renders, busy reply | ported guard tests |
| Delete button `quote-delete:<quoted>:<requester>`, only quoted/creator, stateless across restarts | ported `tests/quote-delete.test.ts` |
| Global display name (not nickname) | code review (`displayNameOf`) |
| Avatar fetch defenses (CDN allowlist, 10s, 5MB, content-type) + fallback avatar | ported `tests/avatar.test.ts` |
| Emoji tokenizing/rendering (Unicode ZWJ/skin-tone/flag/keycap, custom emoji, Twemoji/Discord CDN only, 5s/1MB, text fallback) | ported `tests/emoji.test.ts` |
| Wrap with Japanese kinsoku rules, size fitting, ellipsis truncation | ported `tests/wrap.test.ts` |
| Archive: `data/archive/*.png` + `index.jsonl`, 30 days / 1000 items, `QUOTE_ARCHIVE=on` (opt-in; default off), best-effort | ported `tests/quote-archive.test.ts` |
| `[exec]` one-line log, no body text, chars only | ported `tests/execution-log.test.ts` |
| Presence cycle (1-min alternate, Unix-minute parity, 200ms lead, JST) | ported `tests/presence-cycle.test.ts` |
| READY watchdog 120s / 30s interval / exit(1) | ported `tests/watchdog.test.ts` |
| Exact-variant gate | **changed mechanism, same policy**: hardcoded user ID → `EXACT_ALLOWED_USER_ID(S)` env, empty = exact disabled. `tests/config.test.ts` covers the gate truth table |

## Image rendering (1200×630)

Renderer/wrap/emoji/avatar code is carried over with layout constants
unchanged (avatar 640 wide, text width 596, quote max height 372,
line-height 1.42, name 29px; exact: credit `Make it a Quote#6660` 21px,
centerX 855, gap 30, slant 0.25, sizes [60,56,50,44,38,32,27], BT.709,
diagonal fog; standard: own-tag credit 17px, centerX 862, gap 22,
slant 0.2, sizes [62,56,50,44,38,32,27], BT.601 + contrast 1.06,
linear fade 280→620).

| Check | Verification |
| --- | --- |
| PNG signature + 1200×630, long-text render, fallback avatar 630×630, exact ≠ standard, default = standard | ported `tests/render.test.ts` |
| Pixel layout: black background, grayscale avatar area, bright quote/name block right-center, credit bottom-right, both variants | added `tests/render-pixels.test.ts` |
| Sample image generation without Discord | `npm run sample` (generic sample user) |

## Intentional differences from production

- Exact-allowed user is configuration, not a hardcoded ID (migration:
  set `EXACT_ALLOWED_USER_ID`; unset disables exact — safe default).
- Unused Zen Old Mincho font is not bundled (see
  `assets/fonts/LICENSES.md` for re-acquisition); rendering unaffected.
- Sample image uses a generic sample user instead of a personal name.
- `LOG_LEVEL`, config validation/typo warnings, graceful shutdown, and
  structured log prefixes added; `[exec]` and `[presence-cycle]` /
  `[watchdog]` line formats kept.
- Layered structure (`config/platform/domain/discord`) with boundary
  and public-readiness checks in CI.
