#!/usr/bin/env bash
# ------------------------------------------------------------
# One-command verification: install -> typecheck -> build -> test -> checks
# ------------------------------------------------------------
set -euo pipefail
cd "$(dirname "$0")"
npm ci --no-audit --no-fund
npm run typecheck
npm run build
npm test
npm run check
echo "ビルドとテストが完了しました。起動: npm start (.env が必要です)"
