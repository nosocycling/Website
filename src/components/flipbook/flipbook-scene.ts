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

const W = 1; // page width
const H = 1.36; // page height
const PAD = 0.026; // cover board overhang
const BOARD = 0.024; // cover board thickness
const LEAF = 0.0032; // paper thickness
const SEG_X = 40;
const SEG_Y = 8;
const TILT = 0.085; // the book lies slightly turned, like on a table
const FLIP_MS = 900;
const ZOOMS = [1, 1.5, 2.2];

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
};

export function createFlipbook(canvas: HTMLCanvasElement, pageUrls: string[], onState: (s: FlipbookState) => void, coverColor = "#1f1f1d") {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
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
  const n = pageUrls.length;
  const S = Math.max(2, Math.ceil(n / 2));
  const textures: THREE.CanvasTexture[] = [];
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
    const paint = (img?: HTMLImageElement) => {
      g.fillStyle = coverColor;
      g.fillRect(0, 0, c.width, c.height);
      const [x, y, w, h] = rect;
      g.fillStyle = "#fbfaf6";
      g.fillRect(x, y, w, h);
      if (img) {
        const s = Math.max(w / img.width, h / img.height);
        const sw = w / s, sh = h / s;
        g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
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
    paint();
    const url = pageUrls[i];
    if (url) {
      const img = new Image();
      img.onload = () => !disposed && paint(img);
      img.src = url;
    }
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
    const sheet: Sheet = { index: k, hard, pivot, t: 0, from: 0, to: 0, start: 0, dur: FLIP_MS, dir: 1, grabY: 0, meshes: [] };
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

  function layoutBlocks() {
    const soft = sheets.filter((s) => !s.hard);
    const right = soft.filter((s) => s.to === 0 && s.t === 0).length;
    const left = soft.filter((s) => s.to === 1 && s.t === 1).length;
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
    const needH = (H + PAD * 2) * 1.34; // room for the toolbar
    const needW = (2 * W + PAD * 2) * 1.22; // room for the side arrows
    const dist = Math.max(needH / (2 * tan), needW / (2 * tan * aspect)) / ZOOMS[zoomIdx];
    // look a little below the middle so the book sits above the toolbar
    camera.position.set(pan.x, pan.y - 0.06, dist + 0.2);
    camera.lookAt(pan.x, pan.y - 0.06, 0);
    camera.updateProjectionMatrix();
    dirty = true;
  }

  /* ---------- pointer: click, drag to turn, hover peel, pan when zoomed ---------- */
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

  type Drag = { sheet: Sheet; target: number; x0: number; y0: number; moved: boolean; lastX: number; lastT: number; vx: number } | null;
  let drag: Drag = null;
  let panning: { x: number; y: number; px: number; py: number } | null = null;
  let peel: Sheet | null = null;

  const onPage = (p: THREE.Vector3) => Math.abs(p.y) <= H / 2 + PAD && Math.abs(p.x) <= W + PAD;

  function onDown(e: PointerEvent) {
    if (e.button !== 0) return;
    if (ZOOMS[zoomIdx] > 1) {
      panning = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    const p = bookPoint(e);
    if (!p || !onPage(p)) return;
    const right = p.x > 0;
    const s = right ? sheets[cur] : sheets[cur - 1];
    if (!s) return;
    if (s.t !== s.to) return; // still moving
    s.grabY = THREE.MathUtils.clamp(p.y / (H / 2), -1, 1) * (Math.abs(p.y) > H * 0.3 ? 1 : 0.3);
    s.dir = right ? 1 : -1;
    drag = { sheet: s, target: right ? cur + 1 : cur - 1, x0: e.clientX, y0: e.clientY, moved: false, lastX: p.x, lastT: performance.now(), vx: 0 };
    peel = null;
    canvas.setPointerCapture(e.pointerId);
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
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
      if (!drag.moved) return;
      const now = performance.now();
      drag.vx = (p.x - drag.lastX) / Math.max(1, now - drag.lastT);
      drag.lastX = p.x;
      drag.lastT = now;
      const s = drag.sheet;
      s.t = s.from = s.to = THREE.MathUtils.clamp((W - p.x) / (2 * W), 0.001, 0.999);
      dirty = true;
      return;
    }
    // hover: the corner of the page under the pointer lifts a little
    let want: Sheet | null = null;
    if (p && onPage(p) && Math.abs(p.x) > W * 0.78) {
      const s = p.x > 0 ? sheets[cur] : sheets[cur - 1];
      if (s && s.t === s.to) want = s;
    }
    canvas.style.cursor = p && onPage(p) && (p.x > 0 ? cur < S : cur > 0) ? "pointer" : "";
    if (want !== peel) {
      if (peel) animate(peel, peel.index < cur ? 1 : 0, 500);
      peel = want;
      if (peel) {
        peel.grabY = THREE.MathUtils.clamp(p!.y / (H / 2), -1, 1);
        animate(peel, peel.index < cur ? 0.94 : 0.06, 500);
      }
    }
  }

  function onUp(e: PointerEvent) {
    if (panning) {
      panning = null;
      return;
    }
    if (!drag) return;
    const d = drag;
    drag = null;
    canvas.releasePointerCapture?.(e.pointerId);
    const s = d.sheet;
    const forward = d.target > cur;
    if (!d.moved) {
      goTo(d.target);
      return;
    }
    // finish the turn if it went far enough or was thrown
    const done = forward ? s.t > 0.3 || d.vx < -0.002 : s.t < 0.7 || d.vx > 0.002;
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
    if (peel && !drag) {
      animate(peel, peel.index < cur ? 1 : 0, 500);
      peel = null;
    }
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  /* ---------- loop ---------- */
  let disposed = false;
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
      if (drag?.sheet === s) {
        pose(s);
        moving = true;
        continue;
      }
      if (s.t !== s.to) {
        const k = Math.min(1, (now - s.start) / s.dur);
        s.t = k >= 1 ? s.to : s.from + (s.to - s.from) * ease(k);
        moving = true;
      }
      const active = s.t !== 0 && s.t !== 1;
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
    raf = requestAnimationFrame(loop);
  }

  sheets.forEach(pose);
  layoutBlocks();
  emit();
  loop();

  return {
    next: () => goTo(cur + 1),
    prev: () => goTo(cur - 1),
    goTo: (sheet: number) => goTo(sheet),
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
