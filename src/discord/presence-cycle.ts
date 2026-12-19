// ------------------------------------------------------------
// Presence-cycle adapter: applies domain/presence text to the client.
// Returns a stop function for graceful shutdown. The elapsed-time origin
// is fixed at the first start and never reset by reconnects.
// ------------------------------------------------------------
import { ActivityType, type Client } from "discord.js";
import { nextPresenceSend, presenceCycleText } from "../domain/presence.js";
import type { Logger } from "../platform/logger.js";

export function startPresenceCycle(
  client: Client,
  logger: Logger,
  startedAtMs: number = Date.now(),
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;

  const apply = (at: Date): void => {
    if (!client.user) return;
    const text = presenceCycleText(client.user.username, startedAtMs, at);
    try {
      client.user.setActivity(text, { type: ActivityType.Playing });
      logger.info(`[presence-cycle] ${text}`);
    } catch (error) {
      logger.error("[presence-cycle] presence update failed:", error);
    }
  };

  apply(new Date());
  const tick = (): void => {
    if (stopped) return;
    const { sendAt, boundary } = nextPresenceSend(Date.now());
    timer = setTimeout(
      () => {
        apply(new Date(boundary));
        tick();
      },
      Math.max(0, sendAt - Date.now()),
    );
    timer.unref?.();
  };
  tick();

  return () => {
    stopped = true;
    if (timer !== null) clearTimeout(timer);
  };
}
