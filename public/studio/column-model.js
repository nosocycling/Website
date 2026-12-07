import * as THREE from "three";
/**
 * A detailed advertising column (Litfasssäule / colonne Morris), built from code so it stays light for the web.
 * Shared by the homepage hero and the column studio. After editing, run `npm run studio:model`
 * to regenerate public/studio/column-model.js (do not edit that file by hand).
 *
 * Reference: classic Berlin and Paris columns: about 1.4 m wide and 3.5–4 m tall,
 * a moulded cast-iron foot on a stone plinth, a palmette frieze and a cornice that doubles as a rain gutter,
 * and a dark green dome with scales, ribs and a finial.
 *
 * Units are metres. The poster band runs from BAND0 to BAND1 at radius R.
 */
export const R = 0.62;
export const BAND0 = 0.42;
export const BAND1 = 2.92;
/* ---------- profile helpers: hard corners are doubled so the lathe gets crisp edges ---------- */
function profile() {
    const p = { pts: [], hard: [] };
    const api = {
        // a sharp corner
        p(r, y) { p.pts.push([r, y]); p.hard.push(true); return api; },
        // a smooth quarter/half round: centre (cr, cy), radius, from angle a0 to a1 (radians, 0 = outward)
        arc(cr, cy, rad, a0, a1, n = 8) {
            for (let i = 0; i <= n; i++) {
                const a = a0 + ((a1 - a0) * i) / n;
                p.pts.push([cr + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
                p.hard.push(i === 0 || i === n);
            }
            return api;
        },
        // a smooth run of points
        smooth(points) { for (const q of points) {
            p.pts.push(q);
            p.hard.push(false);
        } return api; },
        build(segs = 96) {
            const v = [];
            p.pts.forEach(([r, y], i) => {
                const q = new THREE.Vector2(Math.max(0, r), y);
                v.push(q);
                if (p.hard[i] && i > 0 && i < p.pts.length - 1)
                    v.push(q.clone()); // zero-length segment = hard normal break
            });
            return new THREE.LatheGeometry(v, segs);
        },
    };
    return api;
}
/* ---------- procedural textures ---------- */
function mulberry(seed) {
    let a = seed;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
}
// Painted cast iron: dark green with chips, rain streaks and grime that collects low down.
function paintMaps(seed) {
    const rnd = mulberry(seed);
    const [c, g] = canvas(512, 512);
    const [rc, rg] = canvas(512, 512);
    g.fillStyle = "#26372d";
    g.fillRect(0, 0, 512, 512);
    rg.fillStyle = "rgb(120,120,120)";
    rg.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2500; i++) {
        const x = rnd() * 512, y = rnd() * 512, s = 1 + rnd() * 3;
        g.fillStyle = `rgba(${rnd() < 0.5 ? "10,20,14" : "70,90,74"},${0.05 + rnd() * 0.1})`;
        g.fillRect(x, y, s, s);
    }
    for (let i = 0; i < 70; i++) {
        const x = rnd() * 512, y = rnd() * 512, l = 40 + rnd() * 220, a = 0.05 + rnd() * 0.12;
        const gr = g.createLinearGradient(0, y, 0, y + l);
        gr.addColorStop(0, `rgba(12,16,12,${a})`);
        gr.addColorStop(1, "rgba(12,16,12,0)");
        g.fillStyle = gr;
        g.fillRect(x, y, 1 + rnd() * 4, l);
        rg.fillStyle = `rgba(200,200,200,${a * 1.5})`;
        rg.fillRect(x, y, 2, l);
    }
    // paint chips showing grey primer
    for (let i = 0; i < 90; i++) {
        const x = rnd() * 512, y = rnd() * 512, s = 1 + rnd() * 5;
        g.fillStyle = `rgba(120,124,112,${0.4 + rnd() * 0.4})`;
        g.beginPath();
        g.ellipse(x, y, s, s * (0.4 + rnd()), rnd() * 3, 0, 7);
        g.fill();
        rg.fillStyle = "rgb(235,235,235)";
        rg.fillRect(x - s / 2, y - s / 2, s, s);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const rough = new THREE.CanvasTexture(rc);
    rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
    return { map, rough };
}
// Speckled granite for the plinth.
function graniteMap() {
    const rnd = mulberry(5);
    const [c, g] = canvas(512, 256);
    g.fillStyle = "#8f8d88";
    g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 9000; i++) {
        const v = rnd();
        g.fillStyle = v < 0.45 ? "rgba(40,40,40,.55)" : v < 0.8 ? "rgba(210,208,200,.5)" : "rgba(120,100,90,.5)";
        g.fillRect(rnd() * 512, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(40,34,26,.35)");
    gr.addColorStop(1, "rgba(40,34,26,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(4, 1);
    return t;
}
// Overlapping fish scales for the dome (colour + height). Canvas top = top of the dome.
function scaleMaps() {
    const W = 2048, H = 1024, cols = 64, rows = 17;
    const [c, g] = canvas(W, H);
    const [bc, b] = canvas(W, H);
    const rnd = mulberry(9);
    g.fillStyle = "#1d2c23";
    g.fillRect(0, 0, W, H);
    b.fillStyle = "#000";
    b.fillRect(0, 0, W, H);
    const cw = W / cols, rh = H / rows;
    // from the top of the dome down, so each lower row overlaps the one above like roof tiles;
    // every scale is a tongue whose round end points down toward the rim
    for (let r = -1; r <= rows; r++) {
        for (let k = -1; k <= cols; k++) {
            const x = (k + (r % 2 ? 0.5 : 0)) * cw;
            const top = r * rh - rh * 0.25, bottom = (r + 1) * rh;
            const shape = (ctx) => {
                ctx.beginPath();
                ctx.moveTo(x - cw / 2, top);
                ctx.lineTo(x - cw / 2, bottom - cw / 2);
                ctx.arc(x, bottom - cw / 2, cw / 2, Math.PI, 0, true);
                ctx.lineTo(x + cw / 2, top);
                ctx.closePath();
            };
            shape(g);
            const tone = 26 + rnd() * 12;
            const gr = g.createLinearGradient(0, top, 0, bottom);
            gr.addColorStop(0, `rgb(${tone - 10},${tone + 2},${tone - 6})`);
            gr.addColorStop(0.75, `rgb(${tone + 4},${tone + 20},${tone + 10})`);
            gr.addColorStop(1, `rgb(${tone + 26},${tone + 44},${tone + 32})`);
            g.fillStyle = gr;
            g.fill();
            g.strokeStyle = "rgba(4,10,6,.9)";
            g.lineWidth = 2.5;
            g.stroke();
            shape(b);
            const bg = b.createLinearGradient(0, top, 0, bottom);
            bg.addColorStop(0, "#202020");
            bg.addColorStop(1, "#ffffff");
            b.fillStyle = bg;
            b.fill();
            b.strokeStyle = "#000";
            b.lineWidth = 3;
            b.stroke();
        }
    }
    // pale streaks running down the dome from rain and birds
    for (let i = 0; i < 90; i++) {
        const x = rnd() * W, y0 = rnd() * H, l = 60 + rnd() * 260;
        const gr = g.createLinearGradient(0, y0, 0, y0 + l);
        gr.addColorStop(0, "rgba(150,160,150,0)");
        gr.addColorStop(0.5, `rgba(150,165,150,${0.04 + rnd() * 0.1})`);
        gr.addColorStop(1, "rgba(150,160,150,0)");
        g.fillStyle = gr;
        g.fillRect(x, y0, 2 + rnd() * 6, l);
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bump = new THREE.CanvasTexture(bc);
    return { map, bump };
}
// Palmette (anthemion) frieze: one tile, repeated around the column.
function friezeMaps() {
    const W = 256, H = 128;
    const [c, g] = canvas(W, H);
    const [bc, b] = canvas(W, H);
    g.fillStyle = "#223229";
    g.fillRect(0, 0, W, H);
    b.fillStyle = "#202020";
    b.fillRect(0, 0, W, H);
    const draw = (ctx, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 3;
        // border beads top and bottom
        for (let x = 8; x < W; x += 16) {
            ctx.beginPath();
            ctx.arc(x, 9, 4.5, 0, 7);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(x, H - 9, 4.5, 0, 7);
            ctx.fill();
        }
        // palmette: fan of petals around a central leaf
        const cx = W * 0.5, base = H - 26;
        for (let i = -4; i <= 4; i++) {
            const a = -Math.PI / 2 + i * 0.27;
            const len = 62 - Math.abs(i) * 5;
            ctx.save();
            ctx.translate(cx, base);
            ctx.rotate(a + Math.PI / 2);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-9, -len * 0.55, 0, -len);
            ctx.quadraticCurveTo(9, -len * 0.55, 0, 0);
            ctx.fill();
            ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(cx, base, 8, 0, 7);
        ctx.fill();
        // S-scrolls linking to the neighbours, plus a small lotus between palmettes
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(cx + s * 8, base + 2);
            ctx.bezierCurveTo(cx + s * 40, base + 6, cx + s * 54, base - 30, cx + s * 74, base - 20);
            ctx.bezierCurveTo(cx + s * 90, base - 12, cx + s * 84, base + 6, cx + s * 74, base + 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + s * 74, base - 6, 5, 0, 7);
            ctx.fill();
        }
        const lx = 0;
        for (const x of [lx, W]) {
            ctx.beginPath();
            ctx.moveTo(x, base + 4);
            ctx.quadraticCurveTo(x - 14, base - 30, x, base - 52);
            ctx.quadraticCurveTo(x + 14, base - 30, x, base + 4);
            ctx.fill();
        }
    };
    draw(g, "#4b6150", "#4b6150");
    // a little highlight on top edges, like worn paint on raised relief
    g.globalCompositeOperation = "source-atop";
    const hl = g.createLinearGradient(0, 0, 0, H);
    hl.addColorStop(0, "rgba(255,255,240,.08)");
    hl.addColorStop(1, "rgba(0,0,0,.12)");
    g.fillStyle = hl;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
    b.filter = "blur(1.5px)";
    draw(b, "#e6e6e6", "#e6e6e6");
    b.filter = "none";
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.anisotropy = 8;
    const bump = new THREE.CanvasTexture(bc);
    bump.wrapS = THREE.RepeatWrapping;
    return { map, bump };
}
export function buildColumn() {
    const group = new THREE.Group();
    const textures = [];
    const rotor = new THREE.Group(); // the part that turns
    group.add(rotor);
    const keep = (t) => (textures.push(t), t);
    const paint = paintMaps(21);
    keep(paint.map);
    keep(paint.rough);
    const iron = new THREE.MeshPhysicalMaterial({
        color: 0xffffff, map: paint.map, roughnessMap: paint.rough, roughness: 0.62, metalness: 0.25,
        clearcoat: 0.15, clearcoatRoughness: 0.6,
    });
    const granite = new THREE.MeshStandardMaterial({ map: keep(graniteMap()), roughness: 0.78, metalness: 0 });
    const scales = scaleMaps();
    keep(scales.map);
    keep(scales.bump);
    const domeMat = new THREE.MeshPhysicalMaterial({
        map: scales.map, bumpMap: scales.bump, bumpScale: 3, roughness: 0.5, metalness: 0.3,
        clearcoat: 0.18, clearcoatRoughness: 0.55,
    });
    const frieze = friezeMaps();
    keep(frieze.map);
    keep(frieze.bump);
    frieze.map.repeat.x = frieze.bump.repeat.x = 22;
    const friezeMat = new THREE.MeshStandardMaterial({ map: frieze.map, bumpMap: frieze.bump, bumpScale: 4, roughness: 0.55, metalness: 0.25 });
    const add = (geo, mat) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = m.receiveShadow = true;
        rotor.add(m);
        return m;
    };
    const HALF = Math.PI / 2;
    /* foot: granite plinth with a chamfered edge. It stands still; everything above it turns. */
    const plinth = new THREE.Mesh(profile().p(0, 0).p(0.79, 0).p(0.79, 0.045).p(0.775, 0.06).p(0, 0.06).build(), granite);
    plinth.castShadow = plinth.receiveShadow = true;
    group.add(plinth);
    /* cast-iron foot: base fillet, a torus, a cove, a panelled drum and an ovolo cap */
    add(profile()
        .p(0, 0.06).p(0.745, 0.06).p(0.745, 0.075)
        .arc(0.735, 0.105, 0.03, -HALF, HALF, 10) // torus
        .p(0.718, 0.135).p(0.718, 0.145)
        .arc(0.718, 0.175, 0.03, -HALF, -Math.PI, 8) // cove
        .p(0.688, 0.175).p(0.688, 0.315) // drum
        .p(0.712, 0.315).p(0.712, 0.33)
        .arc(0.672, 0.33, 0.04, 0, HALF, 8) // ovolo cap
        .p(0.66, 0.37).p(0.66, 0.39).p(0.645, 0.39)
        .arc(0.645, 0.405, 0.015, -HALF, HALF, 6) // bead under the posters
        .p(0.62, 0.42).p(0, 0.42)
        .build(), iron);
    // raised panels on the drum, with a bolt between each
    const nPanels = 12;
    const panelGeo = new THREE.BoxGeometry(0.27, 0.105, 0.014);
    const insetGeo = new THREE.BoxGeometry(0.2, 0.055, 0.01);
    const boltGeo = new THREE.SphereGeometry(0.011, 10, 6);
    for (let i = 0; i < nPanels; i++) {
        const a = (i / nPanels) * Math.PI * 2;
        const dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
        const p = add(panelGeo, iron);
        p.position.copy(dir).multiplyScalar(0.688 + 0.004).setY(0.245);
        p.rotation.y = a;
        const s = add(insetGeo, iron); // raised field inside the panel frame
        s.position.copy(dir).multiplyScalar(0.688 + 0.014).setY(0.245);
        s.rotation.y = a;
        const ab = a + Math.PI / nPanels;
        const bolt = add(boltGeo, iron);
        bolt.position.set(Math.sin(ab) * 0.69, 0.245, Math.cos(ab) * 0.69);
    }
    /* poster band */
    const bandMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const band = add(new THREE.CylinderGeometry(R, R, BAND1 - BAND0, 128, 1, true), bandMaterial);
    band.position.y = (BAND0 + BAND1) / 2;
    /* top: bead, palmette frieze, dentils, cornice with gutter */
    const T = BAND1;
    add(profile()
        .p(0, T - 0.005).p(0.62, T - 0.005)
        .arc(0.632, T + 0.012, 0.017, -HALF, HALF, 6) // bead over the posters
        .p(0.64, T + 0.03).p(0.64, T + 0.035).p(0, T + 0.035)
        .build(), iron);
    const friezeH = 0.15;
    const friezeBand = add(new THREE.CylinderGeometry(0.645, 0.645, friezeH, 128, 1, true), friezeMat);
    friezeBand.position.y = T + 0.035 + friezeH / 2;
    const F = T + 0.035 + friezeH; // top of the frieze
    add(profile()
        .p(0, F - 0.002).p(0.645, F - 0.002).p(0.66, F).p(0.66, F + 0.012) // fillet
        .p(0.668, F + 0.012).p(0.668, F + 0.05) // dentil backing
        .p(0.7, F + 0.05)
        .arc(0.7, F + 0.1, 0.05, -HALF, 0, 8) // big cove up to the fascia
        .p(0.75, F + 0.1).p(0.805, F + 0.1).p(0.805, F + 0.155) // fascia
        .p(0.822, F + 0.165).p(0.822, F + 0.19) // gutter lip
        .p(0.8, F + 0.19).p(0.794, F + 0.165) // inner wall of the gutter
        .p(0.725, F + 0.165).p(0.715, F + 0.18) // gutter floor, rising to the dome
        .p(0, F + 0.18)
        .build(128), iron);
    // dentils under the cove
    const nDent = 64;
    const dentGeo = new THREE.BoxGeometry(0.022, 0.032, 0.03);
    for (let i = 0; i < nDent; i++) {
        const a = (i / nDent) * Math.PI * 2;
        const d = add(dentGeo, iron);
        d.position.set(Math.sin(a) * 0.68, F + 0.031, Math.cos(a) * 0.68);
        d.rotation.y = a;
    }
    // a fringe of hanging scallops (lambrequin) below the fascia
    const scallop = new THREE.Shape();
    scallop.moveTo(-0.034, 0);
    scallop.lineTo(0.034, 0);
    scallop.lineTo(0.034, -0.012);
    scallop.absarc(0, -0.012, 0.034, 0, -Math.PI, true);
    scallop.lineTo(-0.034, 0);
    const hole = new THREE.Path();
    hole.absarc(0, -0.022, 0.011, 0, Math.PI * 2, false);
    scallop.holes.push(hole);
    const scallopGeo = new THREE.ExtrudeGeometry(scallop, { depth: 0.008, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 10 });
    const nSc = 72;
    for (let i = 0; i < nSc; i++) {
        const a = (i / nSc) * Math.PI * 2;
        const s = add(scallopGeo, iron);
        s.position.set(Math.sin(a) * 0.8, F + 0.1, Math.cos(a) * 0.8);
        s.rotation.y = a;
    }
    /* dome: a slightly pointed cupola with scales and ribs */
    const D = F + 0.18;
    const domePts = [];
    const n = 24;
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        // ogee-ish curve: steep at the rim, a soft shoulder, then pointed at the top
        const r = 0.715 * Math.pow(Math.cos((t * Math.PI) / 2), 0.85) * (1 - 0.06 * Math.sin(t * Math.PI));
        const y = D + 0.62 * Math.pow(t, 0.9) + 0.06 * Math.sin(t * Math.PI);
        domePts.push([Math.max(r, 0.045 * (1 - t) + 0.0001), y]);
    }
    const domeTop = domePts[n][1];
    const domeGeo = profile().smooth(domePts).p(0, domeTop).build(128);
    add(domeGeo, domeMat);
    // ribs over the scales
    const nRibs = 12;
    const ribCurvePts = domePts.slice(0, n - 1).map(([r, y]) => new THREE.Vector3(r + 0.008, y, 0));
    const ribGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribCurvePts), 48, 0.011, 6, false);
    for (let i = 0; i < nRibs; i++) {
        const rib = add(ribGeo, iron);
        rib.rotation.y = (i / nRibs) * Math.PI * 2;
    }
    // ring at the base of the dome
    const ring = add(new THREE.TorusGeometry(0.712, 0.014, 8, 128), iron);
    ring.rotation.x = HALF;
    ring.position.y = D + 0.012;
    /* finial: collar, acanthus leaves, ball and spike */
    const Y = domeTop - 0.04;
    add(profile()
        .p(0, Y).p(0.075, Y).p(0.075, Y + 0.02)
        .arc(0.06, Y + 0.035, 0.018, -HALF, HALF, 6)
        .p(0.04, Y + 0.055)
        .smooth([[0.032, Y + 0.08], [0.03, Y + 0.11], [0.036, Y + 0.13]])
        .p(0.045, Y + 0.14).p(0.045, Y + 0.15).p(0.028, Y + 0.155)
        .p(0, Y + 0.155)
        .build(32), iron);
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    leaf.bezierCurveTo(0.03, 0.02, 0.028, 0.07, 0, 0.1);
    leaf.bezierCurveTo(-0.028, 0.07, -0.03, 0.02, 0, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leaf, { depth: 0.004, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 8 });
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const pivot = new THREE.Group();
        pivot.rotation.y = a;
        pivot.position.y = Y + 0.03;
        const l = new THREE.Mesh(leafGeo, iron);
        l.castShadow = true;
        l.position.z = 0.06;
        l.rotation.x = 0.55; // lean outwards
        pivot.add(l);
        rotor.add(pivot);
    }
    const ball = add(new THREE.SphereGeometry(0.055, 32, 16), iron);
    ball.position.y = Y + 0.2;
    add(profile().p(0, Y + 0.245).p(0.02, Y + 0.245).p(0.012, Y + 0.27).smooth([[0.006, Y + 0.33]]).p(0, Y + 0.37).build(16), iron);
    return {
        group,
        rotor,
        band,
        bandMaterial,
        dispose() {
            textures.forEach((t) => t.dispose());
            group.traverse((o) => {
                if (o instanceof THREE.Mesh) {
                    o.geometry.dispose();
                    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
                }
            });
        },
    };
}
