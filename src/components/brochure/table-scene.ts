import * as THREE from "three";

/**
 * The live part after the video: the camera is straight above the table, so the table is a flat photo
 * (the last video frame without the brochure) and only the NOSO brochure is 3D.
 * It starts exactly like the video's last frame (same plate, brochure box and shadow as
 * video/brochure-drop/make_end_frame.py), then the cover opens with a bend while the view zooms so the
 * opened pages end exactly where the HTML magazine (Magazine.tsx) takes over.
 */

// must match video/brochure-drop/make_end_frame.py
export const PLATE_ASPECT = 16 / 9; // the plate is 1 unit high and PLATE_ASPECT units wide
const BH = 0.62; // brochure height, share of the plate height
const PAGE_ASPECT = 2 / 3;
const SHADOW = { dx: 0.01, dy: 0.006, blur: 0.014, alpha: 0.42, contactBlur: 0.0025, contactAlpha: 0.5 };
const SHADOW_RGB = "25,18,10";

export const PAGE_H = BH;
export const PAGE_W = BH * PAGE_ASPECT;
const BODY_T = 0.008;
const LIFT = 0.001;

// scroll progress (0..1 over the pinned section)
export const TL = {
  // the drop video starts once the table has risen to the middle of the screen (BrochureTable: settled)
  undropAt: -0.45, // … and rewinds when scrolled back up this far (share of the screen height above the pin)
  crane0: 0.178, // the camera move (second video) is scrubbed between these
  crane1: 0.507,
  handoff: 0.516, // live 3D takes over
  open0: 0.562,
  open1: 0.763,
  html0: 0.79,
  html1: 0.836,
  focus: 0.881, // by here the open catalogue has lifted and the table behind it is blurred
};

export type SpreadLayout = { single: boolean; pageW: number; pageH: number };

/** How big a magazine page is on screen once the brochure is open. The 3D zoom ends exactly there. */
export function spreadLayout(vw: number, vh: number): SpreadLayout {
  // always the whole spread, centred on the spine, exactly like the flipbook that takes over (MagazineFlipbook);
  // (a single-page view would need a flipbook that also stays single-page while turning: a separate task)
  const single = false;
  let pageH = Math.min(vh * 0.82, (vw * 0.9) / (2 * PAGE_ASPECT));
  // never zoom out further than the plate reaches
  pageH = Math.max(pageH, (BH * vh) / visibleAtStart(vw, vh));
  return { single, pageW: pageH * PAGE_ASPECT, pageH };
}

// plate height (units) visible when the plate covers the screen like the video does (object-fit: cover)
function visibleAtStart(vw: number, vh: number) {
  return vw / vh > PLATE_ASPECT ? PLATE_ASPECT * (vh / vw) : 1;
}

