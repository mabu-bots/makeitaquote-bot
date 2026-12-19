// ------------------------------------------------------------
// Minimal structured logger with LOG_LEVEL filtering.
// The [exec] execution-log line format is separate (execution-log.ts)
// and intentionally unchanged for log compatibility.
// ------------------------------------------------------------
import type { LogLevel } from "../config/config.js";

const ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

export interface Logger {
  debug(message: string, ...rest: unknown[]): void;
  info(message: string, ...rest: unknown[]): void;
  warn(message: string, ...rest: unknown[]): void;
  error(message: string, ...rest: unknown[]): void;
}

export function createLogger(level: LogLevel = "info"): Logger {
  const emit =
    (name: LogLevel, sink: (...args: unknown[]) => void) =>
    (message: string, ...rest: unknown[]): void => {
      if (ORDER[name] < ORDER[level]) return;
      sink(`[${name}] ${message}`, ...rest);
    };
  return {
    debug: emit("debug", console.log),
    info: emit("info", console.log),
    warn: emit("warn", console.warn),
    error: emit("error", console.error),
  };
}
