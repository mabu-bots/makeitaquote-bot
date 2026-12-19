// ------------------------------------------------------------
// pm2 process definition (template — no real values).
// Usage: npm ci && npm run build && pm2 start deploy/ecosystem.config.cjs
// Secrets live only in .env (loaded via Node's --env-file).
// ------------------------------------------------------------
const path = require("node:path");

module.exports = {
  apps: [
    {
      name: "makeitaquote-bot",
      script: "dist/src/index.js",
      cwd: path.join(__dirname, ".."),
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "200M",
      kill_timeout: 5000,
      node_args: "--env-file=.env",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
