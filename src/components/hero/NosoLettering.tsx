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
type Glyph = { adv: number; d: string[]; sw?: number; holes?: string[] };

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;

const GLYPHS: Record<string, Glyph> = {
  N: { adv: 122, d: ["M26,100 L28,8 L82,92 L86,0"] },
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

type Run = { text: string; fill: "gradient" | string };

export function NosoLettering({ lines, gradientSrc, className }: { lines: Run[][]; gradientSrc: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const widths = lines.map((runs) => runs.reduce((w, r) => w + [...r.text].reduce((a, ch) => a + (GLYPHS[ch]?.adv ?? 60), 0), 0));
  const W = Math.max(...widths) + PAD * 2;
  const H = lines.length * LINE_H - TOP + PAD;

  // draws either the gradient runs (as a white mask) or the solid-colour runs
  const glyphs = (kind: "gradient" | "solid" | "holes", maskColour?: string) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {lines.map((runs, li) => {
        let x = 0;
        return (
          <g key={li} transform={`translate(0 ${li * LINE_H})`}>
            {runs.flatMap((run, ri) =>
              [...run.text].map((ch, ci) => {
                const g = GLYPHS[ch] ?? GLYPHS[" "];
                const gx = x;
                x += g.adv;
                if (kind === "holes") {
                  if (!g.holes) return null;
                  return (
                    <g key={`${ri}-${ci}`} transform={`translate(${gx} 0)`}>
                      {g.holes.map((d, k) => (
                        <g key={k}>
                          <path d={d} stroke="#111" strokeWidth={19} />
                          <path d={d} stroke="#fff" strokeWidth={13} />
                        </g>
                      ))}
                    </g>
                  );
                }
                const isGradient = run.fill === "gradient";
                if (isGradient !== (kind === "gradient") || !g.d.length) return null;
                return (
                  <g key={`${ri}-${ci}`} transform={`translate(${gx} 0)`} stroke={maskColour ?? run.fill} strokeWidth={g.sw ?? 48}>
                    {g.d.map((d, k) => (
                      <path key={k} d={d} />
                    ))}
                  </g>
                );
              }),
            )}
          </g>
        );
      })}
    </g>
  );

  return (
    <svg viewBox={`${-PAD} ${TOP} ${W} ${H}`} className={className} aria-hidden style={{ overflow: "visible" }}>
      <defs>
        {/* the letters that show the Lake Wave gradient from the NOSO design files */}
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={-PAD} y={TOP} width={W} height={H}>
          {glyphs("gradient", "#fff")}
        </mask>
        <filter id={`${id}f`} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          {/* slight hand-made wobble */}
          <feTurbulence type="fractalNoise" baseFrequency="0.008" numOctaves={1} seed={4} result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={7} xChannelSelector="R" yChannelSelector="G" result="wobble" />
          {/* melt: blur, then sharpen the edge again so joints swell into soft blobs */}
          <feGaussianBlur in="wobble" stdDeviation={6} result="blur" />
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -11" result="goo" />
          {/* thin black line, white die-cut edge and a hard shadow, like a sticker */}
          <feMorphology in="goo" operator="dilate" radius={2.5} result="line" />
          <feMorphology in="goo" operator="dilate" radius={9} result="edge" />
          <feFlood floodColor="#111" />
          <feComposite in2="line" operator="in" result="lineInk" />
          <feFlood floodColor="#fff" />
          <feComposite in2="edge" operator="in" result="edgeInk" />
          <feFlood floodColor="#000" floodOpacity={0.55} />
          <feComposite in2="edge" operator="in" />
          <feOffset dx={6} dy={9} result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="edgeInk" />
            <feMergeNode in="lineInk" />
            <feMergeNode in="goo" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${id}f)`}>
        <image href={gradientSrc} x={-PAD} y={TOP} width={W} height={H} preserveAspectRatio="xMidYMid slice" mask={`url(#${id}m)`} />
        {glyphs("solid")}
      </g>
      {glyphs("holes")}
    </svg>
  );
}
