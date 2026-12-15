/* =========================================================
   Export markets globe: dotted land, shipping arcs from Pakistan.
   Edit MARKETS to match the countries you actually ship to.
   ========================================================= */
import * as THREE from 'three';
import { LAND } from './land.js';

const ORIGIN = { name: 'Pakistan', lat: 24.86, lon: 67.01 };
const MARKETS = {
  italy: { name: 'Italy', lat: 45.5, lon: 11.3 },
  spain: { name: 'Spain', lat: 40.4, lon: -3.7 },
  portugal: { name: 'Portugal', lat: 41.15, lon: -8.6 },
  germany: { name: 'Germany', lat: 51.2, lon: 10.4 },
  uk: { name: 'United Kingdom', lat: 52.5, lon: -1.9 },
  turkey: { name: 'Türkiye', lat: 41.0, lon: 28.97 },
  uae: { name: 'United Arab Emirates', lat: 25.2, lon: 55.3 },
  china: { name: 'China', lat: 23.1, lon: 113.3 },
  vietnam: { name: 'Vietnam', lat: 10.8, lon: 106.6 },
  bangladesh: { name: 'Bangladesh', lat: 23.8, lon: 90.4 },
  usa: { name: 'United States', lat: 40.7, lon: -74.0 }
};

const wrap = document.getElementById('globe');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
catch (e) { wrap.classList.add('no-webgl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
wrap.prepend(renderer.domElement);
renderer.domElement.setAttribute('aria-hidden', 'true');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, .1, 20);
camera.position.z = 4.5;
const tilt = new THREE.Group(); tilt.rotation.x = .38; scene.add(tilt);
const spin = new THREE.Group(); tilt.add(spin);

const vec = (lat, lon, r = 1) => {
  const p = THREE.MathUtils.degToRad(90 - lat), t = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
};

/* body */
spin.add(new THREE.Mesh(new THREE.SphereGeometry(.985, 64, 48), new THREE.MeshBasicMaterial({ color: 0x2a1d16 })));
const rimMat = new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, depthWrite: false,
  uniforms: { c: { value: new THREE.Color(0xc9a063) } },
  vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 c;varying vec3 n;void main(){float i=pow(.62-dot(n,vec3(0,0,1.)),4.);gl_FragColor=vec4(c,clamp(i,0.,1.)*.45);}'
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.12, 64, 48), rimMat));

/* land dots */
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); return new THREE.CanvasTexture(c); })();
const pts = new Float32Array(LAND.length / 2 * 3);
for (let i = 0; i < LAND.length; i += 2) { const v = vec(LAND[i], LAND[i + 1], 1.002); pts.set([v.x, v.y, v.z], i / 2 * 3); }
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
spin.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe6d3bc, size: .03, map: dotTex, transparent: true, alphaTest: .4, opacity: .95 })));

/* markers */
const brass = new THREE.MeshBasicMaterial({ color: 0xe2bf86 });
const home = new THREE.Mesh(new THREE.SphereGeometry(.03, 16, 12), brass);
home.position.copy(vec(ORIGIN.lat, ORIGIN.lon, 1.01)); spin.add(home);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xe2bf86, transparent: true, side: THREE.DoubleSide });
const ring = new THREE.Mesh(new THREE.RingGeometry(.035, .045, 40), ringMat);
ring.position.copy(home.position); ring.lookAt(home.position.clone().multiplyScalar(2)); spin.add(ring);

/* arcs */
const arcs = {};
const o = vec(ORIGIN.lat, ORIGIN.lon);
Object.entries(MARKETS).forEach(([key, m], i) => {
  const d = vec(m.lat, m.lon), ang = o.angleTo(d), N = 90, P = [];
  for (let k = 0; k <= N; k++) {
    const t = k / N, v = new THREE.Vector3().copy(o).lerp(d, t).normalize();
    // slerp for accuracy
    const s = Math.sin(ang), a = Math.sin((1 - t) * ang) / s, b = Math.sin(t * ang) / s;
    v.copy(o).multiplyScalar(a).addScaledVector(d, b);
    v.multiplyScalar(1.01 + Math.sin(Math.PI * t) * (.08 + ang * .16));
    P.push(v);
  }
  const g = new THREE.BufferGeometry().setFromPoints(P); g.setDrawRange(0, 0);
  const mat = new THREE.LineBasicMaterial({ color: 0xc9a063, transparent: true, opacity: .7 });
  const line = new THREE.Line(g, mat); spin.add(line);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 10), brass); dot.position.copy(vec(m.lat, m.lon, 1.01)); spin.add(dot);
  const runner = new THREE.Mesh(new THREE.SphereGeometry(.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1d6, transparent: true }));
  spin.add(runner);
  arcs[key] = { P, g, mat, runner, dot, delay: i * .12, off: Math.random(), m };
});

