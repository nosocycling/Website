"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";

/**
 * A sticker you can peel and drag.
 * - Hover: the arm (or corner) nearest the pointer lifts a little, as if it is about to come off.
 * - Press: that arm peels further. Drag: the whole sticker comes off the surface and follows the pointer.
 * - Release: it sticks back down where you let go.
 * The parent must be positioned and sized: it is the drag area. Dragging near the top or bottom of the
 * screen scrolls the page, so a parent as big as the page lets the sticker go anywhere.
 * The image should be a PNG with a transparent background; its alpha gives the outline and the arms.
 */
type Props = {
  imageSrc: string;
  width?: number;
  rotate?: number; // degrees
  peelBackHoverPct?: number; // how far an arm lifts on hover, % of the sticker's size in that direction
  peelBackActivePct?: number; // how far it peels while pressed / dragged
  curlRadius?: number; // px, how round the fold looks
  lightingIntensity?: number; // 0..1, strength of shading and shine
  finish?: "matte" | "holo";
  initialPosition?: { x: number | string; y: number | string }; // centre of the sticker inside the parent
  alt?: string;
  className?: string;
};

type V = { x: number; y: number };
const N = 360; // angular samples of the outline

// The rectangle (0,0)-(w,h) cut by the half-plane dot(p - c, d) <= s (below) or >= s (above), as a CSS polygon.
function halfPlane(w: number, h: number, c: V, d: V, s: number, keepBelow: boolean) {
  const pts: V[] = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
  const val = (p: V) => ((p.x - c.x) * d.x + (p.y - c.y) * d.y - s) * (keepBelow ? 1 : -1);
  const out: V[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const va = val(a);
    const vb = val(b);
    if (va <= 0) out.push(a);
    if (va * vb < 0) {
      const t = va / (va - vb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  if (out.length < 3) return "polygon(0 0, 0 0, 0 0)";
  return `polygon(${out.map((p) => `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`).join(", ")})`;
}

export default function StickerPeel({
  imageSrc,
  width = 180,
  rotate = 0,
  peelBackHoverPct = 8,
  peelBackActivePct = 30,
  curlRadius = 32,
  lightingIntensity = 0.75,
  finish = "matte",
  initialPosition = { x: "50%", y: "50%" },
  alt = "",
  className,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const flapShadeRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(width);

  // outline: distance from the centre to the edge for every angle (local px), and the angles of the arms
  const outline = useRef<{ r: Float32Array; arms: number[] } | null>(null);
  // interaction state, read by the animation loop
  const st = useRef({ hover: false, pressed: false, dragging: false, wantDir: -Math.PI / 2, dir: -Math.PI / 2 });
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  const last = useRef({ x: 0, y: 0 }); // last pointer position (client px)
  const scrollRaf = useRef(0);

  // size from the image's aspect ratio, and read its outline once loaded
  useEffect(() => {
    const img = imgRef.current!;
    const read = () => {
      if (!img.naturalWidth) return;
      setHeight((width * img.naturalHeight) / img.naturalWidth);
      const SW = 256;
      const SH = Math.round((SW * img.naturalHeight) / img.naturalWidth);
      const cv = document.createElement("canvas");
      cv.width = SW;
      cv.height = SH;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, SW, SH);
      let data: Uint8ClampedArray;
      try {
        data = ctx.getImageData(0, 0, SW, SH).data;
      } catch {
        return; // cross-origin image: fall back to the pointer direction
      }
      const k = width / SW;
      const r = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        let last = 0;
        for (let t = 0; t < Math.hypot(SW, SH) / 2; t += 0.5) {
          const x = Math.round(SW / 2 + dx * t);
          const y = Math.round(SH / 2 + dy * t);
          if (x < 0 || y < 0 || x >= SW || y >= SH) break;
          if (data[(y * SW + x) * 4 + 3] > 128) last = t;
        }
        r[i] = last * k;
      }
      const max = Math.max(...r);
      const arms: number[] = [];
      const win = 18;
      for (let i = 0; i < N; i++) {
        if (r[i] < 0.7 * max) continue;
        let peak = true;
        for (let j = -win; j <= win && peak; j++) {
          if (j === 0) continue;
          const o = r[(i + j + N) % N];
          if (o > r[i] || (j < 0 && o === r[i])) peak = false;
        }
        if (peak) arms.push((i / N) * Math.PI * 2);
      }
      outline.current = { r, arms };
    };
    if (img.complete) read();
    img.addEventListener("load", read);
    return () => img.removeEventListener("load", read);
  }, [width]);

  // The animation loop: springs for peel and lift; writes styles directly (no re-renders).
  useEffect(() => {
    const W = width;
    const H = height;
    const c = { x: W / 2, y: H / 2 };
    const s = st.current;
    let peel = 0, peelV = 0, lift = 0, liftV = 0;
    let raf = 0;

    // how far the outline reaches in direction a (support function)
    const reach = (a: number) => {
      const o = outline.current;
      if (!o) return Math.abs((W / 2) * Math.cos(a)) + Math.abs((H / 2) * Math.sin(a));
      let m = 0;
      for (let i = 0; i < N; i++) m = Math.max(m, o.r[i] * Math.cos((i / N) * Math.PI * 2 - a));
      return m;
    };
    let cache = { dir: NaN, fwd: 0, back: 0, hasOutline: false };

    const tick = () => {
      // switch to another arm only once the current one has settled back down
      const switching = s.wantDir !== s.dir;
      if (switching && peel < 0.6 && lift < 0.02) s.dir = s.wantDir;
      if (cache.dir !== s.dir || cache.hasOutline !== !!outline.current)
        cache = { dir: s.dir, fwd: reach(s.dir), back: reach(s.dir + Math.PI), hasOutline: !!outline.current };
      const size = cache.fwd + cache.back;
      const busy = s.pressed || s.dragging;

      const peelPct = busy ? peelBackActivePct : s.hover ? peelBackHoverPct : 0;
      const peelT = switching && !busy ? 0 : (peelPct / 100) * size;
      const liftT = s.dragging ? 1 : 0;

      peelV = peelV * 0.7 + (peelT - peel) * 0.13;
      peel = Math.max(0, peel + peelV);
      liftV = liftV * 0.68 + (liftT - lift) * 0.16;
      lift += liftV;

      const root = rootRef.current;
      const main = mainRef.current;
      const flap = flapRef.current;
      const shade = flapShadeRef.current;
      const contact = contactRef.current;
      if (root && main && flap && shade && contact) {
        const d = { x: Math.cos(s.dir), y: Math.sin(s.dir) };
        const fold = cache.fwd - peel; // fold line position along d, from the centre
        const deg = (Math.atan2(d.x, -d.y) * 180) / Math.PI; // CSS gradient angle pointing along d
        const th = (deg * Math.PI) / 180;
        const L = Math.abs(W * Math.sin(th)) + Math.abs(H * Math.cos(th)); // CSS gradient line length
        const at = (along: number) => `${(along + L / 2).toFixed(2)}px`; // gradient stop for a position along d
        const li = lightingIntensity;
        const peeled = peel > 0.3;

        // stuck part: everything up to the fold
        main.style.clipPath = peeled ? halfPlane(W, H, c, d, fold, true) : "none";
        // lifted flap, mirrored across the fold
        flap.style.display = peeled ? "block" : "none";
        if (peeled) {
          const k2 = 2 * (c.x * d.x + c.y * d.y + fold);
          flap.style.clipPath = halfPlane(W, H, c, d, fold, false);
          flap.style.transform = `matrix(${1 - 2 * d.x * d.x}, ${-2 * d.x * d.y}, ${-2 * d.x * d.y}, ${1 - 2 * d.y * d.y}, ${k2 * d.x}, ${k2 * d.y})`;
          const cr = Math.min(curlRadius, peel);
          shade.style.background = `linear-gradient(${deg}deg,
            #a39d92 ${at(fold)},
            #d2cdc3 ${at(fold + cr * 0.18)},
            rgba(255,255,255,${0.75 + 0.25 * li}) ${at(fold + cr * 0.5)},
            #eeebe4 ${at(fold + cr)},
            #e2ded6 ${at(cache.fwd)})`;
          contact.style.background = `linear-gradient(${deg}deg, transparent ${at(fold - cr * 1.2)}, rgba(0,0,0,${0.32 * li}) ${at(fold)})`;
        } else {
          contact.style.background = "none";
        }

        // lifted off the surface: a bit bigger, with a deeper shadow that stays pointing down on screen
        const rad = (-rotate * Math.PI) / 180;
        const oy = 1 + 16 * lift;
        root.style.scale = `${1 + 0.07 * lift}`;
        root.style.filter = `drop-shadow(${(-Math.sin(rad) * oy).toFixed(2)}px ${(Math.cos(rad) * oy).toFixed(2)}px ${(1.5 + 14 * lift).toFixed(2)}px rgba(0,0,0,${((0.3 + 0.25 * lift) * li).toFixed(3)}))`;
        root.style.cursor = s.dragging ? "grabbing" : "grab";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [width, height, rotate, peelBackHoverPct, peelBackActivePct, curlRadius, lightingIntensity, imageSrc]);

  // pointer → local sticker coordinates; aim at the nearest arm
  const aim = (e: ReactPointerEvent) => {
    const el = rootRef.current!;
    const r = el.getBoundingClientRect();
    const rad = (-rotate * Math.PI) / 180;
    const vx = e.clientX - (r.left + r.width / 2);
    const vy = e.clientY - (r.top + r.height / 2);
    const lx = vx * Math.cos(rad) - vy * Math.sin(rad);
    const ly = vx * Math.sin(rad) + vy * Math.cos(rad);
    const a = Math.atan2(ly, lx);
    const arms = outline.current?.arms;
    let dir = a;
    if (arms && arms.length) {
      let best = Infinity;
      for (const arm of arms) {
        const diff = Math.abs(Math.atan2(Math.sin(a - arm), Math.cos(a - arm)));
        if (diff < best) {
          best = diff;
          dir = arm;
        }
      }
    }
    if (!st.current.pressed) st.current.wantDir = dir; // keep the grabbed arm while pressed or dragged
    el.style.setProperty("--shine-x", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--shine-y", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    aim(e);
    st.current.dir = st.current.wantDir; // grab the arm under the pointer right away
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, sx: e.clientX + scrollX, sy: e.clientY + scrollY, ox: offset.current.x, oy: offset.current.y };
    last.current = { x: e.clientX, y: e.clientY };
    st.current.pressed = true;
    st.current.hover = true;
  };

  // move the sticker to the pointer; positions are in page coordinates, so scrolling while dragging works
  const moveTo = (clientX: number, clientY: number) => {
    const dr = drag.current!;
    const el = rootRef.current!;
    const parent = el.offsetParent as HTMLElement | null;
    let x = dr.ox + clientX + scrollX - dr.sx;
    let y = dr.oy + clientY + scrollY - dr.sy;
    if (parent) {
      // keep the sticker's centre inside the drag area
      const pr = parent.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2 - offset.current.x;
      const cy = r.top + r.height / 2 - offset.current.y;
      x = Math.min(pr.right - cx, Math.max(pr.left - cx, x));
      y = Math.min(pr.bottom - cy, Math.max(pr.top - cy, y));
    }
    offset.current = { x, y };
    el.style.translate = `${x}px ${y}px`;
  };

  // near the top or bottom edge of the screen the page scrolls along, so the sticker can go anywhere on the page
  const autoScroll = () => {
    scrollRaf.current = 0;
    if (!drag.current || !st.current.dragging) return;
    const edge = Math.min(90, innerHeight * 0.12);
    const { x, y } = last.current;
    const v = y < edge ? -(1 - y / edge) : y > innerHeight - edge ? 1 - (innerHeight - y) / edge : 0;
    if (v) {
      scrollBy({ top: v * 18, behavior: "instant" }); // the page has smooth scrolling on: that would lag behind
      moveTo(x, y);
    }
    scrollRaf.current = requestAnimationFrame(autoScroll);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    aim(e);
    const dr = drag.current;
    if (!dr || dr.id !== e.pointerId) return;
    last.current = { x: e.clientX, y: e.clientY };
    if (!st.current.dragging && Math.hypot(e.clientX + scrollX - dr.sx, e.clientY + scrollY - dr.sy) > 4) {
      st.current.dragging = true;
      if (!scrollRaf.current) scrollRaf.current = requestAnimationFrame(autoScroll);
    }
    if (!st.current.dragging) return;
    moveTo(e.clientX, e.clientY);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(scrollRaf.current);
    scrollRaf.current = 0;
    st.current.pressed = false;
    st.current.dragging = false;
    if (e.pointerType !== "mouse") st.current.hover = false;
  };

  const mask: CSSProperties = {
    maskImage: `url(${imageSrc})`,
    WebkitMaskImage: `url(${imageSrc})`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
  };
  const li = lightingIntensity;

  return (
    <div
      ref={rootRef}
      className={className}
      role="img"
      aria-label={alt || undefined}
      style={
        {
          position: "absolute",
          left: initialPosition.x,
          top: initialPosition.y,
          width,
          height,
          marginLeft: -width / 2,
          marginTop: -height / 2,
          rotate: `${rotate}deg`,
          touchAction: "none",
          cursor: "grab",
          userSelect: "none",
          "--shine-x": "50%",
          "--shine-y": "50%",
        } as CSSProperties
      }
      onPointerEnter={(e) => {
        st.current.hover = true;
        aim(e);
      }}
      onPointerLeave={() => {
        st.current.hover = false;
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* the part still stuck down: everything up to the fold */}
      <div ref={mainRef} style={{ position: "absolute", inset: 0, isolation: "isolate" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} src={imageSrc} alt="" draggable={false} style={{ display: "block", width: "100%", height: "100%", pointerEvents: "none" }} />
        {finish === "holo" && (
          <div
            style={{
              ...mask,
              position: "absolute",
              inset: 0,
              mixBlendMode: "soft-light",
              opacity: 0.6 * li,
              backgroundImage:
                "linear-gradient(115deg, transparent 18%, rgba(255,60,170,.7) 34%, rgba(80,220,255,.7) 45%, rgba(255,240,120,.65) 55%, rgba(140,255,170,.6) 64%, transparent 82%)",
              backgroundSize: "260% 260%",
              backgroundPosition: "var(--shine-x) var(--shine-y)",
              pointerEvents: "none",
            }}
          />
        )}
        {/* shadow the lifted flap casts just in front of the fold */}
        <div ref={contactRef} style={{ ...mask, position: "absolute", inset: 0, pointerEvents: "none" }} />
      </div>

      {/* the lifted flap: the sticker's paper back, mirrored across the fold */}
      <div style={{ position: "absolute", inset: 0, filter: `drop-shadow(0 ${3 + 4 * li}px ${4 + 5 * li}px rgba(0,0,0,${0.25 + 0.2 * li}))`, pointerEvents: "none" }}>
        <div ref={flapRef} style={{ position: "absolute", inset: 0, display: "none", transformOrigin: "0 0" }}>
          <div ref={flapShadeRef} style={{ ...mask, position: "absolute", inset: 0 }} />
        </div>
      </div>
    </div>
  );
}
