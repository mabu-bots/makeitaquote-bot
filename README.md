# makeitaquote-bot

[English](README.md) | [日本語](README.ja.md)

## Overview

A Discord bot that turns messages into "Make it a Quote"-style quote images (1200×630 PNG).
Built with TypeScript, discord.js v14, and @napi-rs/canvas.

![Sample](docs/sample.png)

There are two entry points:

- **Right-click a message → "Make it a Quote"**: renders an actual message as-is.
- **`/quote user:<user> text:<text>`**: renders arbitrary text as if that user had said it.

Either way, the generated image comes with a **delete button (🗑️)**, and only the quoted
person and the creator can delete it on the spot.

> ⚠️ **Note**: This is a playful fake-quote image generator — it makes it look like someone
> said something they did not say. Use it only as an in-group joke. Do not use it to deceive
> third parties by making fabricated statements look real.

## Rendering variants and the high-fidelity gate

| Variant  | Description                                                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| exact    | High-fidelity variant aiming to match the original Make it a Quote bot, including credit, colors, spacing, and avatar placement    |
| standard | The regular variant, visibly distinguishable from the original: the credit shows this bot's own tag, and colors and spacing differ |

**The exact variant is used only for the message context-menu route and only when the
operator is a user listed in `EXACT_ALLOWED_USER_ID(S)`.**
Because `/quote` can fabricate arbitrary text under anyone's name, an image indistinguishable
from the original would make abuse impossible to tell apart from the real thing. The
context-menu route quotes a real message, but even then it is limited to the allowed users
themselves. **When `EXACT_ALLOWED_USER_ID(S)` is unset (the default), exact is disabled and
every image uses standard.**

## Commands

| Command         | Type                           | Description                                                                                                                                                                                                         |
| --------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Make it a Quote | Message command (context menu) | Turns the target message into a quote image of its author                                                                                                                                                           |
| /quote          | Slash command                  | Creates a quote image with the avatar and display name of `user` (required) and `text` (required, max 300 characters); optional `color:true` keeps the avatar in color instead of grayscale (standard variant only) |

Commands are registered automatically at startup (to the guild when `GUILD_ID` is set,
otherwise globally). You can also register them manually with `npm run deploy`.

The bot only needs the "Send Messages" and "Attach Files" permissions and uses no privileged
intents (only the Guilds intent). Invite scopes are `bot` and `applications.commands`.

## Display names and avatars

- The **global display name** is used, matching the original bot, which renders the global
  display name rather than the server nickname.
- Avatars are fetched only from the Discord CDN (HTTPS with a host allowlist, 10-second
  timeout, 5 MB cap, Content-Type check). If fetching fails, a fallback avatar is drawn: a
  gradient whose color is derived from the name, with the initial letter on top.
- Emoji are rendered as images: Unicode emoji (including ZWJ sequences, skin tones, flags,
  and keycaps) and Discord custom emoji. Images come only from Twemoji (jsDelivr) and the
  Discord CDN (5-second timeout, 1 MB cap); if fetching fails, the characters are drawn as text.

## Usage limits

| Limit               | Value             | Notes                                                                                                                                     |
| ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Maximum text length | 300 characters    | Counted in code points. Enforced by the `/quote` option limit, and the context-menu route returns an error instead of silently truncating |
| Cooldown            | 10 seconds / user | Not consumed when a request is turned away due to congestion                                                                              |
| Concurrent renders  | Up to 2           | Additional requests get a "busy" reply                                                                                                    |

## Generated-image archive

For abuse review, generated PNGs and metadata (generation time, route, guild/channel/message
IDs, creator, quoted person, and text) can be stored on the server. This is **disabled by
default** (opt-in) because it stores user IDs and quoted text.

- Location: `data/archive/` (changeable via `QUOTE_ARCHIVE_DIR`)
- Metadata: `index.jsonl` (one JSON object per line)
- Retention: 30 days and at most 1,000 entries (oldest deleted first; `index.jsonl` itself is kept)
- Enable with `QUOTE_ARCHIVE=on` (disabled by default)
- If archiving fails, image generation still counts as successful

## Operations

