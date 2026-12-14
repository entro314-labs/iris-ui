# Builds the window.Iris bundle for the design-system project and copies it into design-system/components/.
# Needs dist/bundle/lib from `pnpm bundle:libs` once (React as classic scripts).
set -eo pipefail
cd "$(dirname "$0")/../.."
node scripts/bundle/gen-entry.mjs > /dev/null
node scripts/bundle/build-js.mjs 2>&1 | grep -E "ERROR|KB|after fix"; test -s dist/bundle/bundle.js
python3 -I scripts/bundle/build-css.py > /dev/null
bash scripts/bundle/assemble-css.sh
python3 -I scripts/tokens/tokens.py > /dev/null
python3 -I scripts/tokens/tokens_css.py design-system/tokens.json > dist/bundle/tokens.local.css
python3 -I scripts/tokens/tokens_css.py design-system/tokens.json --no-font-face > src/styles/tokens.css
node -e "require('node:fs').rmSync('dist/bundle/dts', { recursive: true, force: true })"
pnpm exec tsc -p scripts/bundle/tsconfig.dts.json
python3 -I scripts/bundle/build-dts.py
mkdir -p design-system/components/lib
cp dist/bundle/bundle.js design-system/components/bundle.js
cp dist/bundle/bundle.full.css design-system/components/bundle.css
cp dist/bundle/index.d.ts design-system/components/index.d.ts
cp dist/bundle/lib/*.js design-system/components/lib/
