// Plantas da Ática no gráfico alto: a oliveira velha de tronco torcido e copa prateada, o plátano de casca clara em placas,
// o pinheiro-de-alepo torto e ralo, o cipreste, a moita de lentisco e a touceira de capim seco. O tronco é um tubo com a
// casca em volta; a copa, muitos cartões com ramos desenhados (assets/atenas_alto/plantas, gerador folhas_at.py), cada um com
// a luz do lado da copa em que está. As peças são as mesmas de Roma (roma/plantas_alto.js). De longe, comum/lod.js tira dois
// de cada três cartões e aumenta os que ficam. Nos outros níveis seguem as árvores simples de vegetacao.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ver } from '../comum/util.js';
import { limb, paint, card, cypress, leafMaterial } from '../roma/plantas_alto.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const cell = (i, j) => [i / 3, j / 2, 1 / 3, 1 / 2]; // canto e tamanho de cada desenho no atlas de 3 x 2
const KIND = { oliveira: cell(0, 1), platano: cell(1, 1), alepo: cell(2, 1), cipreste: cell(0, 0), lentisco: cell(1, 0), capim: cell(2, 0) };

// tronco: tubo de seção nervurada que torce ao subir (ridge = fundura das nervuras, twist = voltas, flare = pé alargado)
export function bole(pts, r0, r1, { n = 12, m = 14, ridge = 0.2, twist = 1, flare = 0.6, seed = 0, rep = 2 }) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, u = g.attributes.uv, len = c.getLength(), q = v3(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, o = c.getPointAt(t), r = (r0 + (r1 - r0) * t) * (1 + flare * Math.exp(-t * 7)); for (let j = 0; j <= m; j++) {
    const k = i * (m + 1) + j, a = (j / m) * PI * 2, w = 1 + ridge * (0.62 * Math.sin(3 * a + twist * t * 6.3 + seed) + 0.38 * Math.sin(5 * a - twist * t * 4 + seed * 2)) * (1 - 0.45 * t) + 0.05 * Math.sin(t * 17 + a * 2 + seed);
    q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r * w).add(o); p.setXYZ(k, q.x, q.y, q.z); u.setXY(k, (j / m) * rep, (t * len) / 2); } }
  g.computeVertexNormals(); return paint(g, 1);
}
// almofada de folhagem: cartões saindo de uma bola achatada. mid = o meio da copa inteira (manda na luz); droop = quanto os ramos caem
export function pad(F, R, kind, o, r, num, size, mid, { flat = 0.7, droop = 0, low = 0.45, top, base, under = 1.7 }) {
  const rr = (a, b) => a + R() * (b - a), q = v3(0, 0, 0).lerpVectors(mid, o, 0.55);
  for (let k = 0; k < num; k++) {
    const y = 1 - (under * (k + 0.5)) / num, a = k * 2.39996 + rr(-0.3, 0.3), s = Math.sqrt(Math.max(0, 1 - y * y)), d = v3(Math.cos(a) * s, y, Math.sin(a) * s), l = size * rr(0.8, 1.22);
    const e = v3(o.x + d.x * r * 0.5, o.y + d.y * r * flat * 0.5, o.z + d.z * r * 0.5), up = v3(d.x + rr(-0.4, 0.4), d.y * 0.8 + 0.35 - droop * s + rr(-0.3, 0.3), d.z + rr(-0.4, 0.4));
    F.push(card(kind, e, up, v3(rr(-1, 1), rr(-0.3, 1), rr(-1, 1)), l, l, q, (x, yy) => clamp(low + (1.12 - low) * ((yy - base) / (top - base)) ** 0.8 || low, low, 1.12) * rrShade(k), 1.15));
  }
}
const rrShade = (k) => 0.88 + 0.12 * Math.sin(k * 7.3);
export const core = (W, o, r, flat, c) => { const g = new THREE.SphereGeometry(1, 7, 5); g.scale(r, r * flat, r); g.translate(o.x, o.y, o.z); W.push(paint(g, ...c)); }; // miolo escuro: sem ele se vê o céu de um lado ao outro

