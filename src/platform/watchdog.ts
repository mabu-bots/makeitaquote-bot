// ------------------------------------------------------------
// READY watchdog decision logic (pure). The discord.js adapter lives in
// src/discord/watchdog.ts. If READY never arrives (or is lost) for the
// limit, the process exits so the supervisor (pm2/systemd) restarts it:
// a half-open gateway connection does not always trigger reconnect.
// ------------------------------------------------------------

export const NOT_READY_LIMIT_MS = 120_000;
export const WATCHDOG_INTERVAL_MS = 30_000;

export class ReadyWatchdog {
  private notReadySince: number | null;

  constructor(now: number) {
    this.notReadySince = now;
  }

  observe(isReady: boolean, now: number): void {
    if (isReady) {
      this.notReadySince = null;
    } else if (this.notReadySince === null) {
      this.notReadySince = now;
    }
  }

  onFire(now: number): void {
    this.notReadySince = now;
  }

  isExpired(now: number, limitMs: number): boolean {
    return this.notReadySince !== null && now - this.notReadySince >= limitMs;
  }
}
