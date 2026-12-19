// ------------------------------------------------------------
// READY watchdog adapter: polls client readiness, exits the process on
// a silent stall so the supervisor restarts it. Returns a stop function.
// ------------------------------------------------------------
import type { Client } from "discord.js";
import type { Logger } from "../platform/logger.js";
import {
  NOT_READY_LIMIT_MS,
  ReadyWatchdog,
  WATCHDOG_INTERVAL_MS,
} from "../platform/watchdog.js";

export function attachReadyWatchdog(
  client: Client,
  logger: Logger,
  options: {
    limitMs?: number;
    intervalMs?: number;
    exit?: (code: number) => void;
  } = {},
): () => void {
  const limitMs = options.limitMs ?? NOT_READY_LIMIT_MS;
  const intervalMs = options.intervalMs ?? WATCHDOG_INTERVAL_MS;
  const exit = options.exit ?? ((code: number) => process.exit(code));
  const watchdog = new ReadyWatchdog(Date.now());
  const timer = setInterval(() => {
    const now = Date.now();
    watchdog.observe(client.isReady(), now);
    if (!watchdog.isExpired(now, limitMs)) return;
    logger.error(
      `[watchdog] READY が ${Math.round(limitMs / 1000)} 秒以上来ないためプロセスを終了します (pm2 が再起動します)`,
    );
    watchdog.onFire(now);
    exit(1);
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}
