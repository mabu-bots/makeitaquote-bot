// ------------------------------------------------------------
// Environment configuration: parsing, validation, typo detection.
// .env is loaded by Node's --env-file (npm start / npm run deploy).
// ------------------------------------------------------------

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface Config {
  token: string;
  clientId: string;
  // ---------------------------------------------------------
  // When set, commands register to this guild only (instant).
  // ---------------------------------------------------------
  guildId: string | null;
  // ------------------------------------------------------------
  // Users allowed to use the "exact" (indistinguishable-from-original)
  // rendering variant, and only via the message context-menu route.
  // Empty (the default) disables the exact variant entirely: it is an
  // explicit opt-in because /quote can fabricate arbitrary text.
  // Set EXACT_ALLOWED_USER_ID (single) or EXACT_ALLOWED_USER_IDS
  // (comma-separated).
  // ------------------------------------------------------------
  exactAllowedUserIds: readonly string[];
  archiveEnabled: boolean;
  archiveDir: string;
  logLevel: LogLevel;
  // ------------------------------------------------------------
  // Non-fatal configuration warnings (e.g. likely env-var typos).
  // ------------------------------------------------------------
  warnings: readonly string[];
}

export const KNOWN_ENV_KEYS = [
  "DISCORD_TOKEN",
  "CLIENT_ID",
  "GUILD_ID",
  "EXACT_ALLOWED_USER_ID",
  "EXACT_ALLOWED_USER_IDS",
  "QUOTE_ARCHIVE",
  "QUOTE_ARCHIVE_DIR",
  "LOG_LEVEL",
] as const;

const SNOWFLAKE = /^\d{17,20}$/;
const LOG_LEVELS: readonly string[] = ["debug", "info", "warn", "error"];

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
}

// ------------------------------------------------------------
// Flag env keys that look like typos of known keys (never fatal).
// ------------------------------------------------------------
export function detectEnvTypos(env: NodeJS.ProcessEnv): string[] {
  const warnings: string[] = [];
  for (const key of Object.keys(env)) {
    if ((KNOWN_ENV_KEYS as readonly string[]).includes(key)) continue;
    // ------------------------------------------------------------
    // Only consider keys plausibly meant for this bot, so unrelated
    // process environment variables do not produce noise.
    // ------------------------------------------------------------
    if (!/DISCORD|QUOTE|CLIENT|GUILD|EXACT|LOG_/.test(key)) continue;
    const near = KNOWN_ENV_KEYS.find((k) => editDistance(key, k) <= 2);
    if (near) {
      warnings.push(
        `環境変数 ${key} は ${near} のタイプミスの可能性があります (無視します)`,
      );
    }
  }
  return warnings;
}

function requireSnowflake(name: string, value: string): string {
  if (!SNOWFLAKE.test(value)) {
    throw new Error(
      `${name} は Discord の ID (17〜20桁の数字) でなければなりません。.env を確認してください。`,
    );
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const warnings = detectEnvTypos(env);
  const token = env.DISCORD_TOKEN?.trim();
  const clientId = env.CLIENT_ID?.trim();
  if (!token) {
    throw new Error(
      "DISCORD_TOKEN が未設定です。.env を確認してください (README のセットアップ手順参照)。",
    );
  }
  if (!clientId) {
    throw new Error(
      "CLIENT_ID が未設定です。.env を確認してください (README のセットアップ手順参照)。",
    );
  }
  requireSnowflake("CLIENT_ID", clientId);
  const guildRaw = env.GUILD_ID?.trim();
  const guildId = guildRaw ? requireSnowflake("GUILD_ID", guildRaw) : null;

  const exactIds = [
    ...(env.EXACT_ALLOWED_USER_ID?.split(",") ?? []),
    ...(env.EXACT_ALLOWED_USER_IDS?.split(",") ?? []),
  ]
    .map((s) => s.trim())
    .filter(Boolean);
  for (const id of exactIds) {
    requireSnowflake("EXACT_ALLOWED_USER_ID(S)", id);
  }

  const archiveRaw = (env.QUOTE_ARCHIVE ?? "").trim().toLowerCase();
  const archiveEnabled =
    archiveRaw !== "off" && archiveRaw !== "false" && archiveRaw !== "0";
  if (!["", "on", "true", "1", "off", "false", "0"].includes(archiveRaw)) {
    warnings.push(
      `QUOTE_ARCHIVE=${env.QUOTE_ARCHIVE} は不明な値です (off/false/0 以外は有効として扱います)`,
    );
  }

  const logRaw = (env.LOG_LEVEL ?? "info").trim().toLowerCase();
  if (!LOG_LEVELS.includes(logRaw)) {
    throw new Error(
      `LOG_LEVEL は debug/info/warn/error のいずれかです (現在: ${env.LOG_LEVEL})。`,
    );
  }

  return {
    token,
    clientId,
    guildId,
    exactAllowedUserIds: [...new Set(exactIds)],
    archiveEnabled,
    archiveDir: env.QUOTE_ARCHIVE_DIR?.trim() || "data/archive",
    logLevel: logRaw as LogLevel,
    warnings,
  };
}
