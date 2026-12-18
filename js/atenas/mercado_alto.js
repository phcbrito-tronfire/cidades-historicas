// Barracas da ágora no gráfico alto: esteios de madeira, toldo de linho cru cedendo no meio, balcão de tábuas e a mercadoria
// de cada canto com forma própria — figos frescos e secos no cordão, azeitonas em bacias, atum, sardinha e polvo pendurado,
// pão de cevada, vinho em ânforas pontudas e a cratera de misturar, vasos de figuras vermelhas, queijos no cesto e coroas de
// flores. As frutas, cestos e panos vêm do mercado de Mênfis e a lona, do de Roma. Mesmo lugar e tamanho das barracas comuns
// (agora.js); o canto do balcão onde ficam as coisas que se pegam continua livre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../comum/util.js';
import { mat4 } from '../comum/batcher.js';
import { marketMaterials, SHAPES as S } from '../egito/mercado_alto.js';
import { canvasCloth } from '../roma/mercado_alto.js';

const V = (x, y) => new THREE.Vector2(x, y), v3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, G = {}, once = (k, f) => (G[k] ||= f());
const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o }); m.userData.noBack = true; return m; };

export function dressMarket(M, A) {
  const P = { wood: M.wood.clone(), terracotta: M.terracotta.clone() };
  marketMaterials(P); const T = (M.goods = P.goods);
  T.plank = P.wood; T.plank.color.setRGB(1.7, 1.4, 1.0); T.plank.userData = { uv: { s: 1.6 } }; T.clay = P.terracotta; T.clay.color.setRGB(1.12, 0.98, 0.86);
  T.greenFig = T.fig.clone(); T.greenFig.color.setRGB(2.2, 2.9, 1.5); T.olive = std({ map: T.fig.map, color: 0x8a7a8a, roughness: 0.35 }); T.oliveG = std({ map: T.grain.map, color: 0x8d9c4a, roughness: 0.4 });
  for (const k of ['greenFig', 'olive', 'oliveG']) T[k].userData = { noBack: true, noShadow: true };
  T.cheese = std({ map: T.grain.map, color: new THREE.Color(1.75, 1.95, 2.5), roughness: 0.75 }); T.octo = std({ map: T.fig.map, color: new THREE.Color(2.4, 1.75, 1.6), roughness: 0.3 });
  T.slip = std({ color: 0x14100e, roughness: 0.22 }); T.bronze = std({ color: 0x9a7038, roughness: 0.38, metalness: 0.85 }); T.vase = std({ map: A.pots, roughness: 0.26 });
  T.petals = [0xc8465a, 0xe8d8c4, 0xd8a32c, 0x8a5a9c, 0xe08a94].map((c) => { const m = std({ color: c, roughness: 0.8, side: THREE.DoubleSide }); m.userData.noShadow = true; return m; });
  T.roof = [['#d9cfb6', '#cdbf9f'], ['#dbcdae', '#a3664a'], ['#d6cba8', '#7c8a94'], ['#cdb98c', '#c0a874']].map(([a, b], i) => { const m = canvasCloth(a, b, 80 + i); m.userData.noBack = true; return m; });
}