function olive(seed, { H = 4.3, rad = 2.3, r0 = 0.34, pads = 10, num = 26 } = {}) {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), W = [], F = [], la = rr(0, 6.28), h = rr(1.15, 1.55), lean = rr(0.15, 0.4), f = v3(Math.cos(la) * lean, h, Math.sin(la) * lean), mid = v3(f.x * 0.8, H * 0.62, f.z * 0.8);
  W.push(bole([v3(0, -0.35, 0), v3(-f.x * 0.25, h * 0.35, -f.z * 0.25), v3(f.x * 0.6, h * 0.7, f.z * 0.6), f], r0, r0 * 0.78, { n: 11, m: 16, ridge: 0.3, twist: 1.1, flare: 0.75, seed, rep: 2 }));
  const n = 4; for (let i = 0; i < n; i++) { // quatro pernadas tortas
    const a = la + (i / n) * 2 * PI + rr(-0.35, 0.35), l = rad * rr(0.5, 0.75), e = v3(f.x + Math.cos(a) * l, H * rr(0.6, 0.82), f.z + Math.sin(a) * l), m = f.clone().lerp(e, 0.5).add(v3(rr(-0.18, 0.18), rr(-0.22, 0.05), rr(-0.18, 0.18)));
    W.push(bole([v3(f.x * 0.75, h - 0.28, f.z * 0.75), m, e], r0 * 0.5, 0.05, { n: 6, m: 7, ridge: 0.14, twist: 0.8, flare: 0, seed: seed + i, rep: 1 }));
    for (const s of [-1, 1]) { const b = a + s * rr(0.5, 0.8), g = v3(f.x + Math.cos(b) * l * 1.15, H * rr(0.55, 0.9), f.z + Math.sin(b) * l * 1.15); W.push(limb([m, m.clone().lerp(g, 0.5).add(v3(0, 0.14, 0)), g], 0.06, 0.02, 3, 4, i)); }
  }
  const o = { flat: 0.78, droop: 0.5, top: H, base: H * 0.34, low: 0.5 };
  for (let i = 0; i < pads; i++) { // copa irregular: uma almofada no alto, as outras em volta em duas alturas
    const a = la + i * 2.39996 + rr(-0.2, 0.2), d = i ? rad * rr(0.5, 0.72) : 0, y = i ? H * (i % 2 ? rr(0.5, 0.6) : rr(0.68, 0.78)) : H * 0.84, c = v3(mid.x + Math.cos(a) * d, y, mid.z + Math.sin(a) * d), r = rad * rr(0.36, 0.48);
    core(W, c, r * 0.46, 0.7, [0.42, 0.48, 0.3]); pad(F, R, KIND.oliveira, c, r, num, 0.92, mid, o);
  }
  core(W, v3(mid.x, H * 0.66, mid.z), rad * 0.42, 0.62, [0.36, 0.42, 0.25]);
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

function plane(seed, { H = 9.4, rad = 4.1, pads = 15, num = 26 } = {}) {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), W = [], F = [], h = rr(3.2, 3.8), f = v3(rr(-0.25, 0.25), h, rr(-0.25, 0.25)), mid = v3(f.x, H * 0.66, f.z);
  W.push(bole([v3(0, -0.4, 0), v3(f.x * 0.1, h * 0.4, f.z * 0.1), v3(f.x * 0.5, h * 0.75, f.z * 0.5), f], 0.4, 0.3, { n: 9, m: 12, ridge: 0.07, twist: 0.2, flare: 0.5, seed, rep: 2 }));
  const n = 5; for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + rr(-0.3, 0.3), l = rad * rr(0.5, 0.75), e = v3(f.x + Math.cos(a) * l, H * rr(0.68, 0.85), f.z + Math.sin(a) * l), m = f.clone().lerp(e, 0.45).add(v3(0, 0.35, 0));
    W.push(limb([v3(f.x * 0.85, h - 0.35, f.z * 0.85), m, e], 0.19, 0.06, 5, 6, i)); for (const s of [-1, 1]) { const b = a + s * 0.5, g = v3(f.x + Math.cos(b) * l * 1.2, H * rr(0.55, 0.8), f.z + Math.sin(b) * l * 1.2); W.push(limb([m, m.clone().lerp(g, 0.5).add(v3(0, 0.25, 0)), g], 0.08, 0.025, 3, 4, i)); }
  }
  const o = { flat: 0.75, droop: 0.35, top: H, base: H * 0.36, low: 0.4, under: 1.95 };
  for (let i = 0; i < pads; i++) { const a = i * 2.39996 + rr(-0.2, 0.2), t = i / pads, d = i ? rad * (i % 3 === 0 ? rr(0.28, 0.4) : rr(0.6, 0.78)) : 0, y = i ? H * (i % 3 === 0 ? rr(0.76, 0.84) : i % 3 === 1 ? rr(0.5, 0.57) : rr(0.63, 0.72)) : H * 0.87, c = v3(mid.x + Math.cos(a) * d, y, mid.z + Math.sin(a) * d), r = rad * rr(0.32, 0.42); void t;
    core(W, c, r * 0.46, 0.7, [0.21, 0.29, 0.12]); pad(F, R, KIND.platano, c, r, num, 1.5, mid, o); }
  core(W, v3(mid.x, H * 0.66, mid.z), rad * 0.48, 0.5, [0.17, 0.24, 0.1]);
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

