/* =========================================================
   3D leather hide: procedural grain, irregular hide outline,
   cloth-like motion, cursor response, cow → sheep morph.
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('stage');
const S = window.SH3D || { xf: .37, y: 0, scale: .9, rx: -.5, ry: -.5, rz: -.12, morph: 0, intro: 1 };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { document.documentElement.classList.add('no-webgl'); canvas.remove(); throw e; }

const small = Math.min(innerWidth, innerHeight) < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, .1, 50);
camera.position.set(0, 0, 8);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;

/* ---- lights ---- */
scene.add(new THREE.HemisphereLight(0xffe7cc, 0x1c130e, .18));
const key = new THREE.DirectionalLight(0xffd6a8, 4.2); key.position.set(6, 3, 1.6); scene.add(key);
const rim = new THREE.DirectionalLight(0xc9a063, 2.2); rim.position.set(-5, 2, -3); scene.add(rim);
const fill = new THREE.PointLight(0xff9d5c, 6, 12, 2); fill.position.set(-2.5, -2, 3); scene.add(fill);

/* ---- procedural textures ---- */
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function heightToNormal(h, n, strength) {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const ctx = c.getContext('2d'), img = ctx.createImageData(n, n), d = img.data;
  const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
// Cow: pebbled full-grain (cellular creases)
function cowGrain(n = 512, cell = 11) {
  const r = rng(7), g = Math.ceil(n / cell), pts = [];
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) pts.push([(i + .15 + r() * .7) * cell, (j + .15 + r() * .7) * cell]);
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const ci = Math.floor(x / cell), cj = Math.floor(y / cell); let f1 = 1e9, f2 = 1e9;
    for (let oj = -1; oj <= 1; oj++) for (let oi = -1; oi <= 1; oi++) {
      const ii = (ci + oi + g) % g, jj = (cj + oj + g) % g, p = pts[jj * g + ii];
      let dx = p[0] - x, dy = p[1] - y;
      if (dx > n / 2) dx -= n; if (dx < -n / 2) dx += n; if (dy > n / 2) dy -= n; if (dy < -n / 2) dy += n;
      const dd = dx * dx + dy * dy; if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd;
    }
    const e = Math.sqrt(f2) - Math.sqrt(f1);
    h[y * n + x] = Math.min(1, e / (cell * .45)) ** .6 + (r() - .5) * .06;
  }
  return heightToNormal(h, n, 2.2);
}
// Sheep: fine nap (tileable value-noise fbm + fibre speckle)
function sheepNap(n = 512) {
  const r = rng(11), h = new Float32Array(n * n);
  const oct = [[8, .5], [24, .3], [64, .2]];
  const lat = oct.map(([f]) => { const a = new Float32Array(f * f); for (let i = 0; i < a.length; i++) a[i] = r(); return a; });
  const sm = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0;
    oct.forEach(([f, w], k) => {
      const fx = x / n * f, fy = y / n * f, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0), L = lat[k];
      const a = L[(y0 % f) * f + x0 % f], b = L[(y0 % f) * f + (x0 + 1) % f], c = L[((y0 + 1) % f) * f + x0 % f], d = L[((y0 + 1) % f) * f + (x0 + 1) % f];
      v += w * ((a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty);
    });
    h[y * n + x] = v + (r() - .5) * .22;
  }
  return heightToNormal(h, n, 1.6);
}
// Hide silhouette (alpha)
function hideShape(w = 512, hgt = 640) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, hgt);
  const r = rng(3), cx = w / 2, cy = hgt / 2, pts = [], N = 180;
  const legs = [-2.25, -.9, .9, 2.25];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2 - Math.PI / 2;
    let k = 1 + .05 * Math.sin(a * 3 + .4) + .035 * Math.sin(a * 7 + 1.3) + .018 * Math.sin(a * 17);
    legs.forEach(l => { const d = Math.atan2(Math.sin(a - l), Math.cos(a - l)); k += .16 * Math.exp(-(d * d) / .02); });
    const nk = Math.exp(-((Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) ** 2) / .05); k += .06 * nk;
    k += (r() - .5) * .012;
    pts.push([cx + Math.cos(a) * w * .40 * k, cy + Math.sin(a) * hgt * .41 * k]);
  }
  ctx.fillStyle = '#fff'; ctx.filter = 'blur(1.2px)'; ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  const t = new THREE.CanvasTexture(c); return t;
}

const cowN = cowGrain(), sheepN = sheepNap(), alpha = hideShape();
[cowN, sheepN].forEach(t => t.repeat.set(3.4, 4.2));

const C = {
  cow: new THREE.Color('#6e3519'), sheep: new THREE.Color('#b9804f'),
  backCow: new THREE.Color('#c79e78'), backSheep: new THREE.Color('#e0c09a')
};
const front = new THREE.MeshPhysicalMaterial({
  color: C.cow.clone(), roughness: .48, metalness: 0, normalMap: cowN, normalScale: new THREE.Vector2(.55, .55),
  alphaMap: alpha, alphaTest: .5, side: THREE.FrontSide, clearcoat: .35, clearcoatRoughness: .45,
  sheen: 0, sheenRoughness: .55, sheenColor: new THREE.Color('#f0cfa6'), envMapIntensity: .3
});
const back = new THREE.MeshStandardMaterial({ color: C.backCow.clone(), roughness: 1, normalMap: sheepN, normalScale: new THREE.Vector2(.5, .5), alphaMap: alpha, alphaTest: .5, side: THREE.BackSide, envMapIntensity: .3 });

