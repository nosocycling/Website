import * as THREE from "three";

/**
 * A 3D hardcover magazine you can leaf through: the closed book sits centred and slightly tilted,
 * opens to a spread, and every page bends in 3D while it turns (click, drag the page, or use the API).
 * Background is transparent so whatever sits behind the canvas (a video, a photo) shows through.
 *
 * Book space: the spine is the Y axis, right-hand pages lie on +X, the reader looks from +Z.
 */

export type FlipbookState = {
  sheet: number; // how many sheets are turned to the left
  sheets: number;
  pages: number;
  label: string; // "1", "2–3", … like a page counter
  zoom: number;
};

/** Where a page lies on screen while the book is still: CSS pixels within the canvas. */
export type PageRect = { page: number; x: number; y: number; w: number; h: number };
/** still: nothing moves (no turn, no drag, the book has slid into place); pages: the ones you see, left first */
export type FlipbookView = { still: boolean; pages: PageRect[] };

const W = 1; // page width
const DEFAULT_ASPECT = 1.36; // page height for a page 1 wide
const HARD_PAD = 0.026; // cover board overhang
const HARD_BOARD = 0.024; // cover board thickness
const LEAF = 0.0032; // paper thickness
const SEG_X = 48; // fine enough for a clean diagonal fold
const SEG_Y = 64;
const DEFAULT_TILT = 0.085; // the book lies slightly turned, like on a table
const FLIP_MS = 900;
const ZOOMS = [1, 1.5, 2.2];
const ROLL = 0.15; // radius of the paper's roll at the crease, mid-turn

type Sheet = {
  index: number;
  hard: boolean;
  pivot: THREE.Group; // sits on the spine
  geo?: THREE.PlaneGeometry; // soft pages: bent every frame
  base?: Float32Array; // flat x, y of each vertex
  t: number; // 0 = lying right, 1 = lying left
  from: number;
  to: number;
  start: number;
  dur: number;
  dir: 1 | -1; // which way it is turning (decides how the paper curls)
  grabY: number; // -1 bottom corner … 1 top corner
  meshes: THREE.Mesh[];
  curl: Curl | null; // set while the paper is held or released by hand
  curlAnim: { fx: number; fy: number; tx: number; ty: number; start: number; dur: number; end?: () => void; via?: [number, number] } | null;
};

/**
 * A hand-held page. Coordinates are in the page's own frame as if it lay on the right
 * (spine at x = 0, paper from x = 0 to W); side = -1 mirrors it for a page lying on the left.
 * G is the point of the paper that was grabbed, P is where that point is now (under the pointer).
 */
type Curl = { gx: number; gy: number; px: number; py: number; side: 1 | -1 };

/** A page: an image URL, or something already drawn (a canvas, an ImageBitmap, a loaded <img>). */
export type PageSource = string | HTMLCanvasElement | ImageBitmap | HTMLImageElement;

export type FlipbookOptions = {
  /** colour of the hard cover boards */
  coverColor?: string;
  /** page height ÷ page width (1.5 for a 2:3 page) */
  aspect?: number;
  /** sheets already turned when it opens (0 = closed on the front cover, 1 = first spread) */
  start?: number;
  /** how far the book is turned on the table, in radians (default a little) */
  tilt?: number;
  /** "soft": a magazine cover, flush with the pages, instead of hard boards */
  cover?: "hard" | "soft";
  /**
   * Fixes how tall one page is on screen (pixels, for a canvas of this size) instead of leaving room
   * for the toolbar; the spread is then centred exactly, so it can sit on top of a picture of itself.
   */
  pageHeight?: (viewW: number, viewH: number) => number;
  /**
   * Called whenever the book comes to rest or starts to move, with where the visible pages lie,
   * so sharp HTML pages can be laid over the pictures while nothing moves.
   */
  onView?: (v: FlipbookView) => void;
};

