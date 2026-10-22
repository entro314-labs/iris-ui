set -e
{ echo "/* Arcade — component stylesheet. Loaded after tokens.css. Sources: beautiful-ui app/globals.css (Tailwind v4, compiled), arc-library CSS modules (compiled), Arcade foundation extras. */"; cat dist/tw.css; cat src/arc-extras.css; echo "/* ── arc-library component modules ── */"; cat dist/bundle.css; } > dist/bundle.full.css
python3 -I -c "import re,sys;p='dist/bundle.full.css';s=open(p,encoding='utf-8').read();s=re.sub(r'[^\\x00-\\x7f]',lambda m:'\\\\%x '%ord(m.group(0)),s);open(p,'w').write(s)"
grep -qi "</style" dist/bundle.full.css && echo "BAD </style" || true
wc -c dist/bundle.full.css
