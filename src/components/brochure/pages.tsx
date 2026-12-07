import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { anton, baskerville, gochi, modak } from "./fonts";

/**
 * The pages of the NOSO catalogue, styled like an old coffee-table cycling magazine:
 * little text, big photos (some across both pages), taped-in snapshots, stickers and a coupon to cut out.
 * All sizes are in cqh/cqw (share of the page), so a page looks the same at any size.
 * Pages 0 and 1 also lie inside the 3D brochure (drawFirstSpread, from their pictures).
 */

const PINK = "#f15374";
const PAPER = "#f6f1e7";
const INK = "#141414";
const MAG = "NOSO KIT KATALOG · DROP 01";

const EDITORIAL =
  "Liebe Riders, dieses Heft kann man nicht kaufen. Alles, was du hier siehst, gibt es nur für Leute, die mit uns fahren. Blättere durch, such dir dein Kit aus und komm am Sonntag mit. Wir sehen uns auf der Strasse.";

const abs = (left: number, top: number, extra: CSSProperties = {}): CSSProperties => ({ position: "absolute", left: `${left * 100}cqw`, top: `${top * 100}cqh`, lineHeight: 1, ...extra });
const fs = (share: number) => `${share * 100}cqh`;

// fine paper grain laid over every page, so photos and type look printed rather than on screen
// base64, so a url(#n) inside it is never mistaken for a file to fetch
const GRAIN_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.22  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>";
const GRAIN = `url("data:image/svg+xml;base64,${btoa(GRAIN_SVG)}")`;

function Paper({ bg = PAPER, children }: { bg?: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: bg, color: INK }}>
      {children}
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: GRAIN, backgroundSize: "22cqh", opacity: 0.16, mixBlendMode: "multiply" }} />
      <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 6cqh rgba(90,70,40,.12)" }} />
    </div>
  );
}

function Folio({ n, light }: { n: number; light?: boolean }) {
  const right = n % 2 === 1;
  return (
    <div className={anton.className} style={abs(0.08, 0.93, { fontSize: fs(0.017), width: "84cqw", display: "flex", justifyContent: "space-between", flexDirection: right ? "row" : "row-reverse", color: light ? "rgba(255,255,255,.75)" : "rgba(0,0,0,.6)" })}>
      <span>{MAG}</span>
      <span>{n}</span>
    </div>
  );
}

/* ---------- page 0: inside cover ---------- */
function InsideCover() {
  return (
    <Paper bg={PINK}>
      <div className={modak.className} style={abs(0.08, 0.05, { fontSize: fs(0.19), color: "#fff", WebkitTextStroke: "0.06em #111", paintOrder: "stroke fill", transform: "rotate(-3deg)", transformOrigin: "0 0" })}>
        NOSO
      </div>
      <div className={anton.className} style={abs(0.08, 0.3, { fontSize: fs(0.032) })}>EDITORIAL</div>
      <p className={baskerville.className} style={abs(0.08, 0.36, { fontSize: fs(0.024), lineHeight: 1.5, width: "84cqw" })}>{EDITORIAL}</p>
      <div className={gochi.className} style={abs(0.08, 0.8, { fontSize: fs(0.045) })}>– Das NOSO Team</div>
      <div className={anton.className} style={abs(0.08, 0.93, { fontSize: fs(0.017), color: "rgba(0,0,0,.6)" })}>{MAG}</div>
    </Paper>
  );
}

