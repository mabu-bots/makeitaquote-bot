import assert from "node:assert/strict";
import { test } from "node:test";
import { detectEnvTypos, loadConfig } from "../src/config/config.js";
import { selectVariant } from "../src/domain/variant.js";

const BASE = {
  DISCORD_TOKEN: "dummy-token",
  CLIENT_ID: "111111111111111111",
};

test("最小構成: exact とアーカイブは既定で無効、LOG_LEVEL=info", () => {
  const config = loadConfig({ ...BASE });
  assert.equal(config.guildId, null);
  assert.deepEqual(config.exactAllowedUserIds, []);
  assert.equal(config.archiveEnabled, false);
  assert.equal(config.archiveDir, "data/archive");
  assert.equal(config.logLevel, "info");
});

test("トークン・CLIENT_ID 欠落と不正 ID は即エラー", () => {
  assert.throws(
    () => loadConfig({ CLIENT_ID: BASE.CLIENT_ID }),
    /DISCORD_TOKEN/,
  );
  assert.throws(() => loadConfig({ DISCORD_TOKEN: "x" }), /CLIENT_ID/);
  assert.throws(() => loadConfig({ ...BASE, CLIENT_ID: "abc" }), /CLIENT_ID/);
  assert.throws(() => loadConfig({ ...BASE, GUILD_ID: "123" }), /GUILD_ID/);
  assert.throws(
    () => loadConfig({ ...BASE, EXACT_ALLOWED_USER_ID: "me" }),
    /EXACT_ALLOWED/,
  );
  assert.throws(() => loadConfig({ ...BASE, LOG_LEVEL: "loud" }), /LOG_LEVEL/);
});

test("exact 許可リストは単数・複数 env の両方を受け付ける", () => {
  const config = loadConfig({
    ...BASE,
    EXACT_ALLOWED_USER_ID: "111111111111111111",
    EXACT_ALLOWED_USER_IDS: "222222222222222222, 111111111111111111",
  });
  assert.deepEqual(config.exactAllowedUserIds, [
    "111111111111111111",
    "222222222222222222",
  ]);
});

test("QUOTE_ARCHIVE は on/true/1 の明示 opt-in でのみ有効、不明値は警告つきで無効", () => {
  for (const v of ["on", "ON", "true", "1"]) {
    assert.equal(
      loadConfig({ ...BASE, QUOTE_ARCHIVE: v }).archiveEnabled,
      true,
    );
  }
  for (const v of ["off", "OFF", "false", "0"]) {
    assert.equal(
      loadConfig({ ...BASE, QUOTE_ARCHIVE: v }).archiveEnabled,
      false,
    );
  }
  const config = loadConfig({ ...BASE, QUOTE_ARCHIVE: "of" });
  assert.equal(config.archiveEnabled, false);
  assert.equal(config.warnings.length, 1);
});

test("環境変数のタイプミスを検出する (無関係な変数は無視)", () => {
  const warnings = detectEnvTypos({
    DISCORD_TOKNE: "x",
    QUOTE_ARCHIV: "off",
    PATH: "/usr/bin",
    HOME: "/home/example",
  });
  assert.equal(warnings.length, 2);
  assert.match(warnings[0], /DISCORD_TOKEN/);
});

test("exact ゲート: 右クリック経路かつ許可リスト本人のみ", () => {
  const allowed = ["111111111111111111"];
  assert.equal(selectVariant("context", allowed[0], allowed), "exact");
  assert.equal(selectVariant("slash", allowed[0], allowed), "standard");
  assert.equal(
    selectVariant("context", "222222222222222222", allowed),
    "standard",
  );
  assert.equal(selectVariant("context", allowed[0], []), "standard");
});
