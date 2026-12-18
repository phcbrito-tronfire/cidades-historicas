// Plantas de Roma no gráfico alto: pinheiro-manso (a copa em guarda-chuva, de tufos de agulhas), cipreste (a chama escura,
// de raminhos em leque), loureiro de vaso e moita de murta. O tronco é um tubo com a casca em placas; a copa, muitos cartões
// com ramos desenhados (assets/roma_alto/plantas, gerador folhas.py; a casca, roma_tex.py), cada um com a luz do lado da copa em que está. Nos
// outros níveis ficam as copas simples de buildings.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ver } from '../comum/util.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const QUAD = { pinho: [0, 0.5], cipreste: [0.5, 0.5], louro: [0, 0], murta: [0.5, 0] }; // canto de cada desenho no atlas (u, v)

// tubo com a casca em volta (r0 embaixo, r1 em cima)
export function limb(pts, r0, r1, n = 8, m = 8, seed = 0) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, u = g.attributes.uv, len = c.getLength(), q = v3(0, 0, 0);
  for (let i = 0; i <= n; i++) { const t = i / n, o = c.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, 0.8); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r * (1 + 0.07 * Math.sin(j * 2.1 + t * 5 + seed))).add(o); p.setXYZ(k, q.x, q.y, q.z); u.setXY(k, (j / m) * Math.max(1, Math.round(r * 5)), (t * len) / 2.4); } }
  g.computeVertexNormals(); return paint(g, 1);
}
export const paint = (g, r, gr = r, b = r) => { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = r; c[i * 3 + 1] = gr; c[i * 3 + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const M4 = new THREE.Matrix4(), X = v3(0, 0, 0), Y = v3(0, 0, 0), Z = v3(0, 0, 0);
// um cartão: pé em o, crescendo na direção up, com a face virada para face; a normal vem do meio da copa (C)
export function card(kind, o, up, face, w, h, C, shade, flat = 1) { // (kind: um dos quatro desenhos daqui, ou [u, v, largura, altura] noutro atlas)
  const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
  Y.copy(up).normalize(); X.crossVectors(Y, face).normalize(); Z.crossVectors(X, Y); g.applyMatrix4(M4.makeBasis(X, Y, Z).setPosition(o));
  const p = g.attributes.position, N = g.attributes.normal, u = g.attributes.uv, c = new Float32Array(12), [u0, v0, du = 0.5, dv = 0.5] = QUAD[kind] || kind, n = v3(0, 0, 0);
  for (let i = 0; i < 4; i++) {
    u.setXY(i, u0 + du * (0.008 + u.getX(i) * 0.984), v0 + dv * (0.008 + u.getY(i) * 0.984));
    n.fromBufferAttribute(p, i).sub(C); n.y *= flat; n.normalize(); N.setXYZ(i, n.x, n.y, n.z); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = typeof shade === 'function' ? shade(p.getX(i), p.getY(i), p.getZ(i)) : shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}

function pine(seed, H, rad) {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), W = [], F = [];
  const lean = rr(0.1, 0.5), la = rr(0, 6.28), fork = v3(Math.cos(la) * lean, H * 0.66, Math.sin(la) * lean), top = H + 0.9;
  W.push(limb([v3(0, -0.4, 0), v3(fork.x * 0.1, H * 0.2, fork.z * 0.1), v3(fork.x * 1.3, H * 0.45, fork.z * 1.3), fork], 0.36, 0.2, 8, 8, seed));
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + rr(-0.3, 0.3); W.push(limb([v3(Math.cos(a) * 0.6, -0.35, Math.sin(a) * 0.6), v3(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3), v3(Math.cos(a) * 0.1, 0.9, Math.sin(a) * 0.1)], 0.1, 0.14, 3, 5, i)); } // raízes
  // galhos: sobem abertos até a base da copa
  const C = v3(fork.x, H - 1.2, fork.z), n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI + rr(-0.25, 0.25), l = rad * rr(0.55, 0.78), m = v3(fork.x + Math.cos(a) * l * 0.45, fork.y + (H - fork.y) * 0.62, fork.z + Math.sin(a) * l * 0.45), e = v3(fork.x + Math.cos(a) * l, H - 0.05 + rr(-0.1, 0.25), fork.z + Math.sin(a) * l);
    const s = v3(fork.x * (0.9 + i * 0.012), fork.y - 0.1 - (i % 3) * 0.35, fork.z * (0.9 + i * 0.012)); W.push(limb([s, m, e], 0.13, 0.045, 4, 5, i));
    for (const k of [-0.42, 0.42]) { const b = a + k + rr(-0.1, 0.1), f = v3(fork.x + Math.cos(b) * l * rr(0.8, 1.15), H + rr(-0.15, 0.2), fork.z + Math.sin(b) * l * rr(0.8, 1.15)); W.push(limb([m, m.clone().lerp(f, 0.5).add(v3(0, 0.15, 0)), f], 0.06, 0.025, 2, 4, i)); }
  }
  // miolo escuro: sem ele se vê o céu de um lado ao outro da copa
  { const g = new THREE.SphereGeometry(1, 11, 5); g.scale(rad * 0.74, 0.62, rad * 0.74); g.translate(C.x, H + 0.42, C.z); W.push(paint(g, 0.16, 0.36, 0.1)); }
  // a copa: almofadas de tufos (cada galho tem a sua), chata embaixo e abaulada em cima
  const pads = [[0, 0, 0.5]]; for (let i = 0; i < 6; i++) pads.push([Math.cos(i * 1.047 + 0.3) * 0.45, Math.sin(i * 1.047 + 0.3) * 0.45, 0.42]); for (let i = 0; i < 11; i++) pads.push([Math.cos(i * 0.571) * 0.8, Math.sin(i * 0.571) * 0.8, 0.32]);
  for (const [px, pz, pr] of pads) { const d = Math.hypot(px, pz), o = v3(C.x + px * rad + rr(-0.2, 0.2), H + (1 - d * d) * (top - H) + rr(-0.12, 0.16), C.z + pz * rad + rr(-0.2, 0.2)), q = v3(o.x, o.y - 0.5, o.z), num = Math.round(46 * (pr / 0.4) ** 2);
    for (let k = 0; k < num; k++) {
      const a = k * 2.4 + rr(-0.2, 0.2), t = Math.sqrt((k + 0.5) / num), dn = R() < 0.2, e = v3(o.x + Math.cos(a) * t * pr * rad, o.y + (dn ? -0.5 : 0.28 * (1 - t * t)) - 0.12, o.z + Math.sin(a) * t * pr * rad), out = v3(Math.cos(a), 0, Math.sin(a));
      const up = v3(out.x * (0.35 + t), dn ? 0.15 : 1.15 - t * 0.85, out.z * (0.35 + t)).add(v3(rr(-0.35, 0.35), rr(-0.1, 0.2), rr(-0.35, 0.35))), s = rr(0.95, 1.45);
      F.push(card('pinho', e.addScaledVector(up.clone().normalize(), -0.3), up, v3(rr(-1, 1), rr(-0.2, 0.9), rr(-1, 1)), s, s * 0.92, q, (x, y) => clamp(0.5 + (y - H + 0.25) * 0.42, 0.42, 1.18), 1.3));
    } }
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

export function cypress(seed, H, rad, kind = 'cipreste') {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), F = [], W = [limb([v3(0, -0.4, 0), v3(0.03, 0.6, 0), v3(0, 2.2, 0)], 0.22, 0.12, 4, 6, seed)];
  const prof = (t) => rad * (0.12 + 0.88 * Math.pow(Math.sin(PI * Math.pow(clamp(t * 0.97 + 0.03), 0.62)), 0.8)); // a chama: mais larga no terço de baixo
  { const g = new THREE.SphereGeometry(1, 10, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i) * 0.5 + 0.5), a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)) < 1e-3 ? 0 : prof(t) * 0.72; p.setXYZ(i, Math.cos(a) * k, 0.45 + t * (H - 1.1), Math.sin(a) * k); } g.computeVertexNormals(); W.push(paint(g, 0.2, 0.5, 0.14)); }
  const N = 330; for (let i = 0; i < N; i++) {
    const t = Math.pow((i + 0.5) / N, 1.18), a = i * 2.39996 + rr(-0.2, 0.2), r = prof(t) * rr(0.62, 0.86), y = 0.25 + t * (H - 1.1), out = v3(Math.cos(a), 0, Math.sin(a)), s = rr(0.85, 1.25) * (1 - t * 0.35), o = v3(out.x * r, y, out.z * r);
    const up = v3(out.x * rr(0.16, 0.42), 1, out.z * rr(0.16, 0.42)), lump = 0.5 + 0.5 * Math.sin(a * 3 + y * 1.7 + seed) * Math.sin(y * 2.3 - a);
    F.push(card(kind, o, up, v3(out.x + rr(-0.7, 0.7), rr(-0.1, 0.2), out.z + rr(-0.7, 0.7)), s * 0.85, s * 1.25, v3(0, y - 0.15, 0), (x, yy, z) => clamp(0.40 + 0.6 * Math.hypot(x, z) / (prof(t) + 0.05), 0.35, 1) * (0.55 + 0.62 * lump), 0.6));
  }
  for (let i = 0; i < 5; i++) F.push(card(kind, v3(0, H - 1.35, 0), v3(rr(-0.08, 0.08), 1, rr(-0.08, 0.08)), v3(Math.cos(i * 1.25), 0, Math.sin(i * 1.25)), 0.55, 1.4, v3(0, H - 1.5, 0), 0.95));
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