export type TableSceneOptions = {
  plate: string; // the video's last frame, straight from above; the 3D brochure sits exactly on the one in it
  emptyPlate?: string; // the same table without the brochure, shown once the flipbook has taken the catalogue off it
  cover: string;
  bakedShadow?: boolean; // draw the brochure's resting shadow; off when the plate already has it (default true)
  drawInsidePages: (left: CanvasRenderingContext2D, right: CanvasRenderingContext2D, w: number, h: number) => Promise<void>;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createTableScene(canvas: HTMLCanvasElement, opts: TableSceneOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // the plate and the pages must show their exact colours
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6b4a2c);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.set(0, 3, 0);
  camera.up.set(0, 0, -1); // top of the screen = far side of the table
  camera.lookAt(0, 0, 0);

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const texture = (src: HTMLCanvasElement | string) => {
    const t = track(typeof src === "string" ? new THREE.TextureLoader().load(src, () => update()) : new THREE.CanvasTexture(src));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };

  // Lights add up to exactly 1 on a page lying flat, so flat paper shows its texture colours unchanged;
  // the cover only gets darker where it bends away from the light, and casts a shadow while it lifts.
  const K = 0.35;
  const tilt = THREE.MathUtils.degToRad(35);
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * (1 - K)));
  const sun = new THREE.DirectionalLight(0xffffff, (Math.PI * K) / Math.cos(tilt));
  // window on the left: the light comes from the left (−x) and a little from the far side
  sun.position.set(-Math.sin(tilt) * 3, Math.cos(tilt) * 3, -0.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.5, far: 6 });
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 6;
  scene.add(sun);

  /* ---------- table: the photo, plus the brochure's baked shadow and a catcher for the moving cover ---------- */
  const plateGeo = track(new THREE.PlaneGeometry(PLATE_ASPECT, 1));
  const plateTex = texture(opts.plate);
  const emptyTex = opts.emptyPlate ? texture(opts.emptyPlate) : plateTex;
  const plateMat = track(new THREE.MeshBasicMaterial({ map: plateTex }));
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.rotation.x = -Math.PI / 2;
  scene.add(plate);

  const shadowTex = texture(bakedShadow());
  const baked = new THREE.Mesh(plateGeo, track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })));
  baked.rotation.x = -Math.PI / 2;
  baked.position.y = 0.0002;
  if (opts.bakedShadow !== false) scene.add(baked);

  const catcherMat = track(new THREE.ShadowMaterial({ color: new THREE.Color(`rgb(${SHADOW_RGB})`), opacity: 0 }));
  const catcher = new THREE.Mesh(plateGeo, catcherMat);
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = 0.0004;
  catcher.receiveShadow = true;
  scene.add(catcher);

  /* ---------- the brochure ---------- */
  const insideL = document.createElement("canvas");
  const insideR = document.createElement("canvas");
  insideL.width = insideR.width = 1024;
  insideL.height = insideR.height = 1536;
  const insideLTex = texture(insideL);
  const insideRTex = texture(insideR);
  opts.drawInsidePages(insideL.getContext("2d")!, insideR.getContext("2d")!, 1024, 1536).then(() => {
    insideLTex.needsUpdate = insideRTex.needsUpdate = true;
    update();
  });
  const paper = (map?: THREE.Texture) => track(new THREE.MeshLambertMaterial({ map: map ?? null, color: map ? 0xffffff : 0xf1ede4 }));

  const body = new THREE.Mesh(track(new THREE.BoxGeometry(PAGE_W - 0.002, BODY_T, PAGE_H - 0.002)), [paper(), paper(), paper(insideRTex), paper(), paper(), paper()]);
  body.position.y = BODY_T / 2;
  body.receiveShadow = true;
  scene.add(body);

  const leaf = track(new Leaf());
  const leafFront = new THREE.Mesh(leaf.front, paper(texture(opts.cover)));
  const leafBack = new THREE.Mesh(leaf.back, paper(insideLTex));
  for (const m of [leafFront, leafBack]) { m.castShadow = true; scene.add(m); }

  /* ---------- camera framing ---------- */
  let vw = 1, vh = 1, progress = 0;
  function frame(height: number, cx: number) {
    const w = height * (vw / vh);
    Object.assign(camera, { left: cx - w / 2, right: cx + w / 2, top: height / 2, bottom: -height / 2 });
    camera.updateProjectionMatrix();
  }

  function update() {
    const open = easeInOut(seg(progress, TL.open0, TL.open1));
    // the free edge trails behind while the cover turns, like real paper
    leaf.shape(open * Math.PI, -1.2 * Math.sin(open * Math.PI));
    // once the flipbook lies exactly over the open brochure and is fully shown, that one is lifted off the
    // table: no second, open catalogue stays behind it (not even when the flipbook is closed)
    const lifted = progress >= TL.html1;
    for (const m of [body, leafFront, leafBack, baked]) m.visible = !lifted;
    plateMat.map = lifted ? emptyTex : plateTex;
    catcherMat.opacity = lifted ? 0 : SHADOW.alpha * clamp01(open * 8) * (1 - clamp01((open - 0.9) * 10));

    // zoom from the video's framing to the size of the HTML magazine
    const L = spreadLayout(vw, vh);
    const startH = visibleAtStart(vw, vh);
    const endH = (BH * vh) / L.pageH;
    const endX = L.single ? 0 : -PAGE_W / 2;
    const z = easeInOut(seg(progress, TL.open0 - 0.02, TL.open1));
    frame(THREE.MathUtils.lerp(startH, endH, z), THREE.MathUtils.lerp(0, endX, z));
    renderer.render(scene, camera);
  }

  return {
    setProgress(p: number) {
      progress = p;
      update();
    },
    resize(w: number, h: number) {
      vw = w;
      vh = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      update();
    },
    dispose() {
      for (const d of disposables) d.dispose();
      renderer.dispose();
    },
  };
}