function aleppo(seed, { H = 7.8, rad = 2.7, pads = 13, num = 20 } = {}) {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), W = [], F = [], la = rr(0, 6.28), k = rr(0.6, 1.2), X = Math.cos(la) * k, Z = Math.sin(la) * k, at = (t) => v3(X * t * t * 1.4 + 0.16 * Math.sin(t * 5 + seed), t * H * 0.9, Z * t * t * 1.4 + 0.16 * Math.cos(t * 4 + seed));
  W.push(bole([v3(0, -0.4, 0), at(0.25), at(0.5), at(0.75), at(1)], 0.27, 0.07, { n: 12, m: 9, ridge: 0.09, twist: 0.4, flare: 0.5, seed, rep: 2 }));
  const o = { flat: 0.55, droop: 0.1, top: H, base: H * 0.36, low: 0.5 };
  for (let i = 0; i < pads; i++) { // andares ralos: cada galho sobe e termina numa almofada chata
    const t = 0.42 + 0.56 * (i / (pads - 1)), a = i * 2.39996 + rr(-0.3, 0.3), l = i === pads - 1 ? 0 : rad * (1.12 - t * 0.72) * rr(0.7, 1), b = at(t), e = v3(b.x + Math.cos(a) * l, b.y + l * 0.28 + 0.25, b.z + Math.sin(a) * l), r = rad * rr(0.34, 0.44) * (1.15 - t * 0.35);
    if (l) W.push(limb([b, b.clone().lerp(e, 0.5).add(v3(0, -0.08, 0)), e], 0.075, 0.025, 3, 5, i)); core(W, e, r * 0.42, 0.45, [0.3, 0.42, 0.2]);
    pad(F, R, KIND.alepo, e, r, num, 1.0, v3(b.x, b.y - 0.4, b.z), o);
  }
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

// moita de lentisco (pé em y = 0) e touceira de capim: sem cor por vértice, que a cor vem de cada pé
function shrub(seed) { const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), F = [], C = v3(0, 0.05, 0); for (let i = 0; i < 13; i++) { const a = i * 2.39996, t = i / 13, up = v3(Math.cos(a) * (0.25 + t), 1.15 - t * 0.75, Math.sin(a) * (0.25 + t)), s = rr(0.75, 1.0); F.push(card(KIND.lentisco, v3(Math.cos(a) * t * 0.18, -0.06, Math.sin(a) * t * 0.18), up, v3(rr(-1, 1), rr(0, 0.6), rr(-1, 1)), s * 1.05, s, C, (x, y) => clamp(0.45 + y * 0.8, 0.45, 1.1))); } return mergeGeometries(F); }
function tuft(seed) { const R = mulberry32(seed), F = []; for (let i = 0; i < 3; i++) { const a = (i / 3) * PI + R() * 0.4; F.push(card(KIND.capim, v3(Math.cos(a) * 0.04, -0.03, Math.sin(a) * 0.04), v3((R() - 0.5) * 0.25, 1, (R() - 0.5) * 0.25), v3(Math.sin(a), 0, Math.cos(a)), 0.8, 0.62, v3(0, -1.2, 0), (x, y) => clamp(0.55 + y * 0.9, 0.55, 1.08))); } return mergeGeometries(F); }

