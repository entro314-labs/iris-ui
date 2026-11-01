/**
 * The Iris UI mark, Bloom, drawn inline beside the name in the header and footer. Same geometry as src/app/icon.svg, the
 * favicon; change both together. Decorative: the name next to it is the link's text.
 */
export function IrisMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      className="block flex-none"
    >
      <rect width="64" height="64" rx="15" fill="#2580F2" />
      <g fill="#FFFFFF" fillOpacity="0.78" transform="rotate(15 32 32)">
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" />
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" transform="rotate(120 32 32)" />
        <ellipse cx="32" cy="21" rx="8.5" ry="13.5" transform="rotate(240 32 32)" />
      </g>
    </svg>
  );
}
