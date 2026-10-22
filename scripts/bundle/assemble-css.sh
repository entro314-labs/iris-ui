set -e
# Run from the repository root. Order: Tailwind (beautiful-ui), foundation extras, arc-library CSS modules.
{ echo "/* Arcade — component stylesheet. Loaded after tokens.css. Sources: src/styles/theme.css (Tailwind v4, compiled), src/styles/extras.css, arc-library CSS modules (compiled). */"; cat dist/bundle/tw.css; cat src/styles/extras.css; echo "/* ── arc-library component modules ── */"; cat dist/bundle/bundle.css; } > dist/bundle/bundle.full.css
python3 -I -c "import re,sys;p='dist/bundle/bundle.full.css';s=open(p,encoding='utf-8').read();s=re.sub(r'[^\\x00-\\x7f]',lambda m:'\\\\%x '%ord(m.group(0)),s);open(p,'w').write(s)"
grep -qi "</style" dist/bundle/bundle.full.css && echo "BAD </style" || true
wc -c dist/bundle/bundle.full.css
