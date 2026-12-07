import * as THREE from "three";

/**
 * The live 3D advertising column (Litfasssäule) for the homepage hero.
 * Model and poster look match the column studio in public/studio/index.html.
 * The camera reproduces an angle saved in the studio, so the column sits exactly on the background photo.
 */

export type ColumnView = {
  orbit: number; // degrees around the column
  dist: number; // metres from the column axis
  camH: number; // camera height in metres
  tgtH: number; // height the camera looks at
  shift: number; // sideways offset of the look-at point (moves the column in the frame)
  lens: number; // full-frame equivalent focal length in mm
  roll: number; // camera tilt in degrees
  spin: number; // starting rotation of the column in degrees
  rows: number; // poster rows
};

type Layout = { frameW: number; frameH: number; canvasH: number };

const R = 0.62;
const BAND0 = 0.42;
const BAND1 = 2.92;

export function createColumnScene(canvas: HTMLCanvasElement, view: ColumnView, posterUrls: string[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1.5, 0.02, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8f8a, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(-18, 40, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  // invisible ground that only catches the column's shadow, so it sits on the photo's pavement
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.ShadowMaterial({ opacity: 0.22 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- the column ---------- */
  const column = new THREE.Group();
  scene.add(column);
  const stone = new THREE.MeshStandardMaterial({ color: 0x9c9a94, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x3f4a44, roughness: 0.45, metalness: 0.35 });
  const lathe = (pts: [number, number][], mat: THREE.Material, segs = 72) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs), mat);
    m.castShadow = m.receiveShadow = true;
    column.add(m);
    return m;
  };
  lathe([[0, 0], [0.72, 0], [0.72, 0.2], [0.69, 0.27], [0.66, 0.34], [0.64, 0.4], [0.63, 0.42], [0, 0.42]], stone);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, BAND1 - BAND0, 96, 1, true), bandMat);
  band.position.y = (BAND0 + BAND1) / 2;
  band.castShadow = band.receiveShadow = true;
  column.add(band);
  lathe([[0, BAND1], [0.66, BAND1], [0.7, BAND1 + 0.05], [0.76, BAND1 + 0.1], [0.78, BAND1 + 0.2], [0.72, BAND1 + 0.24], [0, BAND1 + 0.24]], metal);
  lathe([[0, BAND1 + 0.24], [0.68, BAND1 + 0.24], [0.66, BAND1 + 0.34], [0.58, BAND1 + 0.5], [0.44, BAND1 + 0.66], [0.26, BAND1 + 0.78], [0.1, BAND1 + 0.84], [0, BAND1 + 0.85]], metal);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 8), metal);
    f.position.set(Math.cos(a) * 0.7, BAND1 + 0.32, Math.sin(a) * 0.7);
    column.add(f);
  }
  lathe([[0, BAND1 + 0.84], [0.05, BAND1 + 0.86], [0.035, BAND1 + 0.98], [0.07, BAND1 + 1.04], [0.05, BAND1 + 1.12], [0, BAND1 + 1.14]], metal, 24);

  /* ---------- posters ---------- */
  const posters = new PosterSkin(R, BAND1 - BAND0, view.rows);
  bandMat.map = posters.texture;
  bandMat.bumpMap = posters.bump;
  bandMat.bumpScale = 2.5;
  Promise.all(posterUrls.map(loadImage)).then((imgs) => {
    if (disposed) return;
    posters.draw(imgs.filter(Boolean) as HTMLImageElement[]);
  });

  /* ---------- camera from the saved studio view ---------- */
  const UP = new THREE.Vector3(0, 1, 0);
  let layout: Layout = { frameW: 1, frameH: 1, canvasH: 1 };
  function placeCamera() {
    const a = THREE.MathUtils.degToRad(view.orbit);
    const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    camera.position.copy(dir).multiplyScalar(view.dist).setY(view.camH);
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    camera.up.set(0, 1, 0);
    camera.lookAt(new THREE.Vector3(0, view.tgtH, 0).addScaledVector(right, -view.shift));
    camera.rotateZ(THREE.MathUtils.degToRad(view.roll));
    // the background photo is 3:2; the lens is measured on the long side like a 36 x 24 mm sensor
    const aspect = layout.frameW / layout.frameH;
    const halfV = aspect >= 1 ? 18 / aspect : 18;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfV / view.lens));
    camera.aspect = aspect;
    // the canvas is taller than the photo frame so the column's base can reach into the next section
    camera.setViewOffset(layout.frameW, layout.frameH, 0, 0, layout.frameW, layout.canvasH);
    camera.updateProjectionMatrix();
  }

  /* ---------- turning: slow by itself, or by dragging ---------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = THREE.MathUtils.degToRad(view.spin);
  let velocity = 0; // radians per second from a throw
  const idleSpeed = reduceMotion ? 0 : 0.09;
  let dragging = false;
  let lastX = 0;
  let lastT = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function hitsColumn(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return false;
    // pointer → normalised device coordinates of the full (offset) view
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObject(column, true).length > 0;
  }
  function onDown(e: PointerEvent) {
    if (!hitsColumn(e.clientX, e.clientY)) return;
    dragging = true;
    lastX = e.clientX;
    lastT = performance.now();
    velocity = 0;
    document.body.style.cursor = "grabbing";
    e.preventDefault();
  }
  function onMove(e: PointerEvent) {
    if (dragging) {
      const now = performance.now();
      const dx = e.clientX - lastX;
      const turn = (dx / Math.max(200, canvas.clientWidth * 0.25)) * Math.PI;
      angle += turn;
      velocity = turn / Math.max(0.008, (now - lastT) / 1000);
      lastX = e.clientX;
      lastT = now;
      return;
    }
    if (e.pointerType === "mouse") document.body.style.cursor = hitsColumn(e.clientX, e.clientY) ? "grab" : "";
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    document.body.style.cursor = "";
    if (performance.now() - lastT > 80) velocity = 0;
  }
  window.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  /* ---------- loop, paused while the hero is off screen ---------- */
  let visible = true;
  let disposed = false;
  let raf = 0;
  let prev = performance.now();
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) { prev = performance.now(); loop(); }
  });
  io.observe(canvas);
  function loop() {
    cancelAnimationFrame(raf);
    if (disposed || !visible) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!dragging) {
      velocity *= Math.pow(0.04, dt); // throw slows down within about a second
      angle += (idleSpeed + velocity) * dt;
    }
    column.rotation.y = angle;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  return {
    resize(next: Layout, cssW: number, cssH: number) {
      layout = next;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(cssW, cssH, false);
      placeCamera();
      renderer.render(scene, camera);
    },
    start: loop,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.style.cursor = "";
      posters.texture.dispose();
      posters.bump.dispose();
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

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => ok(null);
    i.src = src;
  });
}

