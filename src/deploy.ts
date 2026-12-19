// ------------------------------------------------------------
// Manual command registration (npm run deploy). The bot also registers
// on startup, so this is only for registering ahead of time.
// ------------------------------------------------------------
import { loadConfig } from "./config/config.js";
import { registerCommands } from "./discord/commands.js";

let config;
try {
  config = loadConfig();
} catch (e) {
  console.error(`設定エラー: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
await registerCommands(config.token, config.clientId, config.guildId);
console.log(
  config.guildId
    ? `コマンドをギルド ${config.guildId} に登録しました。`
    : "コマンドをグローバルに登録しました (反映まで最大1時間かかります)。",
);