- **Presence cycle**: the Playing status alternates every minute between uptime in minutes and
  the current time (HH:MM JST), sent 200 ms ahead of each boundary.
- **Execution log**: one `[exec]` line per command execution. The text itself is not logged,
  only its length.
- **READY watchdog**: if READY does not arrive within 120 seconds after login (or is lost for
  120 seconds), the process exits so a supervisor (pm2/systemd) restarts it.
- **Graceful shutdown**: SIGINT/SIGTERM stops the presence cycle and watchdog, disconnects the
  client, and exits.
- **Log level**: `LOG_LEVEL` (`debug`/`info`/`warn`/`error`, default `info`).

## Quick start

Requires Node.js 22 or later.

```bash
npm ci
cp .env.example .env   # set DISCORD_TOKEN and CLIENT_ID
npm run build
npm start
```

To check rendering without connecting to Discord, run `npm run sample` to generate
`docs/sample.png`.

## Configuration

| Variable               | Required | Description                                                                              |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------- |
| DISCORD_TOKEN          | ✅       | Bot token                                                                                |
| CLIENT_ID              | ✅       | Application ID (for command registration)                                                |
| GUILD_ID               |          | When set, commands are registered only to that guild (for development); otherwise global |
| EXACT_ALLOWED_USER_ID  |          | User ID allowed to use the exact variant (single). Unset disables exact                  |
| EXACT_ALLOWED_USER_IDS |          | Same as above, comma-separated for multiple users                                        |
| QUOTE_ARCHIVE          |          | `on` / `true` / `1` enables the generated-image archive (disabled by default)            |
| QUOTE_ARCHIVE_DIR      |          | Archive location (default: `data/archive`)                                               |
| LOG_LEVEL              |          | `debug` / `info` / `warn` / `error` (default: `info`)                                    |

Configuration is validated at startup; invalid IDs or `LOG_LEVEL` values exit immediately with
a clear error. Near-miss typos of known variable names (e.g. `DISCORD_TOKNE`) are reported as
warning logs.

## Development

```bash
./build.sh          # install deps -> typecheck -> build -> test -> boundary/public checks
npm test            # build + Node's built-in test runner
npm run check       # layer boundaries + public-readiness scan
npm run sample      # generate docs/sample.png without connecting to Discord
npm run deploy      # register commands manually
```

The code is split into layers: `src/config` (configuration), `src/platform` (logging,
archive, watchdog logic), `src/domain` (pure logic and rendering, no discord.js dependency),
`src/discord` (discord.js adapter), and `src/index.ts` (composition root). Dependency
direction is enforced by `scripts/check-boundaries.mjs`.

## Fonts and license

Both bundled fonts are under the **SIL Open Font License 1.1** (see
[assets/fonts/LICENSES.md](assets/fonts/LICENSES.md) for details and retrieval steps, and
[assets/fonts/OFL.txt](assets/fonts/OFL.txt) for the full license text).

- M PLUS Rounded 1c (quote text and speaker name)
- Noto Sans JP (credit and fallback avatar)

The code itself is under the MIT License ([LICENSE](LICENSE)).

## Migrating from a previous deployment

- Environment variables are unchanged (`DISCORD_TOKEN` / `CLIENT_ID` / `GUILD_ID` /
  `QUOTE_ARCHIVE` / `QUOTE_ARCHIVE_DIR`). **One addition is required to keep previous
  behavior**: set `EXACT_ALLOWED_USER_ID` to the user who was previously allowed the exact
  variant (it used to be a constant in code; without it, exact is disabled and everything
  uses standard).
- The archive format (`data/archive/*.png` + `index.jsonl`) is unchanged and can be carried over.
- Command definitions, message strings, and image layout are unchanged
  ([docs/parity.md](docs/parity.md), in Japanese).

## Known issues

Under heavy rendering load, @napi-rs/canvas can rarely segfault in its native layer. This does
not occur within normal test runs. The 10-second cooldown and the limit of 2 concurrent
renders keep rendering frequency low, and supervisor auto-restart acts as a safety net.

## Related documents

- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)
- [Changelog](CHANGELOG.md) (in Japanese)
- [Code of conduct](CODE_OF_CONDUCT.md)
- [Parity notes](docs/parity.md) (in Japanese)