/* ================================================================
   Posters pasted on the column: layered, torn and weathered.
   ================================================================ */

type Rnd = () => number;
type PasteOpts = { wear: number; sat: number; bright: number; contrast: number; fade: number; cx: number; cy: number; layer: number };

class PosterSkin {
  canvas = document.createElement("canvas");
  bumpCanvas = document.createElement("canvas");
  texture: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  private grain: HTMLCanvasElement;

  constructor(radius: number, height: number, private rows: number) {
    // fixed size: a GPU texture can't change size later
    this.canvas.width = this.bumpCanvas.width = 4096;
    this.canvas.height = this.bumpCanvas.height = Math.round((4096 * height) / (2 * Math.PI * radius));
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.bump = new THREE.CanvasTexture(this.bumpCanvas);
    this.grain = makeGrain();
    this.draw([]);
  }

  draw(images: HTMLImageElement[]) {
    const W = this.canvas.width;
    const H = this.canvas.height;
    const g = this.canvas.getContext("2d")!;
    const b = this.bumpCanvas.getContext("2d")!;
    const rnd = mulberry(11);

    // old paper underneath: glue and scraps from years of posters
    g.fillStyle = "#d9d4c6";
    g.fillRect(0, 0, W, H);
    b.fillStyle = "rgb(110,110,110)";
    b.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
      const w = 40 + rnd() * 380, h = 30 + rnd() * 300, x = rnd() * W, y = rnd() * H;
      const tone = 185 + rnd() * 55;
      g.save();
      g.translate(x, y);
      g.rotate((rnd() - 0.5) * 0.3);
      tracePoly(g, tornOutline(w, h, rnd, 1));
      g.fillStyle = rnd() < 0.25 ? `hsl(${rnd() * 360},${15 + rnd() * 25}%,${62 + rnd() * 18}%)` : `rgb(${tone},${tone - 4},${tone - 14})`;
      g.fill();
      g.restore();
    }
    if (!images.length) {
      this.texture.needsUpdate = this.bump.needsUpdate = true;
      return;
    }