/* html labels */
const mk = cls => { const el = document.createElement('span'); el.className = 'g-label ' + cls; wrap.appendChild(el); return el; };
const labHome = mk('is-home'); labHome.textContent = 'Pakistan';
const labMarket = mk('is-market');

/* rotation + interaction */
let rotY = Math.atan2(-vec(42, 35).x, vec(42, 35).z), targetY = rotY, tiltT = .38, active = null, dragging = false, idle = 0;
const faceY = (lat, lon) => { const v = vec(lat, lon); return Math.atan2(-v.x, v.z); };
targetY = rotY = faceY(38, 40);
addEventListener('market:focus', e => {
  active = e.detail; const m = MARKETS[active]; if (!m) return;
  let ty = faceY((m.lat + ORIGIN.lat) / 2, midLon(m.lon, ORIGIN.lon));
  while (ty - rotY > Math.PI) ty -= Math.PI * 2; while (ty - rotY < -Math.PI) ty += Math.PI * 2;
  targetY = ty; tiltT = THREE.MathUtils.clamp(.2 + (m.lat + ORIGIN.lat) / 2 / 120, .1, .7); idle = 0;
  labMarket.textContent = m.name;
});
function midLon(a, b) { let d = a - b; if (d > 180) d -= 360; if (d < -180) d += 360; return b + d / 2; }

let px = 0, py = 0;
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); });
el.addEventListener('pointermove', e => {
  if (!dragging) return;
  targetY += (e.clientX - px) * .006; tiltT = THREE.MathUtils.clamp(tiltT + (e.clientY - py) * .003, -.4, .9);
  px = e.clientX; py = e.clientY; idle = 0;
});
const up = () => { dragging = false; };
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

function resize() { const r = wrap.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(wrap); resize();

let visible = false;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '10%' }).observe(wrap);

const clock = new THREE.Clock(); let t = 0, shown = 0;
const tmp = new THREE.Vector3();
function place(label, obj) {
  obj.getWorldPosition(tmp);
  const facing = tmp.z > .15;
  tmp.project(camera);
  label.style.transform = `translate(${(tmp.x * .5 + .5) * wrap.clientWidth}px, ${(-tmp.y * .5 + .5) * wrap.clientHeight}px) translate(-50%, -160%)`;
  label.style.opacity = facing ? 1 : 0;
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  if (!visible) return;
  t += dt; shown += dt; idle += dt;
  if (!dragging && !RM && idle > 4 && !active) targetY += dt * .08;
  const k = 1 - Math.pow(.02, dt);
  rotY += (targetY - rotY) * k; spin.rotation.y = rotY;
  tilt.rotation.x += (tiltT - tilt.rotation.x) * k;
  const pulse = (t % 2) / 2; ring.scale.setScalar(1 + pulse * 2.4); ringMat.opacity = 1 - pulse;
  Object.entries(arcs).forEach(([key, a]) => {
    const p = RM ? 1 : THREE.MathUtils.clamp((shown - .3 - a.delay) / 1.6, 0, 1);
    a.g.setDrawRange(0, Math.floor((1 - Math.pow(1 - p, 3)) * a.P.length));
    const on = !active || active === key;
    a.mat.opacity += ((on ? (active ? 1 : .6) : .12) - a.mat.opacity) * k;
    a.runner.visible = p >= 1 && on && !RM;
    const rt = ((t * .25 + a.off) % 1); a.runner.position.copy(a.P[Math.floor(rt * (a.P.length - 1))]);
    a.runner.material.opacity = Math.sin(rt * Math.PI);
    a.dot.scale.setScalar(active === key ? 1.8 : 1);
  });
  place(labHome, home);
  if (active) place(labMarket, arcs[active].dot); else labMarket.style.opacity = 0;
  renderer.render(scene, camera);
}
frame();
