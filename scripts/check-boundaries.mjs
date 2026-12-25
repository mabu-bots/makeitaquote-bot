// 📌 Import-boundary check for the layered architecture.
// config   -> (nothing)
// platform -> config, platform        (no discord.js)
// domain   -> config, platform, domain (no discord.js types)
// discord  -> all layers              (only layer importing discord.js)
// entries (src/index.ts, deploy.ts, sample.ts) -> any layer, but
// nothing may import an entry.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcRoot = join(root, "src");

const ALLOWED = {
  config: ["config"],
  platform: ["config", "platform"],
  domain: ["config", "platform", "domain"],
  discord: ["config", "platform", "domain", "discord"],
};

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (path.endsWith(".ts")) yield path;
  }
}

function layerOf(path) {
  const [first] = relative(srcRoot, path).split(sep);
  // 📌 entry files -> null
  return first in ALLOWED ? first : null;
}

const violations = [];
let scanned = 0;
for (const file of walk(srcRoot)) {
  scanned += 1;
  const layer = layerOf(file);
  const text = readFileSync(file, "utf8");
  if (
    layer !== null &&
    layer !== "discord" &&
    /from\s+["']discord\.js["']/.test(text)
  ) {
    violations.push(`${relative(root, file)} (${layer}) imports discord.js`);
  }
  for (const match of text.matchAll(
    /(?:from\s+|import\s*\(\s*|import\s+)["'](\.[^"']+)["']/g,
  )) {
    const target = resolve(dirname(file), match[1].replace(/\.js$/, ".ts"));
    if (target !== srcRoot && !target.startsWith(srcRoot + sep)) continue;
    const targetLayer = layerOf(target);
    if (targetLayer === null) {
      violations.push(
        `${relative(root, file)} imports an entry file (${match[1]})`,
      );
    } else if (layer !== null && !ALLOWED[layer].includes(targetLayer)) {
      violations.push(
        `${relative(root, file)} (${layer}) -> ${targetLayer} (${match[1]})`,
      );
    }
  }
}

if (scanned === 0) {
  console.error("境界チェックの対象ファイルが0件のため失敗として扱います");
  process.exit(1);
}
if (violations.length > 0) {
  console.error(`Import boundary violations (${violations.length}):`);
  for (const v of violations) console.error(`  ${v}`);
  process.exit(1);
}
console.log(`Import boundaries OK (${scanned} files)`);
