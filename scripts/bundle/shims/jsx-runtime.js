const R = window.React;
const Fragment = R.Fragment;
function make(type, props, key, spread) {
  const p = {};
  let children;
  for (const k in props) {
    if (k === "children") children = props[k];
    else p[k] = props[k];
  }
  if (key !== undefined) p.key = key;
  if (children === undefined) return R.createElement(type, p);
  if (spread && Array.isArray(children)) return R.createElement(type, p, ...children);
  return R.createElement(type, p, children);
}
module.exports = {
  Fragment,
  jsx: (t, p, k) => make(t, p, k, false),
  jsxs: (t, p, k) => make(t, p, k, true),
  jsxDEV: (t, p, k) => make(t, p, k, false),
};