export function createFlipbook(canvas: HTMLCanvasElement, pageUrls: PageSource[], onState: (s: FlipbookState) => void, opts: FlipbookOptions = {}) {
  const coverColor = opts.coverColor ?? "#1f1f1d";
  const H = opts.aspect ?? DEFAULT_ASPECT; // page height
  const TILT = opts.tilt ?? DEFAULT_TILT;
  const soft = opts.cover === "soft";
  const PAD = soft ? 0 : HARD_PAD;
  const BOARD = soft ? LEAF * 1.5 : HARD_BOARD;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  // a long lens when the book has to match a flat picture, so it barely shows perspective
  const camera = new THREE.PerspectiveCamera(opts.pageHeight ? 12 : 28, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d4cc, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-1.6, 2.4, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2, bottom: -2, near: 0.5, far: 12 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.008;
  sun.shadow.radius = 6;
  scene.add(sun);
  scene.add(sun.target);

  const book = new THREE.Group();
  book.rotation.z = TILT;
  scene.add(book);

  // the shadow the book throws on whatever is behind it
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.28 }));
  ground.position.z = -0.002;
  ground.receiveShadow = true;
  book.add(ground);

  /* ---------- pages → textures ---------- */
  let dirty = true; // something changed: render the next frame
  let disposed = false;
  const n = pageUrls.length;
  const S = Math.max(2, Math.ceil(n / 2));
  const textures: THREE.CanvasTexture[] = [];
  // every texture a page appears on, so a page can be (re)drawn later
  const painters: ((img?: Exclude<PageSource, string>) => void)[][] = [];
  const loadIds: number[] = [];
  function load(i: number, src: PageSource | undefined) {
    const id = (loadIds[i] = (loadIds[i] ?? 0) + 1);
    const draw = (img?: Exclude<PageSource, string>) => {
      if (disposed || loadIds[i] !== id) return;
      for (const p of painters[i] ?? []) p(img);
    };
    if (!src) return draw();
    if (typeof src !== "string") return draw(src);
    const img = new Image();
    img.onload = () => draw(img);
    img.src = src;
  }
  // kinds: a paper page seen on the right / on the left, the outside of a cover board,
  // or the inside of a cover board (a page glued on, with the cover colour showing around it)
  type Kind = "right" | "left" | "outer" | "innerLeft" | "innerRight";
  const pageTex = (i: number, kind: Kind) => {
    const board = kind === "outer" || kind === "innerLeft" || kind === "innerRight";
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round(board ? (1024 * (H + 2 * PAD)) / (W + PAD) : (1024 * H) / W);
    const g = c.getContext("2d")!;
    // where the page sits on this canvas
    const px = (PAD / (W + PAD)) * c.width;
    const py = (PAD / (H + 2 * PAD)) * c.height;
    const rect =
      kind === "innerLeft" ? [px, py, c.width - px, c.height - 2 * py]
      : kind === "innerRight" ? [0, py, c.width - px, c.height - 2 * py]
      : [0, 0, c.width, c.height];
    const spine = kind === "right" || kind === "innerRight" ? "left" : kind === "left" || kind === "innerLeft" ? "right" : null;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (kind === "left") {
      // a soft page's back is seen from behind, so mirror it
      tex.repeat.x = -1;
      tex.offset.x = 1;
    }
    textures.push(tex);
    const paint = (img?: Exclude<PageSource, string>) => {
      g.fillStyle = coverColor;
      g.fillRect(0, 0, c.width, c.height);
      const [x, y, w, h] = rect;
      g.fillStyle = "#fbfaf6";
      g.fillRect(x, y, w, h);
      if (img) {
        const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
        const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
        const s = Math.max(w / iw, h / ih);
        const sw = w / s, sh = h / s;
        g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
      }
      if (spine) {
        // shade into the spine, like paper curving into the binding
        const gw = w * 0.12;
        const x0 = spine === "left" ? x : x + w;
        const gr = g.createLinearGradient(x0, 0, spine === "left" ? x + gw : x + w - gw, 0);
        gr.addColorStop(0, "rgba(0,0,0,.28)");
        gr.addColorStop(0.25, "rgba(0,0,0,.09)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr;
        g.fillRect(spine === "left" ? x : x + w - gw, y, gw, h);
      }
      tex.needsUpdate = true;
      dirty = true;
    };
    (painters[i] ??= []).push(paint);
    load(i, pageUrls[i]);
    return tex;
  };

  /* ---------- sheets ---------- */
  const paperEdge = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.9 });
  const sheets: Sheet[] = [];
  for (let k = 0; k < S; k++) {
    const hard = k === 0 || k === S - 1;
    const pivot = new THREE.Group();
    book.add(pivot);
    const frontTex = pageTex(2 * k, !hard ? "right" : k === 0 ? "outer" : "innerRight");
    const backTex = pageTex(2 * k + 1, !hard ? "left" : k === 0 ? "innerLeft" : "outer");
    const sheet: Sheet = { index: k, hard, pivot, t: 0, from: 0, to: 0, start: 0, dur: FLIP_MS, dir: 1, grabY: 0, meshes: [], curl: null, curlAnim: null };
    if (hard) {
      const edge = new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.6 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(W + PAD, H + PAD * 2, BOARD), [
        edge, edge, edge, edge,
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.55 }),
        new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.75 }),
      ]);
      board.geometry.translate((W + PAD) / 2, 0, 0);
      board.castShadow = board.receiveShadow = true;
      pivot.add(board);
      sheet.meshes.push(board);
    } else {
      const geo = new THREE.PlaneGeometry(W, H, SEG_X, SEG_Y);
      geo.translate(W / 2, 0, 0);
      const base = new Float32Array(geo.attributes.position.array as Float32Array);
      const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.82, side: THREE.FrontSide }));
      const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.82, side: THREE.BackSide }));
      for (const m of [front, back]) {
        m.receiveShadow = true;
        pivot.add(m);
      }
      sheet.geo = geo;
      sheet.base = base;
      sheet.meshes.push(front, back);
    }
    sheets.push(sheet);
  }

  // page blocks: the stacked paper under the top page on each side (gives the book its thickness)
  const blockR = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paperEdge);
  const blockL = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), paperEdge);
  for (const b of [blockR, blockL]) {
    b.castShadow = b.receiveShadow = true;
    book.add(b);
  }

  const thick = (s: Sheet) => (s.hard ? BOARD : LEAF);
  // height of a sheet when it lies on the right / on the left
  const zRight = (k: number) => sheets.slice(k + 1).reduce((a, s) => a + thick(s), 0) + thick(sheets[k]) / 2;
  const zLeft = (k: number) => sheets.slice(0, k).reduce((a, s) => a + thick(s), 0) + thick(sheets[k]) / 2;

  function pose(s: Sheet) {
    if (s.curl && !s.hard) return poseCurl(s, s.curl);
    const t = s.t;
    s.pivot.position.z = THREE.MathUtils.lerp(zRight(s.index), zLeft(s.index), t) + Math.sin(t * Math.PI) * 0.01;
    if (s.hard) {
      s.pivot.rotation.y = -t * Math.PI;
      return;
    }
    // bend the paper: the free edge leads, the corner that was grabbed leads a little more
    const pos = s.geo!.attributes.position as THREE.BufferAttribute;
    const base = s.base!;
    const lift = Math.sin(t * Math.PI);
    const theta = t * Math.PI;
    const cols = SEG_X + 1;
    for (let j = 0; j <= SEG_Y; j++) {
      const yN = base[(j * cols) * 3 + 1] / (H / 2);
      let x = 0, z = 0;
      for (let i = 0; i < cols; i++) {
        const idx = j * cols + i;
        if (i > 0) {
          const u = (i - 0.5) / SEG_X;
          const a = theta + s.dir * lift * (0.95 * u * u + 0.45 * u * u * yN * s.grabY);
          const ds = W / SEG_X;
          x += ds * Math.cos(a);
          z += ds * Math.sin(a);
        }
        pos.setXYZ(idx, x, base[idx * 3 + 1], z);
      }
    }
    pos.needsUpdate = true;
    s.geo!.computeVertexNormals();
    s.geo!.computeBoundingSphere();
  }

  /**
   * Fold the paper so that the grabbed point G lies exactly under the pointer P.
   * The crease is the line halfway between G and P, square to G→P (a mirror fold);
   * near the crease the paper rolls round a cylinder, so it bends instead of creasing.
   * The roll is widest mid-turn and shrinks to nothing at the start and the end,
   * so the page lands perfectly flat.
   */
  function poseCurl(s: Sheet, c: Curl) {
    const pos = s.geo!.attributes.position as THREE.BufferAttribute;
    const base = s.base!;
    const dx = c.gx - c.px, dy = c.gy - c.py;
    const dist = Math.hypot(dx, dy);
    const toEnd = Math.hypot(c.px + c.gx, c.py - c.gy);
    let r = ROLL * W * THREE.MathUtils.clamp(Math.min(dist, toEnd) / (0.55 * W), 0, 1);
    r = Math.min(r, (dist / Math.PI) * 0.999);
    const nx = dist > 1e-6 ? dx / dist : 1, ny = dist > 1e-6 ? dy / dist : 0;
    // the page is stitched along the whole spine: the roll may never reach it, so
    // near the spine it tightens until the fold runs exactly through the stitching
    const mx = (c.gx + c.px) / 2, my = (c.gy + c.py) / 2;
    for (const by of [H / 2, -H / 2]) {
      const dB = (0 - mx) * nx + (by - my) * ny; // <= 0 while the spine end stays put
      r = Math.min(r, Math.max(0, (-2 * dB) / Math.PI));
    }
    const a = (dist - Math.PI * r) / 2; // where the roll starts, measured from P towards G
    const lx = c.px + nx * a, ly = c.py + ny * a;
    for (let i = 0; i < pos.count; i++) {
      const u = base[i * 3], y = base[i * 3 + 1];
      let X = u, Y = y, Z = 0;
      const d = (u - lx) * nx + (y - ly) * ny; // distance past the start of the roll
      if (dist > 1e-6 && d > 0) {
        const bx = u - nx * d, by = y - ny * d;
        if (d < Math.PI * r) {
          const phi = d / r;
          X = bx + nx * r * Math.sin(phi);
          Y = by + ny * r * Math.sin(phi);
          Z = r * (1 - Math.cos(phi));
        } else {
          X = bx - nx * (d - Math.PI * r);
          Y = by - ny * (d - Math.PI * r);
          Z = 2 * r;
        }
      }
      pos.setXYZ(i, c.side * X, Y, Z);
    }
    pos.needsUpdate = true;
    s.geo!.computeVertexNormals();
    s.geo!.computeBoundingSphere();
    // lift from its own stack towards the other one as it goes over
    const k = THREE.MathUtils.clamp((c.gx - c.px) / (2 * c.gx), 0, 1);
    const tt = c.side === 1 ? k : 1 - k;
    s.pivot.position.z = THREE.MathUtils.lerp(zRight(s.index), zLeft(s.index), tt);
  }

  // the paper can't stretch: P stays within reach of both ends of the spine, it only
  // moves towards the spine, and the fold stays fairly upright (a page turns sideways,
  // it never opens from the bottom up)
  const MAX_TILT = Math.tan(THREE.MathUtils.degToRad(24));
  function reach(c: Curl, px: number, py: number) {
    const out = clampReach(c, px, py);
    c.px = out[0];
    c.py = out[1];
  }
  function clampReach(c: Curl, px: number, py: number): [number, number] {
    px = Math.min(px, c.gx);
    // the fold may lean most mid-turn and straightens out towards the spine, so the
    // page lies down square on the other side instead of swinging past the book
    const lean = THREE.MathUtils.clamp((c.gx + px) / (2 * c.gx), 0, 1) ** 2;
    const lim = (c.gx - px) * MAX_TILT * lean;
    py = c.gy + THREE.MathUtils.clamp(py - c.gy, -lim, lim);
    for (const by of [H / 2, -H / 2]) {
      const R = Math.hypot(c.gx, c.gy - by);
      const ex = px, ey = py - by;
      const d = Math.hypot(ex, ey);
      if (d > R) {
        px = (ex / d) * R;
        py = by + (ey / d) * R;
      }
    }
    return [px, py];
  }

  // move the held point somewhere over time (release, click-turn)
  // via: bend the path through a control point and run it in one smooth sweep
  function curlTo(s: Sheet, tx: number, ty: number, dur: number, end?: () => void, via?: [number, number]) {
    const c = s.curl!;
    s.curlAnim = { fx: c.px, fy: c.py, tx, ty, start: performance.now(), dur, end, via };
    dirty = true;
  }

  function settle(s: Sheet, onLeft: boolean) {
    s.curl = null;
    s.curlAnim = null;
    s.t = s.from = s.to = onLeft ? 1 : 0;
    pose(s);
  }

  function layoutBlocks() {
    const soft = sheets.filter((s) => !s.hard);
    const resting = (s: Sheet) => !s.curl && s.t === s.to;
    const right = soft.filter((s) => resting(s) && s.t === 0).length;
    const left = soft.filter((s) => resting(s) && s.t === 1).length;
    const set = (b: THREE.Mesh, count: number, side: 1 | -1) => {
      b.visible = count > 1;
      const d = Math.max(0.0001, (count - 1) * LEAF);
      b.scale.set(W - 0.004, H - 0.004, d);
      b.position.set((side * W) / 2, 0, BOARD + d / 2);
    };
    set(blockR, right, 1);
    set(blockL, left, -1);
  }

  /* ---------- state ---------- */
  let cur = 0; // sheets turned
  let zoomIdx = 0;
  const pan = new THREE.Vector2();
  let shift = -W / 2; // book slides so that what you look at is centred
  const label = () => {
    if (cur === 0) return "1";
    if (cur >= S) return String(n);
    const l = 2 * cur, r = Math.min(n, 2 * cur + 1);
    return l === r ? String(l) : `${l}–${r}`;
  };
  const emit = () => onState({ sheet: cur, sheets: S, pages: n, label: label(), zoom: ZOOMS[zoomIdx] });

  function animate(s: Sheet, to: number, dur = FLIP_MS) {
    s.from = s.t;
    s.to = to;
    s.start = performance.now();
    s.dur = dur * Math.max(0.25, Math.abs(to - s.t));
    s.dir = to > s.t ? 1 : -1;
    dirty = true;
  }

  function goTo(target: number, instant = false) {
    target = THREE.MathUtils.clamp(target, 0, S);
    if (target === cur) return;
    const fwd = target > cur;
    // everything in between jumps; only the last sheet turns visibly
    for (const s of sheets) {
      s.curl = null;
      s.curlAnim = null;
      const to = s.index < target ? 1 : 0;
      const turning = fwd ? s.index === target - 1 : s.index === target;
      if (turning && !instant) {
        s.grabY = 0;
        animate(s, to);
      } else if (s.to !== to || s.t !== to) {
        s.t = s.from = s.to = to;
        pose(s);
      }
    }
    cur = target;
    emit();
  }

  /* ---------- camera ---------- */
  let viewW = 1, viewH = 1;
  function placeCamera() {
    const aspect = viewW / viewH;
    camera.aspect = aspect;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let dist: number, dy: number;
    if (opts.pageHeight) {
      // the top page (a little above z = 0) is exactly this tall on screen
      const top = BOARD + LEAF * 6;
      dist = (H * viewH) / (2 * tan * Math.max(1, opts.pageHeight(viewW, viewH))) / ZOOMS[zoomIdx];
      dy = 0;
      camera.position.set(pan.x, pan.y, dist + top);
      camera.lookAt(pan.x, pan.y, 0);
    } else {
      const needH = (H + PAD * 2) * 1.34; // room for the toolbar
      const needW = (2 * W + PAD * 2) * 1.22; // room for the side arrows
      dist = Math.max(needH / (2 * tan), needW / (2 * tan * aspect)) / ZOOMS[zoomIdx];
      // look a little below the middle so the book sits above the toolbar
      dy = -0.06;
      camera.position.set(pan.x, pan.y + dy, dist + 0.2);
      camera.lookAt(pan.x, pan.y + dy, 0);
    }
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* ---------- pointer: click, drag to turn, pan when zoomed ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane();
  const hit = new THREE.Vector3();
  function bookPoint(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    book.updateMatrixWorld();
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(book.matrixWorld);
    const point = new THREE.Vector3(0, 0, 0.03).applyMatrix4(book.matrixWorld);
    plane.setFromNormalAndCoplanarPoint(normal, point);
    if (!raycaster.ray.intersectPlane(plane, hit)) return null;
    return book.worldToLocal(hit.clone());
  }

  type Drag = {
    sheet: Sheet;
    target: number;
    x0: number;
    y0: number;
    moved: boolean;
    lastX: number;
    lastT: number;
    vx: number; // towards the spine is negative (in the page's own frame)
    aim: [number, number] | null; // where the hand wants the paper; it follows softly
  } | null;
  let drag: Drag = null;
  let panning: { x: number; y: number; px: number; py: number } | null = null;
  let offY = 0; // grab point → fold anchor

  const onPage = (p: THREE.Vector3) => Math.abs(p.y) <= H / 2 + PAD && Math.abs(p.x) <= W + PAD;
  const clampY = (y: number) => THREE.MathUtils.clamp(y, -H / 2, H / 2);

  const capture = (e: PointerEvent) => {
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
  };

  function onDown(e: PointerEvent) {
    if (e.button !== 0) return;
    if (ZOOMS[zoomIdx] > 1) {
      panning = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      capture(e);
      return;
    }
    const p = bookPoint(e);
    if (!p || !onPage(p)) return;
    const right = p.x > 0;
    const s = right ? sheets[cur] : sheets[cur - 1];
    if (!s) return;
    const side: 1 | -1 = right ? 1 : -1;
    // a page that is still falling back can be caught again; anything else is still moving
    const catchable = !!s.curl && s.curl.side === side;
    if (s.t !== s.to || (s.curlAnim && !catchable)) return;
    if (!s.hard) {
      // grab the paper exactly where the pointer is (not too close to the spine)
      const gx = THREE.MathUtils.clamp(side * p.x, W * 0.3, W);
      const y0 = clampY(p.y);
      // real paper held above or below the middle bends from that corner: the fold
      // is anchored on the nearer edge so the far corner never swings out of the book
      const pull = THREE.MathUtils.smoothstep(Math.abs(y0), H * 0.1, H * 0.34);
      const gy = y0 + (Math.sign(y0) * H / 2 - y0) * pull;
      offY = gy - y0;
      if (s.curl && catchable) {
        // caught while falling back: keep the paper where it is and carry on from there
        s.curlAnim = null;
        s.curl.gx = gx;
        s.curl.gy = gy;
        reach(s.curl, side * p.x, p.y + offY);
      } else {
        s.curl = { gx, gy, px: gx, py: gy, side };
      }
    }
    s.grabY = THREE.MathUtils.clamp(p.y / (H / 2), -1, 1);
    s.dir = side;
    drag = { sheet: s, target: right ? cur + 1 : cur - 1, x0: e.clientX, y0: e.clientY, moved: false, lastX: side * p.x, lastT: performance.now(), vx: 0, aim: null };
    capture(e);
  }

  function onMove(e: PointerEvent) {
    if (panning) {
      const r = canvas.getBoundingClientRect();
      const k = (2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / r.height;
      pan.set(panning.px - (e.clientX - panning.x) * k, panning.py + (e.clientY - panning.y) * k);
      placeCamera();
      return;
    }
    const p = bookPoint(e);
    if (drag) {
      if (!p) return;
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
      if (!drag.moved) return;
      const s = drag.sheet;
      const side = s.curl?.side ?? (drag.target > cur ? 1 : -1);
      const now = performance.now();
      const fx = side * p.x;
      drag.vx = 0.7 * drag.vx + 0.3 * ((fx - drag.lastX) / Math.max(1, now - drag.lastT));
      drag.lastX = fx;
      drag.lastT = now;
      if (s.curl) drag.aim = clampReach(s.curl, fx, p.y + offY); // the grabbed point follows the pointer
      else {
        // a stiff cover board just swings round the spine, its edge under the pointer
        const cos = THREE.MathUtils.clamp(p.x / (W + PAD), -1, 1);
        s.t = s.from = s.to = THREE.MathUtils.clamp(Math.acos(cos) / Math.PI, 0.001, 0.999);
      }
      dirty = true;
      return;
    }
    // just hovering never moves the paper; it only shows that the page can be taken
    canvas.style.cursor = p && onPage(p) && (p.x > 0 ? cur < S : cur > 0) ? "grab" : "";
  }

  function onUp(e: PointerEvent) {
    if (panning) {
      panning = null;
      return;
    }
    if (!drag) return;
    const d = drag;
    drag = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* never captured */
    }
    const s = d.sheet;
    const forward = d.target > cur;
    const c = s.curl;
    if (!d.moved) {
      if (c) {
        // a click turns the page from where it was clicked: that point travels over to the other side
        const nextCur = d.target;
        cur = nextCur;
        emit();
        const lift = 0.06 * H * (c.gy >= 0 ? -1 : 1) * (Math.abs(c.gy) > H * 0.25 ? 1 : 0.4);
        // one continuous arc over the spine (the corner lifts a little on the way)
        curlTo(s, -c.gx, c.gy, FLIP_MS, () => settle(s, s.index < cur), [0, c.gy + 2 * lift]);
      } else goTo(d.target);
      return;
    }
    if (c) {
      // finish the turn if it went past the middle or was flicked; otherwise it falls back
      const progress = (c.gx - c.px) / (2 * c.gx);
      const done = progress > 0.5 || d.vx < -0.0025 || (progress > 0.2 && d.vx < -0.001);
      const back = d.vx > 0.0025;
      if (done && !back) {
        cur = d.target;
        emit();
        const left = Math.hypot(c.px + c.gx, c.py - c.gy);
        curlTo(s, -c.gx, c.gy, 260 + 420 * (left / (2 * W)), () => settle(s, s.index < cur));
      } else {
        const left = Math.hypot(c.px - c.gx, c.py - c.gy);
        curlTo(s, c.gx, c.gy, 220 + 380 * (left / (2 * W)), () => settle(s, s.index < cur));
      }
      return;
    }
    // stiff cover
    const done = forward ? s.t > 0.3 || d.vx < -0.002 : s.t < 0.7 || d.vx < -0.002;
    if (done) {
      cur = d.target;
      animate(s, forward ? 1 : 0, 700);
      emit();
    } else {
      animate(s, forward ? 0 : 1, 500);
    }
  }

  function onLeave() {
    canvas.style.cursor = "";
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  /* ---------- loop ---------- */
  let raf = 0;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  let last = performance.now();
  function loop() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let moving = false;
    for (const s of sheets) {
      if (s.curlAnim && s.curl) {
        const A = s.curlAnim;
        const k = Math.min(1, (now - A.start) / A.dur);
        if (A.via) {
          // gentle start, glide, soft landing; quadratic curve through the control point
          const e = 0.5 - 0.5 * Math.cos(Math.PI * k);
          const a = (1 - e) * (1 - e), b = 2 * (1 - e) * e, d = e * e;
          s.curl.px = a * A.fx + b * A.via[0] + d * A.tx;
          s.curl.py = a * A.fy + b * A.via[1] + d * A.ty;
        } else {
          const e = 1 - Math.pow(1 - k, 3);
          s.curl.px = A.fx + (A.tx - A.fx) * e;
          s.curl.py = A.fy + (A.ty - A.fy) * e;
        }
        pose(s);
        moving = true;
        for (const m of s.meshes) m.castShadow = true;
        if (k >= 1) {
          s.curlAnim = null;
          A.end?.();
        }
        continue;
      }
      if (drag?.sheet === s) {
        if (s.curl && drag.aim) {
          // paper has a little weight: it trails the hand instead of jumping
          const f = 1 - Math.exp(-dt * 16);
          s.curl.px += (drag.aim[0] - s.curl.px) * f;
          s.curl.py += (drag.aim[1] - s.curl.py) * f;
        }
        pose(s);
        moving = true;
        continue;
      }
      if (s.t !== s.to) {
        const k = Math.min(1, (now - s.start) / s.dur);
        s.t = k >= 1 ? s.to : s.from + (s.to - s.from) * ease(k);
        moving = true;
      }
      const active = (s.t !== 0 && s.t !== 1) || !!s.curl;
      for (const m of s.meshes) m.castShadow = s.hard || active;
      if (moving || dirty) pose(s);
    }
    // closed front: cover centred; closed back: back cover centred; open: spine centred
    const wantShift = cur === 0 ? -W / 2 : cur >= S ? W / 2 : 0;
    const nextShift = shift + (wantShift - shift) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(nextShift - shift) > 1e-5) {
      shift = nextShift;
      moving = true;
    } else shift = wantShift;
    book.position.x = shift * Math.cos(TILT);
    book.position.y = shift * Math.sin(TILT);
    if (moving || dirty) {
      layoutBlocks();
      renderer.render(scene, camera);
      dirty = false;
    }
    report(shift === wantShift);
    raf = requestAnimationFrame(loop);
  }

  // tell opts.onView where the visible pages lie, whenever that (or whether the book is still) changes
  let lastView = "";
  const corner = new THREE.Vector3();
  function project(x: number, y: number, z: number) {
    corner.set(x, y, z);
    book.localToWorld(corner).project(camera);
    return [((corner.x + 1) / 2) * viewW, ((1 - corner.y) / 2) * viewH];
  }
  function pageRect(page: number, s: Sheet, onLeft: boolean): PageRect {
    // the top face of the sheet lying there
    const z = (onLeft ? zLeft(s.index) : zRight(s.index)) + (s.hard ? BOARD / 2 : 0);
    const x0 = onLeft ? -(W + (s.hard ? PAD : 0)) : 0, x1 = onLeft ? 0 : W + (s.hard ? PAD : 0);
    const hh = H / 2 + (s.hard ? PAD : 0);
    const [ax, ay] = project(x0, hh, z);
    const [bx, by] = project(x1, -hh, z);
    return { page, x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
  }
  function report(settled: boolean) {
    if (!opts.onView) return;
    const still = settled && !drag?.moved && !panning && sheets.every((s) => !s.curlAnim && s.t === s.to);
    const pages: PageRect[] = [];
    if (still) {
      book.updateMatrixWorld();
      if (cur > 0) pages.push(pageRect(2 * cur - 1, sheets[cur - 1], true));
      if (cur < S && 2 * cur < n) pages.push(pageRect(2 * cur, sheets[cur], false));
    }
    const key = still + pages.map((p) => [p.page, p.x, p.y, p.w, p.h].map((v) => v.toFixed(2)).join()).join("|");
    if (key === lastView) return;
    lastView = key;
    opts.onView({ still, pages });
  }

  sheets.forEach(pose);
  if (opts.start) goTo(opts.start, true);
  shift = cur === 0 ? -W / 2 : cur >= S ? W / 2 : 0;
  layoutBlocks();
  emit();
  loop();

  return {
    next: () => goTo(cur + 1),
    prev: () => goTo(cur - 1),
    goTo: (sheet: number) => goTo(sheet),
    /** swap one page's picture (e.g. once an HTML page has been drawn to a canvas) */
    setPage: (i: number, src: PageSource) => load(i, src),
    zoom(step: 1 | -1) {
      zoomIdx = THREE.MathUtils.clamp(zoomIdx + step, 0, ZOOMS.length - 1);
      if (zoomIdx === 0) pan.set(0, 0);
      placeCamera();
      emit();
    },
    resize(w: number, h: number) {
      viewW = Math.max(1, w);
      viewH = Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(viewW, viewH, false);
      placeCamera();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      textures.forEach((t) => t.dispose());
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
    },
  };
}

export type Flipbook = ReturnType<typeof createFlipbook>;