/** The brochure's soft shadow on the table, drawn like make_end_frame.py draws it. */
function bakedShadow() {
  const H = 1080, W = Math.round(H * PLATE_ASPECT);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const bh = Math.round(H * BH), bw = Math.round(bh * PAGE_ASPECT);
  const x0 = Math.floor((W - bw) / 2), y0 = Math.floor((H - bh) / 2);
  for (const [dx, dy, blur, alpha] of [
    [SHADOW.dx, SHADOW.dy, SHADOW.blur, SHADOW.alpha],
    [0.0015, 0.0015, SHADOW.contactBlur, SHADOW.contactAlpha],
  ]) {
    g.filter = `blur(${blur * H}px)`;
    g.fillStyle = `rgba(${SHADOW_RGB},${alpha})`;
    g.fillRect(x0 + dx * H, y0 + dy * H, bw, bh);
  }
  return c;
}

/* ================================================================
   The cover: a strip of quads hinged at the spine that bends while it turns.
   ================================================================ */
class Leaf {
  static SEG = 48;
  front = new THREE.BufferGeometry();
  back = new THREE.BufferGeometry();
  private pos: Float32Array;

  constructor() {
    const N = Leaf.SEG;
    this.pos = new Float32Array((N + 1) * 2 * 3);
    const uvF = new Float32Array((N + 1) * 2 * 2);
    const uvB = new Float32Array((N + 1) * 2 * 2);
    const iF: number[] = [];
    const iB: number[] = [];
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j < 2; j++) {
        const k = i * 2 + j;
        uvF[k * 2] = i / N;
        uvB[k * 2] = 1 - i / N; // inside of the cover: the spine is on its right
        uvF[k * 2 + 1] = uvB[k * 2 + 1] = j ? 0 : 1; // j = 0 is the top edge (−z)
      }
      if (i < N) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        iF.push(a, b, c, c, b, d);
        iB.push(a, c, b, c, d, b);
      }
    }
    const attr = new THREE.BufferAttribute(this.pos, 3);
    for (const [g, uv, idx] of [[this.front, uvF, iF], [this.back, uvB, iB]] as const) {
      g.setAttribute("position", attr);
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx as number[]);
    }
    this.shape(0, 0);
  }

  /** theta: turn angle at the spine (0 closed, π open); kappa: total bend from spine to edge */
  shape(theta: number, kappa: number) {
    const N = Leaf.SEG;
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * PAGE_W;
      let x: number, y: number;
      if (Math.abs(kappa) < 1e-4) {
        x = u * Math.cos(theta);
        y = u * Math.sin(theta);
      } else {
        const a = theta + (kappa * u) / PAGE_W;
        x = (PAGE_W / kappa) * (Math.sin(a) - Math.sin(theta));
        y = (PAGE_W / kappa) * (Math.cos(theta) - Math.cos(a));
      }
      for (let j = 0; j < 2; j++) {
        const k = (i * 2 + j) * 3;
        this.pos[k] = -PAGE_W / 2 + x;
        this.pos[k + 1] = BODY_T + LIFT + y;
        this.pos[k + 2] = j ? PAGE_H / 2 : -PAGE_H / 2;
      }
    }
    this.front.attributes.position.needsUpdate = true;
    this.front.computeVertexNormals();
    this.back.computeVertexNormals();
    this.front.computeBoundingSphere();
    this.back.computeBoundingSphere();
  }

  dispose() {
    this.front.dispose();
    this.back.dispose();
  }
}