// ---- formas de Atenas
const lathe = (k, pts, n = 28, m = 30) => once(k, () => S.smooth(pts.map(([a, b]) => V(a, b)), n, m));
const tube = (pts, r, n = 16, m = 8, r1 = r) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => v3(...p))), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, q = v3(0, 0, 0); for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), R = r + (r1 - r) * (i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(R).add(o); p.setXYZ(k, q.x, q.y, q.z); } } g.computeVertexNormals(); return g; };
const join = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));
// ânfora de transporte grega (Quios, Tasos): gargalo alto, ombro caído, bico em baixo e alças compridas
const transport = () => once('transporte', () => join([S.smooth([[0.001, 0], [0.03, 0.01], [0.035, 0.07], [0.09, 0.2], [0.155, 0.36], [0.175, 0.48], [0.14, 0.58], [0.07, 0.63], [0.052, 0.7], [0.052, 0.84], [0.068, 0.87], [0.066, 0.895], [0.045, 0.9], [0.04, 0.8], [0.001, 0.62]].map(([a, b]) => V(a, b)), 22, 34), ...[-1, 1].map((s) => tube([[s * 0.052, 0.83, 0], [s * 0.1, 0.84, 0], [s * 0.125, 0.78, 0], [s * 0.13, 0.66, 0], [s * 0.12, 0.575, 0]], 0.0125, 12, 7))]));
// vasos pintados: o desenho (vasos.js) dá a volta no bojo; os pés, as alças e o gargalo ficam na faixa preta do alto da imagem
const black = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.02, 0.985); return g; };
const bodyUV = (g, y0, y1, row) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i), 0.02 + (row + THREE.MathUtils.clamp((p.getY(i) - y0) / (y1 - y0), 0, 1)) * 0.46); return g; }; // (duas fileiras de desenho, cada uma com 46% da altura)
const vase = (kind) => once('vaso' + kind, () => {
  const L = (pts, y0, y1, row) => bodyUV(S.smooth(pts.map(([a, b]) => V(a, b)), 40, 44), y0, y1, row), h = (pts, r) => black(tube(pts, r, 14, 7));
  if (kind === 0) return join([L([[0.001, 0], [0.075, 0.002], [0.078, 0.02], [0.05, 0.035], [0.1, 0.1], [0.165, 0.22], [0.175, 0.3], [0.14, 0.385], [0.075, 0.425], [0.062, 0.45], [0.06, 0.52], [0.088, 0.545], [0.088, 0.56], [0.066, 0.56], [0.05, 0.5], [0.001, 0.42]], 0.05, 0.47, 0), ...[-1, 1].map((s) => h([[s * 0.058, 0.515, 0], [s * 0.115, 0.52, 0], [s * 0.145, 0.46, 0], [s * 0.135, 0.385, 0]], 0.011))]); // ânfora de gargalo
  if (kind === 1) return join([L([[0.001, 0], [0.09, 0.002], [0.092, 0.03], [0.045, 0.05], [0.05, 0.075], [0.15, 0.14], [0.205, 0.26], [0.2, 0.34], [0.235, 0.395], [0.23, 0.41], [0.19, 0.345], [0.19, 0.25], [0.001, 0.1]], 0.1, 0.41, 1), ...[-1, 1].map((s) => h([[s * 0.16, 0.15, -0.06], [s * 0.235, 0.16, -0.05], [s * 0.255, 0.21, 0], [s * 0.235, 0.16, 0.05], [s * 0.16, 0.15, 0.06]], 0.012))]); // cratera
  if (kind === 2) return join([L([[0.001, 0], [0.05, 0.002], [0.052, 0.012], [0.02, 0.022], [0.018, 0.05], [0.07, 0.07], [0.135, 0.098], [0.152, 0.13], [0.148, 0.13], [0.125, 0.1], [0.001, 0.072]], 0.02, 0.13, 1), ...[-1, 1].map((s) => h([[s * 0.135, 0.1, -0.035], [s * 0.195, 0.125, -0.032], [s * 0.21, 0.135, 0], [s * 0.195, 0.125, 0.032], [s * 0.135, 0.1, 0.035]], 0.0075))]); // cílix
  return join([L([[0.001, 0], [0.045, 0.002], [0.046, 0.015], [0.03, 0.025], [0.052, 0.05], [0.058, 0.17], [0.05, 0.215], [0.018, 0.235], [0.015, 0.27], [0.03, 0.3], [0.034, 0.325], [0.02, 0.325], [0.001, 0.27]], 0.03, 0.22, 0), h([[0.014, 0.29, 0], [0.045, 0.285, 0], [0.058, 0.25, 0], [0.047, 0.212, 0]], 0.0055)]); // lécito
});
// polvo pendurado: o saco em cima e oito braços caindo
const octopus = () => once('polvo', () => { const L = [S.smooth([V(0.001, 0.2), V(0.05, 0.19), V(0.07, 0.12), V(0.055, 0.04), V(0.045, 0), V(0.05, -0.03), V(0.001, -0.05)].reverse(), 16, 20)]; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = 0.5 + 0.1 * Math.sin(i * 2.3); L.push(tube([[c * 0.03, 0, s * 0.03], [c * 0.07, -0.06, s * 0.07], [c * 0.06, -q * 0.5, s * 0.06], [c * 0.075 + 0.02 * s, -q * 0.85, s * 0.075], [c * 0.04 + 0.05 * s, -q, s * 0.04 - 0.05 * c]], 0.02, 18, 7, 0.004)); } return join(L); });
// flor de cinco pétalas e ramo de folhas
const flower = () => once('flor', () => { const L = []; for (let i = 0; i < 6; i++) { const g = new THREE.CircleGeometry(0.5, 7, 0, PI * 2); g.scale(0.62, 1, 1); g.translate(0, 0.52, 0); g.rotateX(-PI / 2 + 0.5); g.rotateY((i / 6) * PI * 2); L.push(g); } for (let i = 0; i < 5; i++) { const g = new THREE.CircleGeometry(0.34, 6); g.scale(0.62, 1, 1); g.translate(0, 0.32, 0.06); g.rotateX(-PI / 2 + 1.0); g.rotateY((i / 5) * PI * 2 + 0.3); L.push(g); } return join(L); });
const leaf = () => once('folha', () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.32, 0.45, 0, 1); s.quadraticCurveTo(-0.32, 0.45, 0, 0); const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.5 * Math.abs(p.getX(i)) - 0.12 * p.getY(i) ** 2); g.computeVertexNormals(); return g; });

