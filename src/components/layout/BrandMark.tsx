// The CineTube mark (same drawing as src/app/icon.svg), as JSX so next/og can render it too.
// Uses plain hex colours on purpose: next/og does not read CSS variables.

export const BRAND_GOLD = "#f5b301";
export const BRAND_INK = "#0a0a0f";

export default function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill={BRAND_GOLD} />
      <rect x="9" y="14" width="46" height="36" rx="6" fill={BRAND_INK} />
      <g fill={BRAND_GOLD}>
        <rect x="13" y="18" width="4" height="4" rx="1" />
        <rect x="13" y="30" width="4" height="4" rx="1" />
        <rect x="13" y="42" width="4" height="4" rx="1" />
        <rect x="47" y="18" width="4" height="4" rx="1" />
        <rect x="47" y="30" width="4" height="4" rx="1" />
        <rect x="47" y="42" width="4" height="4" rx="1" />
        <path d="M27 23.5v17a1.5 1.5 0 0 0 2.3 1.27l13.4-8.5a1.5 1.5 0 0 0 0-2.54l-13.4-8.5A1.5 1.5 0 0 0 27 23.5Z" />
      </g>
    </svg>
  );
}