/* ---------- page 1: contents ---------- */
type Entry = { page: number; title: string; sub: string };
function Contents({ entries }: { entries: Entry[] }) {
  return (
    <Paper>
      <div className={anton.className} style={abs(0.08, 0.05, { fontSize: fs(0.1) })}>INHALT</div>
      <div style={abs(0.08, 0.17, { width: "84cqw", height: fs(0.008), background: PINK })} />
      {entries.map((e, i) => (
        <div key={e.title}>
          <div className={anton.className} style={abs(0.08, 0.215 + i * 0.088, { fontSize: fs(0.05), color: PINK })}>{String(e.page).padStart(2, "0")}</div>
          <div className={anton.className} style={abs(0.26, 0.218 + i * 0.088, { fontSize: fs(0.03) })}>{e.title.toUpperCase()}</div>
          <div className={baskerville.className} style={abs(0.26, 0.262 + i * 0.088, { fontSize: fs(0.018), color: "#555" })}>{e.sub}</div>
        </div>
      ))}
      <div className={anton.className} style={{ position: "absolute", left: "calc(75cqw - 9cqh)", top: "76cqh", width: "18cqh", height: "18cqh", borderRadius: "50%", background: PINK, color: "#fff", transform: "rotate(-12deg)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontSize: fs(0.026), lineHeight: 1.1, textAlign: "center" }}>
        <span>NUR FÜR</span>
        <span>MEMBERS</span>
      </div>
      <Folio n={1} />
    </Paper>
  );
}

/* ---------- building blocks ---------- */
const P = (n: number) => `/studio/posters/p${String(n).padStart(2, "0")}.jpg`;
const STAR = "/stickers/star-sticker.png";
type Side = "left" | "right";

// A layer as wide as the whole spread; each page shows its half. Positions inside use spread coordinates (x 0..2).
function Across({ side, children }: { side: Side; children: ReactNode }) {
  return <div style={{ position: "absolute", top: 0, height: "100cqh", width: "200cqw", left: side === "left" ? 0 : "-100cqw" }}>{children}</div>;
}

// a printed photo filling its box; slightly flattened like ink on paper
function Photo({ src, pos = "50% 50%", style }: { src: string; pos?: string; style?: CSSProperties }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" draggable={false} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, filter: "contrast(1.04) saturate(.92) sepia(.06)", ...style }} />
  );
}

// vertical photo credit along an edge
function Credit({ x, y, light }: { x: number; y: number; light?: boolean }) {
  return (
    <div className={anton.className} style={abs(x, y, { fontSize: fs(0.011), letterSpacing: "0.15em", color: light ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.5)", transform: "rotate(-90deg)", transformOrigin: "0 0", whiteSpace: "nowrap" })}>
      FOTO: NOSO CREW
    </div>
  );
}

// a snapshot taped onto the page, with a handwritten caption on its white frame
function Taped({ src, x, y, w, h, rot, pos, caption }: { src: string; x: number; y: number; w: number; h: number; rot: number; pos?: string; caption?: string }) {
  return (
    <div style={abs(x, y, { width: `${w * 100}cqw`, height: `${h * 100}cqh`, transform: `rotate(${rot}deg)`, background: "#fbf8f1", padding: `1.1cqh 1.1cqh ${caption ? "5cqh" : "1.1cqh"}`, boxShadow: "0 0.5cqh 1.4cqh rgba(0,0,0,.28), 0 0 0 0.1cqh rgba(0,0,0,.06)" })}>
      <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
        <Photo src={src} pos={pos} />
      </div>
      {caption && (
        <div className={gochi.className} style={{ position: "absolute", left: "1.4cqh", right: "1.4cqh", bottom: "1.2cqh", fontSize: fs(0.024), lineHeight: 1, color: "#2a2a2a", whiteSpace: "nowrap" }}>
          {caption}
        </div>
      )}
      {/* two strips of yellowed tape */}
      <div style={{ position: "absolute", left: "-3%", top: "-1.6cqh", width: "26%", height: "3.4cqh", background: "rgba(236,226,190,.75)", transform: "rotate(-14deg)", boxShadow: "0 0.1cqh 0.3cqh rgba(0,0,0,.12)" }} />
      <div style={{ position: "absolute", right: "-3%", top: "-1.4cqh", width: "24%", height: "3.4cqh", background: "rgba(236,226,190,.75)", transform: "rotate(11deg)", boxShadow: "0 0.1cqh 0.3cqh rgba(0,0,0,.12)" }} />
    </div>
  );
}

// the worn star sticker
function StarSticker({ x, y, w, rot }: { x: number; y: number; w: number; rot: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={STAR} alt="" draggable={false} style={abs(x, y, { width: `${w * 100}cqw`, transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 0.3cqh 0.5cqh rgba(0,0,0,.35))" })} />
  );
}

// a die-cut text sticker with a white edge
function Sticker({ x, y, rot, bg = PINK, color = "#fff", round, children }: { x: number; y: number; rot: number; bg?: string; color?: string; round?: boolean; children: ReactNode }) {
  return (
    <div
      className={anton.className}
      style={abs(x, y, {
        transform: `rotate(${rot}deg)`,
        background: bg,
        color,
        border: "0.8cqh solid #fbf8f1",
        boxShadow: "0 0.4cqh 1cqh rgba(0,0,0,.3)",
        fontSize: fs(0.024),
        lineHeight: 1.05,
        textAlign: "center",
        ...(round
          ? { width: "17cqh", height: "17cqh", borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }
          : { padding: "1.2cqh 2.4cqh", borderRadius: "1.6cqh", whiteSpace: "nowrap" }),
      })}
    >
      {children}
    </div>
  );
}

// a round photo sticker
function PhotoSticker({ src, x, y, d, rot, pos }: { src: string; x: number; y: number; d: number; rot: number; pos?: string }) {
  return (
    <div style={abs(x, y, { width: `${d * 100}cqh`, height: `${d * 100}cqh`, borderRadius: "50%", overflow: "hidden", border: "0.9cqh solid #fbf8f1", boxShadow: "0 0.4cqh 1cqh rgba(0,0,0,.3)", transform: `rotate(${rot}deg)` })}>
      <Photo src={src} pos={pos} />
    </div>
  );
}

const serif = (size: number, extra: CSSProperties = {}): CSSProperties => ({ fontSize: fs(size), lineHeight: 1.55, ...extra });

/* ---------- 2–3: opener across both pages ---------- */
function OpenerSpread({ side, n }: { side: Side; n: number }) {
  return (
    <Paper bg={INK}>
      <Across side={side}>
        <Photo src={P(12)} pos="50% 52%" />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(0,0,0,.35), transparent 30%, transparent 70%, rgba(0,0,0,.4))" }} />
        <div className={anton.className} style={abs(0.08, 0.07, { fontSize: fs(0.02), letterSpacing: "0.14em", color: "#fff" })}>DIE KOLLEKTION · FRÜHLING 2027</div>
        <div className={modak.className} style={abs(0.06, 0.085, { fontSize: fs(0.2), color: "#fff", WebkitTextStroke: "0.05em #111", paintOrder: "stroke fill", transform: "rotate(-4deg)", transformOrigin: "0 0", whiteSpace: "nowrap" })}>
          Drop 01
        </div>
        <p className={baskerville.className} style={abs(1.42, 0.83, serif(0.021, { width: "50cqw", fontStyle: "italic", color: "#fff", lineHeight: 1.4 }))}>
          Sonntag, kurz nach sieben. Die Strassen gehören noch uns.
        </p>
        <Credit x={1.965} y={0.4} light />
      </Across>
      <Folio n={n} light />
    </Paper>
  );
}

/* ---------- 4: full-page photo ---------- */
function FullPhoto({ src, pos, n }: { src: string; pos?: string; n: number }) {
  return (
    <Paper bg={INK}>
      <Photo src={src} pos={pos} />
      <Credit x={n % 2 ? 0.955 : 0.03} y={0.4} light />
      <Folio n={n} light />
    </Paper>
  );
}

/* ---------- 5: editorial ---------- */
function Editorial({ n }: { n: number }) {
  return (
    <Paper>
      <div className={anton.className} style={abs(0.08, 0.07, { fontSize: fs(0.018), letterSpacing: "0.14em", color: PINK })}>DROP 01 · DIE IDEE</div>
      <h2 className={anton.className} style={abs(0.08, 0.11, { fontSize: fs(0.1), lineHeight: 0.9 })}>
        NICHT ZU
        <br />
        KAUFEN.
      </h2>
      <p className={baskerville.className} style={abs(0.08, 0.34, serif(0.027, { width: "62cqw", fontStyle: "italic", lineHeight: 1.35 }))}>
        Unser erstes Kit gibt es in keinem Laden. Man bekommt es, indem man mitfährt.
      </p>
      <p className={baskerville.className} style={abs(0.08, 0.5, serif(0.019, { width: "52cqw" }))}>
        <span className={anton.className} style={{ float: "left", fontSize: fs(0.07), lineHeight: 0.85, marginRight: "1.2cqw", color: PINK }}>D</span>
        rop 01 haben Leute entworfen, die selbst jeden Sonntag fahren. Wenige Teile, kräftige Farben, gemacht für lange Tage im Sattel und den Kaffee danach. Es gibt keinen Shop und kein Lager: Wer mitfährt, gehört dazu – und wer dazugehört, kann bestellen.
      </p>
      <StarSticker x={0.6} y={0.46} w={0.34} rot={14} />
      <div className={gochi.className} style={abs(0.3, 0.85, { fontSize: fs(0.031), transform: "rotate(-5deg)", whiteSpace: "nowrap" })}>blätter weiter, es wird bunt →</div>
      <Folio n={n} />
    </Paper>
  );
}

/* ---------- product page with taped snapshots ---------- */
function ProductSpreadPage({ n, num, title, line, specs, shots, sticker }: { n: number; num: string; title: string; line: string; specs: string; shots: { src: string; pos?: string; caption?: string }[]; sticker: ReactNode }) {
  return (
    <Paper>
      <div className={anton.className} style={abs(0.08, 0.05, { fontSize: fs(0.17), color: PINK, lineHeight: 0.85 })}>{num}</div>
      <h2 className={anton.className} style={abs(0.08, 0.2, { fontSize: fs(0.07), lineHeight: 0.95 })}>{title}</h2>
      <p className={baskerville.className} style={abs(0.08, 0.29, serif(0.024, { width: "78cqw", fontStyle: "italic", lineHeight: 1.35 }))}>{line}</p>
      <Taped src={shots[0].src} pos={shots[0].pos} caption={shots[0].caption} x={0.08} y={0.42} w={0.44} h={0.33} rot={-5} />
      <Taped src={shots[1].src} pos={shots[1].pos} caption={shots[1].caption} x={0.5} y={0.47} w={0.42} h={0.31} rot={4} />
      <div style={abs(0.08, 0.86, { width: "84cqw", borderTop: `0.2cqh solid ${INK}`, paddingTop: "1cqh" })}>
        <div className={anton.className} style={{ fontSize: fs(0.015), letterSpacing: "0.1em" }}>{specs}</div>
      </div>
      {sticker}
      <Folio n={n} />
    </Paper>
  );
}

/* ---------- 8–9: the crew, two photos with one caption across the gutter ---------- */
function CrewSpread({ side, n }: { side: Side; n: number }) {
  return (
    <Paper bg={INK}>
      <Across side={side}>
        <div style={{ position: "absolute", left: 0, top: 0, width: "100cqw", height: "100cqh", overflow: "hidden" }}>
          <Photo src={P(13)} pos="50% 35%" />
        </div>
        <div style={{ position: "absolute", left: "100cqw", top: 0, width: "100cqw", height: "100cqh", overflow: "hidden" }}>
          <Photo src={P(3)} pos="62% 50%" />
        </div>
        <div className={anton.className} style={abs(1.08, 0.06, { fontSize: fs(0.02), letterSpacing: "0.14em", color: "#fff", textShadow: "0 0.2cqh 0.6cqh rgba(0,0,0,.5)" })}>DIE CREW</div>
        <div className={gochi.className} style={abs(0.6, 0.8, { fontSize: fs(0.075), color: "#fff", transform: "rotate(-6deg)", textShadow: "0 0.3cqh 1cqh rgba(0,0,0,.6)", whiteSpace: "nowrap" })}>
          Sonntagsfreunde.
        </div>
        <Credit x={1.965} y={0.4} light />
      </Across>
      <Folio n={n} light />
    </Paper>
  );
}

/* ---------- 12–13: details collage across both pages ---------- */
function DetailsSpread({ side, n }: { side: Side; n: number }) {
  return (
    <Paper>
      <Across side={side}>
        <div className={anton.className} style={abs(0.08, 0.05, { fontSize: fs(0.13), lineHeight: 0.85 })}>DETAILS</div>
        <p className={baskerville.className} style={abs(0.08, 0.19, serif(0.022, { fontStyle: "italic" }))}>Was man erst beim zweiten Blick sieht.</p>
        <Taped src={P(6)} pos="50% 45%" caption="Zip bis ganz oben" x={0.08} y={0.27} w={0.42} h={0.36} rot={-4} />
        <Taped src={P(7)} pos="50% 40%" caption="Sterne am Ärmel" x={0.56} y={0.25} w={0.36} h={0.3} rot={5} />
        <Taped src={P(11)} pos="50% 50%" caption="Das Muster" x={0.46} y={0.6} w={0.48} h={0.28} rot={-3} />
        <Taped src={P(10)} pos="50% 55%" caption="Hinten steht's drauf" x={1.18} y={0.07} w={0.52} h={0.4} rot={3} />
        <Taped src={P(9)} pos="50% 50%" caption="Weiss geht auch" x={1.16} y={0.55} w={0.44} h={0.32} rot={-6} />
        <StarSticker x={1.66} y={0.5} w={0.28} rot={-16} />
        <Sticker x={1.7} y={0.12} rot={9} round>
          <span>NUR FÜR</span>
          <span>MEMBERS</span>
        </Sticker>
      </Across>
      <Folio n={n} />
    </Paper>
  );
}

/* ---------- 14–15: every Sunday, ride photo across both pages ---------- */
function RideSpread({ side, n }: { side: Side; n: number }) {
  return (
    <Paper bg={INK}>
      <Across side={side}>
        <Photo src={P(4)} pos="50% 34%" />
        <div className={anton.className} style={abs(1.1, 0.06, { fontSize: fs(0.14), lineHeight: 0.86, color: PINK, textShadow: "0 0.3cqh 1.2cqh rgba(0,0,0,.35)" })}>
          JEDEN
          <br />
          SONNTAG.
        </div>
        <div style={abs(1.1, 0.64, { width: "78cqw", background: PAPER, padding: "2.4cqh 3cqw", boxShadow: "0 0.6cqh 1.6cqh rgba(0,0,0,.35)" })}>
          <div className={anton.className} style={{ fontSize: fs(0.03) }}>GROUP RIDE</div>
          <p className={baskerville.className} style={{ ...serif(0.018), marginTop: "1cqh" }}>
            Treffpunkt und Route stehen jede Woche auf der Ride-Seite. Wer einmal mitfährt, bekommt einen Zugangscode.
          </p>
          <Link href="/rides" className={anton.className} style={{ display: "inline-block", marginTop: "1.6cqh", fontSize: fs(0.02), background: PINK, color: INK, padding: "1cqh 3cqw", borderRadius: "99px" }}>
            RIDES ANSEHEN →
          </Link>
        </div>
        <Credit x={0.03} y={0.4} light />
      </Across>
      <Folio n={n} light />
    </Paper>
  );
}

/* ---------- 16: how to get in, with a coupon to cut out ---------- */
const STEPS = [
  { n: "01", t: "Mitfahren", s: "Komm an einen Sonntags-Ride." },
  { n: "02", t: "Code holen", s: "Danach bekommst du einen Zugangscode." },
  { n: "03", t: "Bestellen", s: "Ist ein Bestellfenster offen, stellst du dein Kit zusammen." },
];
function JoinPage({ n }: { n: number }) {
  return (
    <Paper>
      <div className={modak.className} style={abs(0.07, 0.05, { fontSize: fs(0.13), color: PINK, WebkitTextStroke: "0.05em #111", paintOrder: "stroke fill", transform: "rotate(-3deg)", transformOrigin: "0 0" })}>Dein Kit.</div>
      {STEPS.map((st, i) => (
        <div key={st.n} style={abs(0.08, 0.27 + i * 0.09, { width: "84cqw", display: "flex", gap: "3cqw", alignItems: "baseline" })}>
          <span className={anton.className} style={{ fontSize: fs(0.04), color: PINK }}>{st.n}</span>
          <span>
            <span className={anton.className} style={{ fontSize: fs(0.024) }}>{st.t.toUpperCase()}</span>
            <span className={baskerville.className} style={{ display: "block", marginTop: "0.6cqh", ...serif(0.017) }}>{st.s}</span>
          </span>
        </div>
      ))}
      {/* the coupon */}
      <div className={anton.className} style={abs(0.06, 0.585, { fontSize: fs(0.03), color: "#555" })}>✂</div>
      <div style={abs(0.08, 0.6, { width: "84cqw", height: "29cqh", border: "0.3cqh dashed #555", padding: "2.4cqh 4cqw", background: "#fbf6ea" })}>
        <div className={anton.className} style={{ fontSize: fs(0.015), letterSpacing: "0.16em", color: PINK }}>COUPON · DROP 01</div>
        <div className={anton.className} style={{ fontSize: fs(0.04), marginTop: "0.8cqh" }}>ZUGANGSCODE</div>
        <div style={{ marginTop: "2.4cqh", borderBottom: "0.2cqh solid #333", width: "100%", height: "3cqh" }} />
        <div style={{ display: "flex", gap: "2cqw", marginTop: "2.6cqh", flexWrap: "wrap" }}>
          <Link href="/join" className={anton.className} style={{ fontSize: fs(0.018), background: INK, color: "#fff", padding: "1cqh 3cqw", borderRadius: "99px" }}>
            CODE EINLÖSEN →
          </Link>
          <Link href="/members/kit-builder" className={anton.className} style={{ fontSize: fs(0.018), border: `0.25cqh solid ${INK}`, padding: "0.8cqh 3cqw", borderRadius: "99px" }}>
            ZUM KIT BUILDER
          </Link>
        </div>
      </div>
      <PhotoSticker src={P(10)} x={0.68} y={0.52} d={0.16} rot={8} pos="50% 55%" />
      <Folio n={n} />
    </Paper>
  );
}

/* ---------- 17: back cover ---------- */
function BackCover() {
  return (
    <Paper bg="#05070d">
      <Photo src={P(17)} pos="50% 45%" style={{ filter: "none" }} />
      <div className={modak.className} style={abs(0, 0.8, { width: "100cqw", textAlign: "center", fontSize: fs(0.08), color: "#fff", WebkitTextStroke: "0.05em #111", paintOrder: "stroke fill" })}>NOSO</div>
      <div className={anton.className} style={abs(0, 0.9, { width: "100cqw", textAlign: "center", fontSize: fs(0.018), letterSpacing: "0.2em", color: "rgba(255,255,255,.75)" })}>NOT FOR SALE. FOR RIDERS.</div>
    </Paper>
  );
}

/* ---------- the whole magazine ---------- */
export type MagazinePage = { key: string; node: ReactNode };

// Spreads: even pages are on the left, odd pages on the right.
export function buildPages(): MagazinePage[] {
  const jersey = { num: "01", title: "DAS JERSEY", line: "Orange, damit dich jedes Auto sieht. Und jeder, der hinter dir fährt.", specs: "RACE FIT · LEICHTES FUNKTIONSGEWEBE · DREI RÜCKENTASCHEN · XS–XXL" };
  const bib = { num: "02", title: "DIE BIB", line: "Sterne, wo andere nur Schwarz haben.", specs: "PRO-POLSTER · BREITE TRÄGER · SILIKON-BEINABSCHLUSS · XS–XXL" };
  const pages: [string, (n: number) => ReactNode][] = [
    ["inside-cover", () => <InsideCover />],
    ["contents", () => <Contents entries={buildEntries()} />],
    ["opener-l", (n) => <OpenerSpread side="left" n={n} />],
    ["opener-r", (n) => <OpenerSpread side="right" n={n} />],
    ["orange-back", (n) => <FullPhoto src={P(5)} pos="50% 50%" n={n} />],
    ["editorial", (n) => <Editorial n={n} />],
    ["jersey-photo", (n) => <FullPhoto src={P(15)} pos="50% 0%" n={n} />],
    [
      "jersey",
      (n) => (
        <ProductSpreadPage
          n={n}
          {...jersey}
          shots={[
            { src: P(8), pos: "50% 45%", caption: "fett gedruckt" },
            { src: P(16), pos: "50% 40%", caption: "+ die Weste" },
          ]}
          sticker={
            <Sticker x={0.64} y={0.06} rot={10} round>
              <span>NUR FÜR</span>
              <span>MEMBERS</span>
            </Sticker>
          }
        />
      ),
    ],
    ["crew-l", (n) => <CrewSpread side="left" n={n} />],
    ["crew-r", (n) => <CrewSpread side="right" n={n} />],
    [
      "bib",
      (n) => (
        <ProductSpreadPage
          n={n}
          {...bib}
          shots={[
            { src: P(1), pos: "50% 60%", caption: "drei Sterne" },
            { src: P(12), pos: "18% 82%", caption: "in Bewegung" },
          ]}
          sticker={
            <Sticker x={0.55} y={0.08} rot={-8} bg={INK}>
              NOT FOR SALE
            </Sticker>
          }
        />
      ),
    ],
    ["bib-photo", (n) => <FullPhoto src={P(14)} pos="55% 50%" n={n} />],
    ["details-l", (n) => <DetailsSpread side="left" n={n} />],
    ["details-r", (n) => <DetailsSpread side="right" n={n} />],
    ["ride-l", (n) => <RideSpread side="left" n={n} />],
    ["ride-r", (n) => <RideSpread side="right" n={n} />],
    ["join", (n) => <JoinPage n={n} />],
    ["back", () => <BackCover />],
  ];
  return pages.map(([key, make], i) => ({ key, node: make(i) }));
}

/* ================================================================
   The same two first pages on the 3D brochure: the pictures that scripts/render_magazine_pages.py took of
   them, so the brochure, the flipbook and the sharp HTML pages laid over it all show exactly the same.
   ================================================================ */
export const pagePicture = (i: number) => `/brochure/pages/${String(i).padStart(2, "0")}.jpg`;

export async function drawFirstSpread(left: CanvasRenderingContext2D, right: CanvasRenderingContext2D, w: number, h: number) {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((ok, fail) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = fail;
      img.src = src;
    });
  const [l, r] = await Promise.all([load(pagePicture(0)), load(pagePicture(1))]);
  left.drawImage(l, 0, 0, w, h);
  right.drawImage(r, 0, 0, w, h);
}

// the contents page; page numbers follow the order in buildPages()
function buildEntries(): Entry[] {
  return [
    { page: 2, title: "Drop 01", sub: "Die Kollektion, Frühling 2027" },
    { page: 6, title: "Das Jersey", sub: "Orange, damit man dich sieht" },
    { page: 8, title: "Die Crew", sub: "Sonntagsfreunde" },
    { page: 10, title: "Die Bib", sub: "Sterne statt Schwarz" },
    { page: 12, title: "Details", sub: "Was man beim zweiten Blick sieht" },
    { page: 14, title: "Jeden Sonntag", sub: "Mitfahren und reinkommen" },
  ];
}
