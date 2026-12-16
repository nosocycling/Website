/** The NOSO logo (cropped to the letters, cap height) as a block of colour (CSS mask over the black SVG), so it can sit inside a line of text in any colour. */
export function NosoLogoInline({ color = "var(--accent)", className = "" }: { color?: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label="NOSO"
      className={`inline-block h-[0.72em] align-baseline ${className}`}
      style={{
        aspectRatio: "903 / 238",
        background: color,
        WebkitMask: "url(/brand/noso-logo-black.svg) center / 137.5% 182% no-repeat",
        mask: "url(/brand/noso-logo-black.svg) center / 137.5% 182% no-repeat",
      }}
    />
  );
}
