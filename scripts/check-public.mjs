// ------------------------------------------------------------
// Public-readiness scan: fail if secrets or personal infrastructure
// data leak into the repository (tracked text files; node_modules,
// dist, data, .git excluded).
// - Discord webhook URLs / bot-token shapes / private keys
// - Snowflake-like IDs (17-20 digits) outside clearly-fake fixtures
// (repeated digits, 1234567890..., 111222333444555666-style tests)
// - Private IPs, tailnet names, hardcoded exact-variant user IDs
// ------------------------------------------------------------
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", "data"]);
const TEXT_EXT =
  /\.(ts|js|mjs|cjs|json|md|yml|yaml|sh|bat|example|service|txt)$/;

const SNOWFLAKE_ALLOWED = [
  /^(\d)\1{16,19}$/, // 111..., 222... test fixtures
  /^1234567890\d{8,9}$/, // sequential test fixture
  /^9876543210\d{8,9}$/,
  /^111222333444555666$/,
];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (TEXT_EXT.test(entry) || entry === ".env.example") yield path;
  }
}

const problems = [];
for (const file of walk(root)) {
  const rel = relative(root, file).split(sep).join("/");
  if (rel === "package-lock.json" || rel === "scripts/check-public.mjs") {
    continue;
  }
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    const at = `${rel}:${index + 1}`;
    if (/discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]{20,}/.test(line)) {
      problems.push(`${at}: Discord webhook URL with token`);
    }
    if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(line)) {
      problems.push(`${at}: private key material`);
    }
    if (/\b[\w-]{24,}\.[\w-]{6}\.[\w-]{27,}\b/.test(line)) {
      problems.push(`${at}: Discord bot token shape`);
    }
    if (/\.ts\.net\b|tailscale|conoha/i.test(line)) {
      problems.push(`${at}: personal infrastructure name`);
    }
    for (const match of line.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)) {
      if (!match[0].startsWith("127.") && match[0] !== "0.0.0.0") {
        problems.push(`${at}: non-loopback IPv4 ${match[0]}`);
      }
    }
    for (const match of line.matchAll(/\b\d{17,20}\b/g)) {
      if (!SNOWFLAKE_ALLOWED.some((pattern) => pattern.test(match[0]))) {
        problems.push(`${at}: snowflake-like ID ${match[0]} (parameterize)`);
      }
    }
  });
}

if (problems.length > 0) {
  console.error(`Public-readiness problems (${problems.length}):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log("Public-readiness scan OK");
