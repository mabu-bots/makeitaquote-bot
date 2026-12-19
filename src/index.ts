// ------------------------------------------------------------
// Composition root: config -> logger -> bot, plus process lifecycle
// (graceful shutdown, unified error handling). No business logic here.
// ------------------------------------------------------------
import { loadConfig } from "./config/config.js";
import { createBot } from "./discord/bot.js";
import { createLogger } from "./platform/logger.js";

let config;
try {
  config = loadConfig();
} catch (e) {
  console.error(`設定エラー: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}

const logger = createLogger(config.logLevel);
for (const warning of config.warnings) logger.warn(warning);

const bot = createBot(config, logger);

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`${signal} を受信しました。終了します。`);
  try {
    await bot.stop();
  } catch (e) {
    logger.error("終了処理でエラーが発生しました:", e);
  }
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => {
  logger.error("未処理の rejection:", reason);
});
process.on("uncaughtException", (error) => {
  logger.error("未処理の例外:", error);
  void shutdown("uncaughtException").then(() => process.exit(1));
});

try {
  await bot.start();
} catch (e) {
  logger.error(
    "ログインに失敗しました。DISCORD_TOKEN とネットワークを確認してください:",
    e,
  );
  process.exit(1);
}