// moita redonda de cartões (o loureiro podado e a murta): pé em y = 0
function ball(kind, n, r, sy, s0, seed) {
  const R = mulberry32(seed), rr = (a, b) => a + R() * (b - a), F = [], C = v3(0, r * sy * 0.8, 0);
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = v3(Math.cos(a) * q, y * sy, Math.sin(a) * q), o = d.clone().multiplyScalar(r * 0.42).add(v3(0, r * sy, 0)), s = r * s0 * rr(0.85, 1.2);
    F.push(card(kind, o, d.clone().add(v3(rr(-0.35, 0.35), 0.45, rr(-0.35, 0.35))), v3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), s, s, C, 1)); }
  const g = mergeGeometries(F); g.deleteAttribute('color'); return g;
}

// a luz vem da normal da copa, não do avesso do cartão; e um pouco da luz do sol atravessa a folha
export function leafMaterial(map, o) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.72, metalness: 0, envMapIntensity: 0.7, ...o });
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
    m.customProgramCacheKey = () => 'folha-roma'; m.userData.noBack = true; m.userData.noMacro = true; m.userData.noAO = true; return m;
}

export async function loadPlants() {
  const L = new THREE.TextureLoader(), load = async (f, srgb) => { const t = await L.loadAsync(ver(f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [map, d, n] = await Promise.all([load('assets/roma_alto/plantas/folhas.webp', true), load('assets/roma_alto/casca/cor.jpg', true), load('assets/roma_alto/casca/nor.jpg')]);
  for (const t of [d, n]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const leaf = (o) => leafMaterial(map, o);
  const woodM = new THREE.MeshStandardMaterial({ map: d, normalMap: n, vertexColors: true, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.8, 0.8) }), potM = leaf({}); woodM.userData.noLod = potM.userData.noLod = true; // (juntar os vértices riscava a casca de branco)
  return {
    woodM, potM, // potM: a dos vasos e moitas, juntada com os prédios (sem cor por vértice)
    leafM: leaf({ vertexColors: true }), leafDepth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.36, side: THREE.DoubleSide }),
    pines: [pine(11, 9.2, 3.7), pine(29, 8.0, 3.2), pine(47, 10.4, 4.2)], cypresses: [cypress(5, 10.2, 1.05), cypress(8, 8.2, 0.95)],
    laurel: ball('louro', 70, 0.62, 1.15, 0.85, 3), shrub: ball('murta', 22, 0.2, 0.95, 1.35, 9),
  };
}

// planta as árvores nos lugares de sempre. pinhos e ciprestes = [x, y, z, escala, giro]
export function plantTrees(P, pines, cyps, inst) {
  const each = (kinds, list, squash) => kinds.forEach((k, i) => { const l = list.filter((_, j) => j % kinds.length === i); if (!l.length) return;
    const f = (d, [x, y, z, s, r]) => { d.position.set(x, y - 0.15, z); d.rotation.set(0, r * 1.05, 0); d.scale.setScalar(s * squash); };
    inst(k.wood, P.woodM, l, f, (m) => { m.userData.noWind = true; }); inst(k.leaves, P.leafM, l, f, (m) => { m.customDepthMaterial = P.leafDepth; }); });
  each(P.pines, pines, 1.05); each(P.cypresses, cyps, 1.05);
}