const segX = small ? 70 : 130, segY = small ? 86 : 160, W = 3.3, H = 4.1;
const geo = new THREE.PlaneGeometry(W, H, segX, segY);
const pos = geo.attributes.position, base = pos.array.slice();
const group = new THREE.Group();
group.add(new THREE.Mesh(geo, front), new THREE.Mesh(geo, back));
scene.add(group);

/* ---- pointer ---- */
const ptr = { x: 0, y: 0, tx: 0, ty: 0, active: 0, ta: 0 };
addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = -(e.clientY / innerHeight * 2 - 1); ptr.ta = 1; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.ta = 0; });

/* ---- size ---- */
let halfW = 1;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  halfW = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * camera.aspect;
}
addEventListener('resize', resize); resize();

/* ---- visibility: only render when the hero or leathers section can show the hide ---- */
const watch = (canvas.dataset.watch || '#home').split(',').map(q => document.querySelector(q.trim())).filter(Boolean);
const vis = new Map();
let visible = true;
const vio = new IntersectionObserver(es => {
  es.forEach(e => vis.set(e.target, e.isIntersecting));
  const mobile = innerWidth < 900;
  visible = mobile ? !!vis.get(watch[0]) : [...vis.values()].some(Boolean);
  canvas.classList.toggle('is-off', !visible);
}, { rootMargin: '10% 0px' });
watch.forEach(w => vio.observe(w));

/* ---- animate ---- */
const clock = new THREE.Clock();
const tmp = new THREE.Color();
let t = 0, sm = { xf: S.xf, y: S.y, scale: S.scale, rx: S.rx, ry: S.ry, rz: S.rz, morph: S.morph };
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  if (!visible) return;
  t += RM ? 0 : dt;

  // ease toward scroll-driven targets
  const k = 1 - Math.pow(.0015, dt);
  for (const p in sm) sm[p] += (S[p] - sm[p]) * k;
  ptr.x += (ptr.tx - ptr.x) * k * .6; ptr.y += (ptr.ty - ptr.y) * k * .6; ptr.active += (ptr.ta - ptr.active) * k * .4;

  const m = THREE.MathUtils.smoothstep(sm.morph, 0, 1), intro = S.intro, iE = 1 - Math.pow(1 - intro, 3);
  const amp = (.26 + .08 * m) * (RM ? .6 : 1), soft = 1 + m * .5;
  const curl = (1 - iE) * 2.2;

  // local pointer position on the hide (approximate)
  const px = (ptr.x * halfW - sm.xf * halfW) / (W * .5), py = (ptr.y * halfW / camera.aspect - (-sm.y)) / (H * .5);
  const a = pos.array;
  for (let i = 0; i < a.length; i += 3) {
    const x = base[i], y = base[i + 1], u = x / (W * .5), v = y / (H * .5);
    let z = amp * Math.sin(u * 3.1 * soft + v * 1.5 + t * .7) * (.6 + .4 * Math.cos(v * 2.1 - t * .4))   // big diagonal fold
          + amp * .5 * Math.sin(v * 3.8 * soft - u * 1.3 + t * .9)                                    // secondary ripple
          + .38 * u * u - .22 * v * v                                                                  // cupped like a laid-out hide
          + 1.6 * Math.max(0, u - .55) ** 2 * (1 + .3 * Math.sin(t * .8 + v * 2))                    // right edge curls toward you
          + 1.1 * Math.max(0, -v - .6) ** 2;                                                          // bottom edge lifts
    z += curl * (1 - (v + 1) * .5) ** 2;                         // unfurl from the bottom on load
    const dx = u - px, dy = v - py, d2 = dx * dx + dy * dy;
    z += ptr.active * .35 * Math.exp(-d2 * 3.5) * (1 - m * .3);   // cursor press
    a[i + 2] = z;
  }
  pos.needsUpdate = true; geo.computeVertexNormals();

  // materials: cow → sheep
  front.color.copy(C.cow).lerp(C.sheep, m);
  back.color.copy(C.backCow).lerp(C.backSheep, m);
  front.roughness = .48 + .4 * m; front.clearcoat = .35 * (1 - m); front.sheen = m;
  const swap = sm.morph > .5; front.normalMap = swap ? sheepN : cowN;
  const ns = (swap ? .45 : .55) * Math.min(1, Math.abs(sm.morph - .5) * 4); front.normalScale.set(ns, ns);
  if (front.userData.n !== swap) { front.userData.n = swap; front.needsUpdate = true; }

  // placement
  const s = sm.scale * (.6 + .4 * iE);
  group.scale.setScalar(s);
  group.position.set(sm.xf * halfW, -sm.y + (S.mobile ? .55 : 0), 0);
  group.rotation.set(sm.rx + (1 - iE) * -1.0 + ptr.y * .12 * ptr.active, sm.ry + (1 - iE) * -.8 + ptr.x * .2 * ptr.active, sm.rz + Math.sin(t * .3) * .03);

  renderer.render(scene, camera);
}
canvas.classList.add('is-ready');
frame();