    let k = 0;
    const order = images.map((_, i) => i).sort(() => rnd() - 0.5);
    const next = () => images[order[k++ % order.length]];
    const rowH = H / this.rows;
    // 1) an older layer: faded, half ripped away
    for (let x = -200; x < W; ) {
      const h = rowH * (0.8 + rnd() * 0.35), w = h * (0.66 + rnd() * 0.12);
      const y = ((rnd() * this.rows) | 0) * rowH + (rnd() - 0.5) * rowH * 0.3;
      this.paste(g, b, next(), x, y, w, h, (rnd() - 0.5) * 0.05, rnd, { wear: 1, sat: 0.35, bright: 1.08, contrast: 0.85, fade: 0.35 + rnd() * 0.2, cx: rnd(), cy: rnd(), layer: 0 });
      x += w * (0.55 + rnd() * 0.5);
    }
    // 2) main layer: posters in rows, a bit crooked, overlapping
    for (let r = 0; r < this.rows; r++) {
      for (let x = -rnd() * 150; x < W; ) {
        const h = rowH * (0.86 + rnd() * 0.16), w = h * (0.68 + rnd() * 0.06);
        const y = r * rowH + (rowH - h) / 2 + (rnd() - 0.5) * rowH * 0.06;
        this.paste(g, b, next(), x, y, w, h, (rnd() - 0.5) * 0.035, rnd, { wear: 0.25 + rnd() * 0.55, sat: 0.75 + rnd() * 0.25, bright: 1, contrast: 0.95, fade: 0.04 + rnd() * 0.16, cx: 0.5, cy: 0.45, layer: 1 });
        x += w * (0.9 + rnd() * 0.12);
      }
    }
    // 3) a few fresh posters slapped on top
    for (let i = 0; i < 2 + this.rows; i++) {
      const h = rowH * (0.7 + rnd() * 0.5), w = h * 0.7;
      this.paste(g, b, next(), rnd() * W, rnd() * (H - h), w, h, (rnd() - 0.5) * 0.06, rnd, { wear: 0.05 + rnd() * 0.2, sat: 1, bright: 1.02, contrast: 1, fade: 0.02, cx: 0.5, cy: 0.45, layer: 2 });
    }
    // 4) scraps of white paper where something was ripped off
    for (let i = 0; i < 26; i++) {
      const w = 20 + rnd() * 140, h = 14 + rnd() * 90, x = rnd() * W, y = rnd() * H, rot = (rnd() - 0.5) * 0.6, a = 0.75 + rnd() * 0.25;
      const poly = tornOutline(w, h, rnd, 1);
      for (const ctx of [g, b]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        tracePoly(ctx, poly);
        ctx.fillStyle = ctx === g ? `rgba(244,241,232,${a})` : "rgb(185,185,185)";
        ctx.fill();
        ctx.restore();
      }
    }
    // 5) weather: rain streaks, sun-bleached top, dirt near the pavement, grain
    for (let i = 0; i < 140; i++) {
      const x = rnd() * W, y = rnd() * H * 0.7, l = 80 + rnd() * 600, w = 2 + rnd() * 9, a = 0.03 + rnd() * 0.07;
      const gr = g.createLinearGradient(0, y, 0, y + l);
      gr.addColorStop(0, "rgba(60,55,45,0)");
      gr.addColorStop(0.3, `rgba(60,55,45,${a})`);
      gr.addColorStop(1, "rgba(60,55,45,0)");
      g.fillStyle = gr;
      g.fillRect(x, y, w, l);
    }
    let gr = g.createLinearGradient(0, 0, 0, H * 0.25);
    gr.addColorStop(0, "rgba(255,252,240,.18)");
    gr.addColorStop(1, "rgba(255,252,240,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H * 0.25);
    gr = g.createLinearGradient(0, H * 0.78, 0, H);
    gr.addColorStop(0, "rgba(80,68,50,0)");
    gr.addColorStop(1, "rgba(80,68,50,.42)");
    g.fillStyle = gr;
    g.fillRect(0, H * 0.78, W, H * 0.22);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(70,60,45,${rnd() * 0.25})`;
      g.beginPath();
      g.arc(rnd() * W, H - Math.pow(rnd(), 2) * H * 0.18, 1 + rnd() * 4, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.05;
    g.fillStyle = g.createPattern(this.grain, "repeat")!;
    g.fillRect(0, 0, W, H);
    g.globalAlpha = 1;
    this.texture.needsUpdate = this.bump.needsUpdate = true;
  }

  // Paste one poster (colour + height map), wrapping around the column seam.
  private paste(g: CanvasRenderingContext2D, b: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, rot: number, rnd: Rnd, o: PasteOpts) {
    const W = this.canvas.width;
    const poly = tornOutline(w, h, rnd, o.wear);
    const wrinkles = Array.from({ length: 3 + ((rnd() * 5) | 0) }, () => [rnd() * w - w / 2, rnd() * h - h / 2, rnd() * Math.PI, 0.3 + rnd() * 0.7]);
    const crease = rnd() < 0.5 ? (rnd() - 0.5) * h * 0.3 : null;
    const peel = o.layer > 0 && rnd() < 0.2 + o.wear * 0.4
      ? { sx: rnd() < 0.5 ? 1 : -1, sy: rnd() < 0.5 ? 1 : -1, a: w * (0.12 + rnd() * 0.18), bb: h * (0.06 + rnd() * 0.12) }
      : null;
    for (const dx of [0, -W, W]) {
      if (x + dx + w < -50 || x + dx - w > W + 50) continue;
      for (const ctx of [g, b]) {
        ctx.save();
        ctx.translate(x + dx + w / 2, y + h / 2);
        ctx.rotate(rot);
        tracePoly(ctx, poly);
        if (ctx === g) {
          ctx.shadowColor = "rgba(0,0,0,.28)";
          ctx.shadowBlur = 7;
          ctx.shadowOffsetY = 2;
          ctx.fillStyle = "#f2efe6";
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.save();
          ctx.clip();
          const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
          ctx.filter = `saturate(${o.sat}) brightness(${o.bright}) contrast(${o.contrast})`;
          ctx.drawImage(img, (img.width - sw) * o.cx, (img.height - sh) * o.cy, sw, sh, -w / 2, -h / 2, w, h);
          ctx.filter = "none";
          ctx.fillStyle = `rgba(242,238,226,${o.fade})`;
          ctx.fillRect(-w / 2, -h / 2, w, h);
          for (const [wx, wy, a, l] of wrinkles) {
            ctx.save();
            ctx.translate(wx, wy);
            ctx.rotate(a);
            const gr = ctx.createLinearGradient(0, -6, 0, 6);
            gr.addColorStop(0, "rgba(255,255,255,0)");
            gr.addColorStop(0.45, "rgba(255,255,255,.22)");
            gr.addColorStop(0.55, "rgba(0,0,0,.18)");
            gr.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = gr;
            ctx.fillRect((-w * l) / 2, -6, w * l, 12);
            ctx.restore();
          }
          if (crease !== null) {
            ctx.fillStyle = "rgba(255,255,255,.25)";
            ctx.fillRect(-w / 2, crease - 1, w, 2);
            ctx.fillStyle = "rgba(0,0,0,.18)";
            ctx.fillRect(-w / 2, crease + 1, w, 2);
          }
          ctx.globalAlpha = 0.07;
          ctx.fillStyle = ctx.createPattern(this.grain, "repeat")!;
          ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.globalAlpha = 1;
          ctx.restore();
          ctx.strokeStyle = "rgba(255,255,255,.5)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          if (peel) {
            const cx = (peel.sx * w) / 2, cy = (peel.sy * h) / 2;
            ctx.beginPath();
            ctx.moveTo(cx - peel.sx * peel.a, cy);
            ctx.lineTo(cx, cy - peel.sy * peel.bb);
            ctx.lineTo(cx - peel.sx * peel.a * 0.85, cy - peel.sy * peel.bb * 0.9);
            ctx.closePath();
            ctx.shadowColor = "rgba(0,0,0,.35)";
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = -peel.sx * 4;
            ctx.shadowOffsetY = -peel.sy * 3;
            const pg = ctx.createLinearGradient(cx, cy, cx - peel.sx * peel.a, cy - peel.sy * peel.bb);
            pg.addColorStop(0, "#d8d3c6");
            pg.addColorStop(1, "#f4f1e8");
            ctx.fillStyle = pg;
            ctx.fill();
            ctx.shadowColor = "transparent";
          }
        } else {
          const v = 140 + o.layer * 14;
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,.9)";
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.save();
          ctx.clip();
          for (const [wx, wy, a, l] of wrinkles) {
            ctx.save();
            ctx.translate(wx, wy);
            ctx.rotate(a);
            ctx.fillStyle = "rgba(255,255,255,.55)";
            ctx.fillRect((-w * l) / 2, -2, w * l, 4);
            ctx.restore();
          }
          if (crease !== null) {
            ctx.fillStyle = "rgba(0,0,0,.5)";
            ctx.fillRect(-w / 2, crease - 1.5, w, 3);
          }
          ctx.restore();
        }
        ctx.restore();
      }
    }
  }
}

// A torn-paper outline: a rectangle whose edges wobble, sometimes with a ripped-off corner or a bite out of one edge.
function tornOutline(w: number, h: number, rnd: Rnd, wear: number) {
  const corners: [number, number][] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const poly: [number, number][] = [];
  const cut = rnd() < 0.35 + wear * 0.4 ? (rnd() * 4) | 0 : -1;
  const cutA = (0.12 + rnd() * 0.3) * w, cutB = (0.1 + rnd() * 0.35) * h;
  const ripEdge = rnd() < 0.25 + wear * 0.3 ? (rnd() * 4) | 0 : -1;
  for (let i = 0; i < 4; i++) {
    const [x0, y0] = corners[i], [x1, y1] = corners[(i + 1) % 4];
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(4, Math.round(len / 22));
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      let x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      const inRip = i === ripEdge && t > 0.3 && t < 0.65;
      const amp = inRip ? 10 + rnd() * 40 * (0.5 + wear) : 1.2 + wear * 3;
      const off = rnd() * amp * (inRip ? 1 : 0.5);
      x += nx * off;
      y += ny * off;
      poly.push([x, y]);
    }
  }
  if (cut >= 0) {
    const [cx, cy] = corners[cut], sx = cx < 0 ? 1 : -1, sy = cy < 0 ? 1 : -1;
    for (const p of poly) {
      const u = ((p[0] - cx) * sx) / cutA, v = ((p[1] - cy) * sy) / cutB;
      if (u + v < 1) {
        const k = 1 - (u + v) + rnd() * 0.12;
        p[0] += sx * k * cutA * 0.5;
        p[1] += sy * k * cutB * 0.5;
      }
    }
  }
  return poly;
}

function tracePoly(g: CanvasRenderingContext2D, poly: [number, number][]) {
  g.beginPath();
  poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

function makeGrain() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const d = g.createImageData(256, 256);
  const rnd = mulberry(3);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (rnd() - 0.5) * 120;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return c;
}

function mulberry(seed: number): Rnd {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
