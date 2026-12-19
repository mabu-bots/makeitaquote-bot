// ------------------------------------------------------------
// Parity with the production bot: command definitions and user-facing
// strings are compared against fixtures extracted from the original
// source (commands.json was dumped from the original buildCommands()).
// ------------------------------------------------------------
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { buildCommands } from "../src/discord/commands.js";
import { MESSAGES } from "../src/domain/messages.js";

function fixture(name: string): unknown {
  // ------------------------------------------------------
  // Works from tests/ (source) and dist/tests/ (compiled).
  // ------------------------------------------------------
  for (const rel of [`./fixtures/${name}`, `../../tests/fixtures/${name}`]) {
    const url = new URL(rel, import.meta.url);
    if (existsSync(url)) return JSON.parse(readFileSync(url, "utf8"));
  }
  throw new Error(`fixture not found: ${name}`);
}

test("コマンド定義が原本と完全一致する", () => {
  // ------------------------------------------------------------
  // JSON round-trip drops undefined-valued keys, matching the fixture
  // dumped from the original bot the same way.
  // ------------------------------------------------------------
  assert.deepEqual(
    JSON.parse(JSON.stringify(buildCommands())),
    fixture("commands.json"),
  );
});

test("ユーザー向け文面が原本と完全一致する", () => {
  assert.deepEqual(
    {
      slashDescription: MESSAGES.slashDescription,
      userOptionDescription: MESSAGES.userOptionDescription,
      textOptionDescription300: MESSAGES.textOptionDescription(300),
      cooldown7: MESSAGES.cooldown(7),
      busy: MESSAGES.busy,
      deleteLabel: MESSAGES.deleteLabel,
      deleteDenied: MESSAGES.deleteDenied,
      deleteFailed: MESSAGES.deleteFailed,
      emptyContextMessage: MESSAGES.emptyContextMessage,
      tooLong301: MESSAGES.tooLong(301, 300),
      emptyText: MESSAGES.emptyText,
      generationFailed: MESSAGES.generationFailed,
    },
    fixture("strings.json"),
  );
});