export async function loadGreekPlants() {
  const L = new THREE.TextureLoader(), load = async (f, srgb) => { const t = await L.loadAsync(ver('assets/' + f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const bark = async (dir) => { const [map, normalMap] = await Promise.all([load(dir + '/cor.jpg', true), load(dir + '/nor.jpg')]); for (const t of [map, normalMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: 1, metalness: 0 }); m.userData.noLod = true; return m; };
  const [map, oliveBark, planeBark, pineBark] = await Promise.all([load('atenas_alto/plantas/folhas.webp', true), bark('atenas_alto/oliveira'), bark('atenas_alto/platano'), bark('roma_alto/casca')]);
  return {
    leafM: leafMaterial(map, { vertexColors: true }), grassM: leafMaterial(map, { vertexColors: true, alphaTest: 0.3, roughness: 0.95 }), depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.36, side: THREE.DoubleSide }),
    oliveira: { bark: oliveBark, trees: [olive(3), olive(17, { H: 4.7, rad: 2.5, r0: 0.4 }), olive(31, { H: 3.9, rad: 2.1, r0: 0.28, pads: 9 })] },
    platano: { bark: planeBark, trees: [plane(5), plane(23, { H: 8.6, rad: 3.8 })] },
    pinheiro: { bark: pineBark, trees: [aleppo(7), aleppo(19, { H: 6.8, rad: 2.5 }), aleppo(41, { H: 8.6, rad: 2.9 })] },
    cipreste: { bark: pineBark, trees: [cypress(5, 10.2, 1.0, KIND.cipreste), cypress(8, 8.4, 0.9, KIND.cipreste)] },
    shrub: shrub(4), tuft: tuft(6),
  };
}

// o tom de cada espécie no verão da Ática: verde apagado pela poeira e pelo sol, nunca verde de gramado
const TONE = { platano: [1.28, 0.97, 1.3], pinheiro: [1.15, 0.95, 1.15], cipreste: [1.12, 0.96, 1.1], oliveira: [1.04, 1, 1] };
// planta as árvores em quadras de 110 m (só se desenha a que está na tela); cada quadra usa um dos modelos da espécie
export function plantGreek(P, lists, scene) {
  const d = new THREE.Object3D(), col = new THREE.Color(), S = 110;
  for (const [k, list] of Object.entries(lists)) {
    const sp = P[k], c = TONE[k]; if (!sp) continue; const m = new Map();
    list.forEach((p, i) => { const cx = Math.floor(p.x / S), cz = Math.floor(p.z / S), v = p.hero ? 1 : Math.abs(cx * 7 + cz * 3 + (i % 2)) % sp.trees.length, key = cx + ',' + cz + ',' + v; if (!m.has(key)) m.set(key, { v, l: [] }); m.get(key).l.push(p); });
    for (const { v, l } of m.values()) {
      const t = sp.trees[v], T = new THREE.InstancedMesh(t.wood, sp.bark, l.length), C = new THREE.InstancedMesh(t.leaves, P.leafM, l.length);
      l.forEach((p, i) => { const q = Math.abs(Math.sin(p.x * 12.9 + p.z * 78.2)); d.position.set(p.x, p.y - 0.12, p.z); d.rotation.set(0, p.ry * 1.05, 0); d.scale.set(p.s * (0.94 + 0.12 * q), p.s * (1.06 - 0.12 * q), p.s); d.updateMatrix(); T.setMatrixAt(i, d.matrix); C.setMatrixAt(i, d.matrix); C.setColorAt(i, col.setRGB((0.9 + 0.2 * q) * c[0], (0.92 + 0.14 * q) * c[1], (0.86 + 0.14 * (1 - q)) * c[2])); });
      for (const o of [T, C]) { o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); } T.userData.noWind = true; C.customDepthMaterial = P.depth;
    }
  }
}
