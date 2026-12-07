import { useId } from "react";

/**
 * Hand-built lettering in the style of the NOSO logo: fat, soft, melted letters.
 *
 * Each letter is a few very thick strokes with round ends. An SVG filter wobbles them slightly and
 * then "melts" them (blur + alpha threshold), so joints swell and counters shrink to small slits like the logo.
 * Only the letters used on the site are drawn; add more to GLYPHS when needed.
 *
 * Glyph units: x-height runs from y = 0 to y = 100 (y points down), ascenders reach about y = -32.
 */

// d: strokes of the letter; holes: the small slit-shaped counters, drawn on top like in the logo
type Glyph = { adv: number; d: (string | [string, number])[]; sw?: number; holes?: string[] }; // [path, width] overrides the width

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;

const GLYPHS: Record<string, Glyph> = {
  N: { adv: 136, d: ["M24,100 L26,0", "M104,100 L102,0", ["M26,6 L102,94", 34]], holes: ["M66,108 L54,66", "M62,-8 L74,34"] },
  F: { adv: 96, d: ["M28,100 L28,-26 L80,-24", "M28,34 L68,34"] },
  o: { adv: 122, d: [ellipse(60, 52, 36, 30)], holes: ["M50,52 L70,52"] },
  t: { adv: 86, d: ["M32,-28 L32,74 Q32,100 64,98", "M8,22 L64,22"] },
  f: { adv: 84, d: ["M70,-28 Q32,-34 32,6 L32,100", "M8,24 L64,24"] },
  r: { adv: 86, d: ["M26,100 L26,14", "M26,50 Q32,8 72,14"] },
  s: { adv: 98, d: ["M76,18 Q54,-2 32,10 Q8,26 34,46 L60,58 Q86,76 62,94 Q36,108 14,86"], sw: 42, holes: ["M58,30 L76,32", "M18,68 L38,70"] },
  a: { adv: 124, d: [ellipse(56, 60, 32, 32), "M92,22 L92,100"], holes: ["M48,62 L62,62"] },
  l: { adv: 64, d: ["M32,-30 L32,100"] },
  e: { adv: 106, d: ["M20,58 L84,58 Q86,8 50,8 Q14,10 16,58 Q18,100 56,100 Q74,100 86,88"], sw: 42, holes: ["M42,36 L62,36", "M60,78 L84,74"] },
  i: { adv: 64, d: ["M32,24 L32,100", "M32,-44 L32,-42"] },
  d: { adv: 124, d: [ellipse(52, 60, 30, 32), "M92,-30 L92,100"], holes: ["M44,62 L60,62"] },
  ".": { adv: 60, d: ["M28,88 L28,90"], sw: 54 },
  " ": { adv: 44, d: [] },
};

const LINE_H = 200;
const TOP = -80; // room above the ascenders
const PAD = 24;

/** One colour, like the logo. The slit counters are cut in the "ink" colour (the logo's dark lines). */
export function NosoLettering({ lines, color = "#fff", ink = "#111", className }: { lines: string[]; color?: string; ink?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const widths = lines.map((line) => [...line].reduce((a, ch) => a + (GLYPHS[ch]?.adv ?? 60), 0));
  const W = Math.max(...widths) + PAD * 2;
  const H = lines.length * LINE_H - TOP + PAD;

  const each = (draw: (g: Glyph, key: string) => React.ReactNode) =>
    lines.map((line, li) => {
      let x = 0;
      return (
        <g key={li} transform={`translate(0 ${li * LINE_H})`}>
          {[...line].map((ch, ci) => {
            const g = GLYPHS[ch] ?? GLYPHS[" "];
            const gx = x;
            x += g.adv;
            return (
              <g key={ci} transform={`translate(${gx} 0)`}>
                {draw(g, `${li}-${ci}`)}
              </g>
            );
          })}
        </g>
      );
    });

  return (
    <svg viewBox={`${-PAD} ${TOP} ${W} ${H}`} className={className} aria-hidden style={{ overflow: "visible" }}>
      <defs>
        <filter id={`${id}f`} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          {/* slight hand-made wobble */}
          <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves={1} seed={4} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={7} xChannelSelector="R" yChannelSelector="G" result="wobble" />
          {/* melt: blur, then sharpen the edge again so joints swell into soft blobs */}
          <feGaussianBlur in="wobble" stdDeviation={6} result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" result="goo" />
          {/* thin ink line around the letters and a soft shadow so they read on the photo */}
          <feMorphology in="goo" operator="dilate" radius={2.5} result="line" />
          <feFlood floodColor={ink} />
          <feComposite in2="line" operator="in" result="lineInk" />
          <feGaussianBlur in="line" stdDeviation={10} />
          <feOffset dx={4} dy={10} />
          <feComponentTransfer result="shadow">
            <feFuncA type="linear" slope={0.5} />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="lineInk" />
            <feMergeNode in="goo" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id}f)`} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
        {each((g) => g.d.map((d, k) => (typeof d === "string" ? <path key={k} d={d} strokeWidth={g.sw ?? 48} /> : <path key={k} d={d[0]} strokeWidth={d[1]} />)))}
      </g>
      <g fill="none" stroke={ink} strokeLinecap="round" strokeWidth={11}>
        {each((g) => g.holes?.map((d, k) => <path key={k} d={d} />))}
      </g>
    </svg>
  );
}