export function stallAthens(B, M, x, y, z, ry0, type, seed) {
  const T = M.goods, R = mulberry32(seed * 77 + 5), rr = (a, b) => a + R() * (b - a), F = mat4(x, y, z, 0, ry0, 0), top = 0.85;
  const put = (g, m, px, py, pz, s = 1, o = {}) => B.geo(g, m, px, py, pz, { uv: false, ry: R() * 6.28, frame: F, ...(Array.isArray(s) ? { sx: s[0], sy: s[1], sz: s[2] } : { s }), ...o });
  const box = (m, w, h, d, px, py, pz, o = {}) => B.box(m, w, h, d, px, py, pz, { frame: F, noGround: true, ...o });
  // ---- armação: esteios, travessas e o toldo que cede
  for (const [dz, h] of [[-1.2, 2.2], [1.2, 2.46]]) { for (const dx of [-1.6, 1.6]) { put(S.poleG(h), T.pole, dx, h / 2 - 0.03, dz); put(S.poleG(0.62), T.pole, dx * 0.9, h - 0.26, dz, [0.55, 1, 0.55], { rz: Math.sign(dx) * 0.75, ry: 0 }); } put(S.poleG(3.6), T.pole, 0, h - 0.08, dz, [0.7, 1, 0.7], { rz: PI / 2, ry: 0 }); }
  for (const dx of [-1.6, 0, 1.6]) put(S.poleG(2.7), T.pole, dx, 2.255, 0, [0.55, 1, 0.55], { rx: PI / 2 - 0.108, ry: 0 });
  { const W = 3.9, D = 3.1, nx = 28, nz = 12, P = [], U = [], I = [], yAt = (u, v) => 2.415 + (v - 0.5) * D * 0.108 - 0.11 * Math.abs(Math.sin(u * 2 * PI)) * (0.35 + 0.65 * Math.sin(v * PI)) - 0.03 * Math.sin(u * 15 + seed) * Math.abs(v - 0.5) * 2;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz; P.push((u - 0.5) * W, yAt(u, v), (v - 0.5) * D); U.push(u, v); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    for (const v of [0, 1]) { const o = P.length / 3; for (let i = 0; i <= nx * 2; i++) { const u = i / (nx * 2), h = (v ? 0.1 : 0.2) + 0.03 * Math.sin(u * 21 + seed) + 0.02 * Math.sin(u * 47), py = yAt(u, v); for (let k = 0; k < 2; k++) { P.push((u - 0.5) * W, py - k * h, (v - 0.5) * (D + k * 0.05 * (1 + Math.sin(u * 26 + seed)))); U.push(u, v ? 1 - k * 0.06 : k * 0.06); } } for (let i = 0; i < nx * 2; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } // a beirada solta
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); B.geo(g, T.roof[seed % 4], 0, 0, 0, { frame: F, uv: false }); }
  // ---- balcão de tábuas (a frente, para os fregueses, em z negativo)
  for (let k = 0; k < 4; k++) box(T.plank, 3.04 + rr(-0.05, 0.05), 0.045, 0.25, rr(-0.02, 0.02), top - 0.045, -1.0 + k * 0.262);
  for (let k = 0; k < 11; k++) box(T.plank, 0.268, 0.8 - rr(0, 0.02), 0.03, -1.36 + k * 0.272, 0.01, -1.08 + rr(-0.006, 0.006)); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) box(T.plank, 0.03, 0.8, 0.32, s * 1.48, 0.01, -0.93 + k * 0.325);
  for (const q of [0.1, 0.62]) box(T.plank, 2.94, 0.09, 0.04, 0, q, -1.11);
  const basket = (px, py, pz, r, h, n, fill, item) => { put(S.basketG(), T.weave, px, py, pz, [r, h, r]); if (fill) put(S.heapG(), fill, px, py + h * 0.62, pz, [r * 0.93, h * 0.7, r * 0.93]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4, d = r * 0.8 * Math.sqrt(t); item(px + Math.cos(a) * d, py + h * (0.86 + 0.5 * (1 - t)), pz + Math.sin(a) * d); } };
  const turn = () => ({ rx: rr(-1, 1), rz: rr(-1, 1) }), fig = (m) => (a, b, c) => put(S.figG(), m, a, b, c, rr(0.03, 0.038), turn()), berry = (m) => (a, b, c) => put(S.dateG(), m, a, b, c, [0.0125, 0.0085, 0.0125], turn());
  const dish = (px, pz, r) => put(lathe('bacia', [[0.001, 0], [0.5, 0], [0.55, 0.06], [0.9, 0.3], [1, 0.42], [1.04, 0.44], [1, 0.47], [0.86, 0.34], [0.5, 0.12], [0.001, 0.1]]), T.clay, px, top, pz, r), amph = (px, py, pz, o = {}) => put(transport(), T.clay, px, py, pz, 1, o), jar = (k, px, py, pz, s) => put(S.jarG(k), T.clay, px, py, pz, s);
  const lean = (px, pz) => { for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2 + seed; amph(px + Math.cos(a) * 0.17, -0.05, pz + Math.sin(a) * 0.17, { rz: Math.cos(a) * 0.2, rx: -Math.sin(a) * 0.2, ry: rr(-0.4, 0.4) }); } };
  const cord = (x0, x1, py, pz) => put(once('corda' + (x1 - x0).toFixed(1), () => tube([[-(x1 - x0) / 2, 0, 0], [0, -0.1, 0], [(x1 - x0) / 2, 0, 0]], 0.006, 12, 5)), T.weave, (x0 + x1) / 2, py, pz, 1, { ry: 0 });
  // livre para as coisas que se pegam: x = -0.6 e x = 0.4, no meio do balcão
  switch (type) {
    case 'figos':
      basket(-1.18, top, -0.62, 0.27, 0.17, 44, T.fig, fig(T.fig)); basket(-0.1, top, -0.82, 0.2, 0.14, 26, T.greenFig, fig(T.greenFig)); basket(1.08, top, -0.62, 0.3, 0.18, 52, T.fig, fig(T.greenFig)); basket(1.0, 0, 0.75, 0.32, 0.32, 40, T.fig, fig(T.fig));
      cord(-1.5, 1.5, 2.1, -1.14); for (let q = 0; q < 7; q++) for (let i = 0; i < 11; i++) put(S.figG(), T.fig, -1.2 + q * 0.4 + rr(-0.008, 0.008), 1.98 - i * 0.045 - 0.05 * (1 - Math.abs(q - 3) / 3), -1.14, [0.026, 0.017, 0.026], { rx: rr(-0.3, 0.3), rz: rr(-0.3, 0.3) }); break;
    case 'azeitonas':
      for (const [a, b, r, m] of [[-1.2, -0.75, 0.24, T.olive], [-1.1, -0.32, 0.2, T.oliveG], [-0.08, -0.78, 0.23, T.oliveG], [0.95, -0.72, 0.25, T.olive], [1.25, -0.3, 0.18, T.olive]]) { dish(a, b, r); put(S.heapG(), m, a, top + r * 0.3, b, [r * 0.9, r * 0.34, r * 0.9]); for (let i = 0; i < 70; i++) { const t = (i + 0.5) / 70, w = i * 2.4, d = r * 0.86 * Math.sqrt(t); berry(m)(a + Math.cos(w) * d, top + r * (0.36 + 0.3 * (1 - t)), b + Math.sin(w) * d); } }
      jar(1, -1.1, 0, 0.8, 1.1); jar(0, -0.5, 0, 0.9, 0.95); basket(0.95, 0, 0.7, 0.32, 0.34, 90, T.olive, berry(T.olive)); break;
    case 'peixe':
      box(M.marble, 2.9, 0.035, 0.94, 0, top, -0.61); for (let i = 0; i < 4; i++) put(S.fishG(), T.fish, -1.32 + i * 0.17, top + 0.085, -0.62 + rr(-0.04, 0.04), rr(0.66, 0.8), { rx: PI / 2 + rr(-0.06, 0.06), ry: 0, rz: PI / 2 + rr(-0.12, 0.12) });
      for (let i = 0; i < 26; i++) put(S.fishG(), T.fish, 0.78 + (i % 9) * 0.075 + rr(-0.01, 0.01), top + 0.055 + Math.floor(i / 9) * 0.02, -0.86 + Math.floor(i / 9) * 0.24, rr(0.2, 0.25), { rx: PI / 2, ry: 0, rz: PI / 2 + rr(-0.25, 0.25) }); for (let i = 0; i < 7; i++) put(S.fishG(), T.fish, -0.12 + (i % 2) * 0.04, top + 0.06 + (i % 2) * 0.02, -0.98 + i * 0.105, 0.3, { rx: PI / 2, ry: 0, rz: rr(-0.15, 0.15) });
      cord(-1.5, 1.5, 2.1, -1.14); for (const [i, q] of [-1.05, -0.45, 0.5].entries()) put(octopus(), T.octo, q, 1.86 - i * 0.02, -1.14, 0.95 + i * 0.05); for (let i = 0; i < 3; i++) put(S.fishG(), T.fish, 0.95 + i * 0.2, 1.8, -1.14, 0.42, { rz: -PI / 2, ry: 0 }); basket(-1.0, 0, 0.75, 0.32, 0.28, 12, T.grain, (a, b, c) => put(S.fishG(), T.fish, a, b, c, 0.28, { rx: PI / 2, ry: 0, rz: R() * 6 })); break;
    case 'pao':
      for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const a = [-1.3, -0.98, -0.1, 0.92, 1.25][i], b = -0.86 + j * 0.42; if (Math.abs(b + 0.6) < 0.25 && i === 2) continue; const s = rr(0.135, 0.155); put(S.loaf(i % 2), T.bread, a, top + s * 0.25, b, s); if (R() < 0.7) put(S.loaf((i + 1) % 2), T.bread, a + rr(-0.03, 0.03), top + s * 0.95, b + rr(-0.03, 0.03), s * 0.92, { rx: rr(-0.1, 0.1) }); }
      basket(-1.0, 0, 0.75, 0.34, 0.34, 16, T.bread, (a, b, c) => put(S.loaf(2), T.bread, a, b, c, 0.1)); basket(-0.12, top, -0.8, 0.2, 0.14, 12, T.bread, (a, b, c) => put(S.loaf(0), T.bread, a, b, c, 0.06)); basket(0.9, 0, 0.8, 0.36, 0.42, 0, T.grain, null); jar(1, 0.1, 0, 0.9, 1.0); break;
    case 'vinho':
      for (const [a, b] of [[-1.05, 0.7], [0, 0.85], [1.05, 0.7]]) lean(a, b); for (let i = 0; i < 3; i++) amph(-1.32 + i * 0.36, top + 0.175, -0.1, { rx: -PI / 2, ry: 0 });
      put(vase(1), T.vase, -0.1, top, -0.75, 1.15); for (let i = 0; i < 4; i++) put(vase(2), T.vase, 0.85 + (i % 2) * 0.34, top, -0.86 + Math.floor(i / 2) * 0.34, 1); jar(2, 1.32, top, -0.3, 0.5); break;
    case 'ceramica':
      put(vase(0), T.vase, -1.28, top, -0.75, 1.1); put(vase(1), T.vase, -0.95, top, -0.35, 1.0); put(vase(0), T.vase, -0.1, top, -0.8, 0.95); put(vase(1), T.vase, 0.92, top, -0.78, 1.05); put(vase(0), T.vase, 1.3, top, -0.42, 1.2);
      for (let i = 0; i < 5; i++) put(vase(3), T.vase, 0.72 + i * 0.1, top, -0.3 + (i % 2) * 0.09, rr(0.85, 1.1)); for (let i = 0; i < 3; i++) put(vase(2), T.vase, -1.3 + i * 0.02, top + i * 0.052, -0.3, 1); for (let i = 0; i < 3; i++) put(vase(i % 2), T.vase, -1.1 + i * 0.6, 0, 0.8 + rr(-0.1, 0.1), rr(1.2, 1.5)); jar(1, 1.0, 0, 0.85, 1.1); break;
    case 'azeite':
      for (const [a, b] of [[-1.0, 0.75], [1.0, 0.75]]) lean(a, b); for (let i = 0; i < 3; i++) jar([0, 2, 1][i], -1.3 + i * 0.3, top, -0.72 + (i % 2) * 0.3, 0.55); for (let i = 0; i < 8; i++) put(vase(3), T.vase, 0.78 + (i % 4) * 0.17, top, -0.85 + Math.floor(i / 4) * 0.26, rr(0.85, 1.05));
      dish(-0.1, -0.78, 0.2); put(new THREE.CircleGeometry(0.17, 24).rotateX(-PI / 2), once('oleo', () => std({ color: 0x8d8420, roughness: 0.06 })), -0.1, top + 0.077, -0.78, 1); put(S.jarG(1), T.clay, 0.1, 0, 0.9, 1.35); break;
    case 'queijo': {
      const wheel = lathe('queijo', [[0.001, 0], [0.92, 0.01], [1, 0.1], [1.0, 0.5], [0.94, 0.6], [0.001, 0.61]], 30, 20); for (let i = 0; i < 3; i++) put(wheel, T.cheese, -1.2 + (i % 2) * 0.03, top + i * 0.094, -0.72, 0.155); for (let i = 0; i < 2; i++) put(wheel, T.cheese, -0.92, top + i * 0.073, -0.32, 0.12); for (let i = 0; i < 4; i++) put(wheel, T.cheese, 0.95 + (i % 2) * 0.3, top + Math.floor(i / 2) * 0.085, -0.75, 0.14);
      basket(-0.1, top, -0.8, 0.22, 0.13, 7, T.cloths[0], (a, b, c) => put(wheel, T.cheese, a, b - 0.03, c, 0.06)); basket(1.15, top, -0.3, 0.2, 0.13, 6, T.cloths[0], (a, b, c) => put(wheel, T.cheese, a, b - 0.03, c, 0.06)); jar(1, -1.0, 0, 0.8, 1.2); jar(2, -0.45, 0, 0.9, 1.0); basket(0.95, 0, 0.75, 0.34, 0.34, 9, T.cloths[0], (a, b, c) => put(wheel, T.cheese, a, b - 0.04, c, 0.1)); break; }
    case 'flores': {
      const bunch = (px, py, pz, r, n, c) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4, d = r * Math.sqrt(t), X = px + Math.cos(a) * d, Z = pz + Math.sin(a) * d, Y = py + r * 0.9 * (1 - t) + rr(0, 0.03); put(flower(), T.petals[(c + (i % 4 === 0 ? 1 : 0)) % 5], X, Y, Z, rr(0.028, 0.04), { rx: Math.sin(a) * t * 0.7, rz: -Math.cos(a) * t * 0.7 }); for (let k = 0; k < 3; k++) put(leaf(), T.leaf, X, Y - 0.05, Z, rr(0.07, 0.11), { rx: rr(-1.3, 0.3) }); } };
      for (const [a, b, c] of [[-1.2, -0.7, 0], [-0.1, -0.82, 2], [0.95, -0.74, 4], [1.25, -0.3, 3]]) { put(S.basketG(), T.weave, a, top, b, [0.2, 0.18, 0.2]); bunch(a, top + 0.17, b, 0.21, 26, c); } for (const [a, c] of [[-1.0, 1], [-0.3, 0], [0.5, 2], [1.1, 4]]) { jar(1, a, 0, 0.8, 0.85); bunch(a, 0.62, 0.8, 0.24, 26, c); }
      cord(-1.5, 1.5, 2.1, -1.14); for (let w = 0; w < 5; w++) for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2, X = -1.15 + w * 0.57 + Math.sin(a) * 0.15, Y = 1.86 + Math.cos(a) * 0.15; for (let k = 0; k < 2; k++) put(leaf(), T.leaf, X, Y, -1.14 + (k - 0.5) * 0.03, rr(0.06, 0.085), { rz: -a - PI / 2 + (k ? 0.5 : -0.5), ry: rr(-0.5, 0.5) }); if (i % 3 === 0) put(flower(), T.petals[(w + i) % 5], X, Y, -1.175, 0.026, { rx: -PI / 2, ry: 0 }); } break; } // coroas para os banquetes
  }
}
