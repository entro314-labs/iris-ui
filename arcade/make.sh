set -eo pipefail
cd "$(dirname "$0")"
python3 -I arcade-patches.py > /dev/null && node gen-entry.mjs > /dev/null
node build-js.mjs 2>&1 | grep -E "ERROR|KB|after fix" ; test -s dist/bundle.js
python3 -I build-css.py > /dev/null
bash assemble-css.sh
cd .. && python3 -I tools/tokens.py > /dev/null && python3 -I tools/tokens_css.py out/project/tokens.json > build/tokens.local.css
cd build && (timeout 600 npx tsc -p tsconfig.dts.json > /dev/null 2>&1 || true) && python3 -I build-dts.py
