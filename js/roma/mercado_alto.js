// Barracas do Fórum Boário no gráfico alto: armação de madeira, toldo de lona listrada cedendo no meio e com a barra
// recortada, balcão de tábuas e a mercadoria com forma própria (o pão redondo de oito gomos de Pompeia, figos, romãs,
// uvas, peixes, panos dobrados, louça vermelha brilhante, lamparinas de bico). As frutas, cestos e panos vêm do mercado de
// Mênfis (js/egito/mercado_alto.js). Mesmo lugar e tamanho das barracas comuns (mercado.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../comum/util.js';
import { mat4 } from '../comum/batcher.js';
import { marketMaterials, SHAPES as S } from '../egito/mercado_alto.js';
import { amphoraGeo } from './anfora.js';

const V = (x, y) => new THREE.Vector2(x, y), PI = Math.PI, G = {}, once = (k, f) => (G[k] ||= f());
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });

// lona: listras tecidas, desbotadas, com a trama e as manchas de chuva (u atravessa as listras)
export function canvasCloth(a, b, seed) {
  const R = mulberry32(seed), c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * 102.4, 0, 103, 1024); }
  x.filter = 'blur(14px)'; for (let i = 0; i < 46; i++) { x.globalAlpha = 0.05 + R() * 0.13; x.fillStyle = R() < 0.6 ? '#f6ecd2' : '#5c4628'; x.beginPath(); x.ellipse(R() * 1024, R() * 1024, 30 + R() * 120, 20 + R() * 70, R() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 16; i++) { x.globalAlpha = 0.1; x.fillStyle = '#4a3820'; x.fillRect(R() * 1024, R() * 500, 6 + R() * 20, 200 + R() * 500); }
  x.filter = 'none'; for (let i = 0; i < 1024; i += 3) { x.globalAlpha = 0.04 + R() * 0.09; x.fillStyle = (i / 3) % 2 ? '#2a1c0c' : '#fff6e0'; x.fillRect(i, 0, 1.4, 1024); x.fillRect(0, i, 1024, 1.4); } x.globalAlpha = 1;
  x.strokeStyle = 'rgba(60,40,20,0.35)'; x.lineWidth = 2; for (const y of [8, 340, 682, 1014]) { x.setLineDash([9, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(1024, y); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return std({ map: t, side: THREE.DoubleSide, roughness: 0.96 });
}

export function dressMarket(M) {
  const P = { wood: M.wood.clone(), terracotta: M.terracotta };
  marketMaterials(P); const T = M.goods = P.goods; // (as cores da madeira e do barro de lá servem aqui)
  M.terracotta.color.setRGB(1.08, 0.98, 0.9); M.wood.color.setRGB(1.75, 1.36, 0.88); M.darkWood.color.setRGB(1.0, 0.74, 0.5);
  T.plank = P.wood; T.plank.color.setRGB(1.7, 1.38, 0.98); T.plank.userData = { uv: { s: 1.6 } };
  T.gloss = std({ color: 0x8f3218, roughness: 0.3, side: THREE.DoubleSide }); T.gloss.userData.noBack = true; // terra sigillata: a louça vermelha da Gália
  T.grape = T.fig.clone(); T.grape.color.setRGB(1.9, 1.5, 2.1); T.grape.roughness = 0.45;
  T.apple = std({ roughness: 0.42, map: (() => { const R = mulberry32(8), c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c2a040'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 520; i++) { const X = R() * 256, k = 0.5 + 0.5 * Math.sin((X / 256) * 6.283); x.globalAlpha = 0.16 + 0.4 * k; x.strokeStyle = R() < 0.7 ? '#a3301e' : '#d8b65c'; x.lineWidth = 0.8 + R() * 2.2; x.beginPath(); x.moveTo(X, 12 + R() * 30); x.lineTo(X + R() * 4 - 2, 70 + R() * 50); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  for (const m of [T.grape, T.apple]) m.userData = { noBack: true, noShadow: true };
  M.awning = [['#d9cba9', '#8f3327'], ['#d9cba9', '#42597a'], ['#dccba2', '#b07a2c'], ['#d6caa8', '#5d6b42']].map(([a, b], i) => { const m = canvasCloth(a, b, 50 + i); m.userData.noBack = true; return m; });
}

// pão de oito gomos (panis quadratus)
const quad = () => once('quad', () => { const g = new THREE.SphereGeometry(1, 40, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), cut = Math.exp(-Math.pow(Math.sin(a * 4) * r, 2) * 26) * Math.min(1, r * 3), up = y > 0 ? 1 : 0; p.setXYZ(i, x * (1 - 0.05 * cut), up ? y * 0.5 * (1 - 0.34 * cut) - 0.10 * Math.exp(-r * r * 22) : y * 0.22, z * (1 - 0.05 * cut)); } g.computeVertexNormals(); return g; });
const bowl = () => once('tigela', () => S.smooth([V(0.01, 0), V(0.3, 0), V(0.32, 0.08), V(0.6, 0.2), V(0.92, 0.5), V(1, 0.62), V(0.95, 0.62), V(0.56, 0.26), V(0.01, 0.14)], 28, 22));
const plate = () => once('prato', () => S.smooth([V(0.01, 0), V(0.5, 0), V(0.52, 0.06), V(0.9, 0.1), V(1, 0.22), V(0.96, 0.22), V(0.86, 0.15), V(0.01, 0.07)], 28, 18));
const lamp = () => once('lucerna', () => { // corpo redondo e baixo, bico na frente (+x) e a alça atrás
  const body = S.smooth([V(0.01, 0), V(0.6, 0), V(0.98, 0.22), V(1, 0.36), V(0.86, 0.5), V(0.7, 0.46), V(0.18, 0.4), V(0.12, 0.3), V(0.01, 0.3)], 22, 18);
  const nose = new THREE.CylinderGeometry(0.3, 0.42, 0.95, 12, 1); nose.scale(1, 1, 0.62); nose.rotateZ(-PI / 2 + 0.1); nose.translate(1.15, 0.3, 0); const tip = new THREE.CylinderGeometry(0.3, 0.26, 0.3, 12); tip.translate(1.5, 0.32, 0);
  const ring = new THREE.TorusGeometry(0.28, 0.08, 8, 16); ring.translate(-1.12, 0.42, 0); return mergeGeometries([body, nose, tip, ring].map((g) => g.toNonIndexed())); });
const sack = () => once('saco', () => { const g = S.smooth([V(0.01, 0), V(0.8, 0.02), V(1, 0.3), V(0.96, 0.8), V(0.82, 1.18), V(0.9, 1.3), V(0.98, 1.34), V(0.9, 1.4), V(0.74, 1.25), V(0.7, 1.12)], 20, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.05 * Math.sin(a * 3 + y * 4) + 0.03 * Math.sin(a * 7 - y * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; });

export function stallRome(B, M, x, y, z, fx, type, seed) {
  const T = M.goods, R = mulberry32(seed * 91 + 13), rr = (a, b) => a + R() * (b - a), F = mat4(x, y, z, 0, fx > 0 ? 0 : PI, 0), top = 0.95;
  const put = (g, m, px, py, pz, s, o = {}) => B.geo(g, m, px, py, pz, { uv: false, ry: R() * 6.28, frame: F, ...(Array.isArray(s) ? { sx: s[0], sy: s[1], sz: s[2] } : { s }), ...o });
  const box = (m, w, h, d, px, py, pz, o = {}) => B.box(m, w, h, d, px, py, pz, { frame: F, noGround: true, ...o });
  const wood = T.plank, pole = T.pole;
  // ---- armação: quatro esteios, as travessas e as mãos-francesas
  for (const [dx, h] of [[-0.95, 2.75], [1.35, 2.35]]) { for (const dz of [-1.72, 1.72]) { put(S.poleG(h), pole, dx, h / 2 - 0.03, dz, 1); put(S.poleG(0.7), pole, dx, h - 0.28, dz * 0.9, [0.6, 1, 0.6], { rx: Math.sign(dz) * -0.75, ry: 0 }); } put(S.poleG(4), pole, dx, h - 0.05, 0, [0.75, 1, 0.75], { rx: PI / 2, ry: 0 }); }
  for (const dz of [-1.72, 0, 1.72]) put(S.poleG(2.6), pole, 0.2, 2.46, dz, [0.6, 1, 0.6], { rz: PI / 2 - 0.172 + PI, ry: 0 });
  // ---- toldo: cede entre as travessas, beirada solta; na frente, a barra recortada pendurada
  { const W = 3.0, D = 4.1, nx = 14, nz = 28, P = [], U = [], I = [], yAt = (u, v) => { const a = -1.25 + u * W; return 2.80 - (a + 0.95) * 0.174 - 0.10 * Math.abs(Math.sin(v * 2 * PI)) * (0.5 + 0.5 * Math.sin(u * PI)) - 0.03 * Math.sin(v * 17 + seed) * u; };
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, v = j / nz; P.push(-1.25 + u * W, yAt(u, v), (v - 0.5) * D); U.push(v, u); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const o = P.length / 3; for (let j = 0; j <= nz * 2; j++) { const v = j / (nz * 2), h = 0.15 + 0.13 * Math.abs(Math.sin(v * 10 * PI)), py = yAt(1, v); for (let k = 0; k < 2; k++) { P.push(1.75 + k * 0.03 * Math.sin(v * 23 + seed), py - k * h, (v - 0.5) * D); U.push(v, k * 0.12); } }
    for (let j = 0; j < nz * 2; j++) { const a = o + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); B.geo(g, M.awning[seed % 4], 0, 0, 0, { frame: F, uv: false }); }
  // ---- balcão: tábuas em cima, tábuas em pé na frente e dos lados, rodapé e travessa
  for (let k = 0; k < 4; k++) box(wood, 0.295, 0.05, 3.5 + rr(-0.06, 0.06), 0.15 + k * 0.302, 0.9, rr(-0.02, 0.02));
  for (let k = 0; k < 13; k++) box(wood, 0.035, 0.885 - rr(0, 0.015), 0.262, 1.17 + rr(-0.006, 0.006), 0.03, -1.56 + k * 0.26);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(wood, 0.285, 0.885, 0.035, 0.18 + k * 0.28, 0.02, s * 1.66);
  box(M.darkWood, 0.05, 0.1, 3.4, 1.2, 0.72, 0); box(M.darkWood, 0.05, 0.12, 3.4, 1.2, 0.04, 0);
  const basket = (px, py, pz, r, h, n, fill, item) => { put(S.basketG(), T.weave, px, py, pz, [r, h, r]); if (fill) put(S.heapG(), fill, px, py + h * 0.62, pz, [r * 0.93, h * 0.7, r * 0.93]); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4, d = r * 0.8 * Math.sqrt(t); item(px + Math.cos(a) * d, py + h * (0.86 + 0.5 * (1 - t)), pz + Math.sin(a) * d); } };
  const turn = () => ({ rx: rr(-1, 1), rz: rr(-1, 1) });
  const fig = (a, b, c) => put(S.figG(), T.fig, a, b, c, rr(0.034, 0.042), turn()), rom = (a, b, c) => put(S.pomG(), T.pomegranate, a, b, c, rr(0.055, 0.066), turn()), apple = (a, b, c) => put(S.loaf(0), T.apple, a, b, c, [0.044, 0.08, 0.044], turn());
  const grapes = (px, py, pz) => { for (let i = 0; i < 26; i++) { const t = i / 26, r = 0.075 * (1 - t) + 0.012, a = i * 2.4; put(S.dateG(), T.grape, px + Math.cos(a) * r, py + 0.02 + (i % 3) * 0.018, pz + t * 0.2 + Math.sin(a) * r, [0.016, 0.0085, 0.016]); } };
  const sackOf = (px, pz, m, s) => { put(sack(), T.cloths[1], px, 0, pz, [s, s, s]); put(S.heapG(), m, px, s * 1.16, pz, [s * 0.8, s * 0.35, s * 0.8]); };
  const amph = (px, py, pz, o = {}) => put(amphoraGeo(), T.clay, px, py, pz, 1, o);
  const jar = (k, px, py, pz, s) => put(S.jarG(k), T.clay, px, py, pz, s);
  switch (type) {
    case 'frutas':
      basket(0.62, top, -1.2, 0.33, 0.2, 54, T.fig, fig); basket(0.62, top, -0.42, 0.33, 0.2, 28, T.pomegranate, rom); basket(0.62, top, 0.36, 0.33, 0.2, 46, T.apple, apple);
      for (const [a, b] of [[0.4, 1.0], [0.72, 1.06], [0.55, 1.34], [0.9, 1.36]]) grapes(a, top, b - 0.1);
      for (let i = 0; i < 4; i++) put(S.melonG(), T.melon, 1.5 + (i % 2) * 0.1, 0.17, -1.2 + i * 0.36, 0.17); basket(1.5, 0, 1.15, 0.3, 0.3, 40, T.apple, apple); break;
    case 'pao':
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const a = 0.38 + j * 0.46 + rr(-0.03, 0.03), b = -1.38 + i * 0.5 + rr(-0.03, 0.03), s = rr(0.16, 0.185); put(quad(), T.bread, a, top + s * 0.2, b, s); if (R() < 0.45) put(quad(), T.bread, a + rr(-0.04, 0.04), top + s * 0.85, b + rr(-0.04, 0.04), s * 0.95, { rx: rr(-0.1, 0.1) }); }
      basket(0.6, top, 1.36, 0.28, 0.2, 16, T.bread, (a, b, c) => put(S.loaf(2), T.bread, a, b, c, 0.085)); sackOf(1.55, -1.3, T.grain, 0.3); sackOf(1.6, -0.6, T.papyrus, 0.27); break;
    case 'peixe':
      box(M.marble, 1.1, 0.05, 2.7, 0.6, top, -0.3); for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) put(S.fishG(), T.fish, 0.36 + j * 0.5, top + 0.095 + (i % 2) * 0.02, -1.5 + i * 0.235, rr(0.42, 0.54), { rx: PI / 2 + rr(-0.08, 0.08), ry: 0, rz: rr(-0.2, 0.2) });
      basket(0.6, top, 1.38, 0.28, 0.16, 0, T.grain, null); for (let i = 0; i < 7; i++) put(S.fishG(), T.fish, 0.6 + rr(-0.12, 0.12), top + 0.2 + i * 0.012, 1.38 + rr(-0.12, 0.12), 0.3, { rx: PI / 2 + rr(-0.2, 0.2), ry: 0, rz: R() * 6 });
      for (let i = 0; i < 6; i++) put(S.fishG(), T.fish, -0.95, 1.98, -1.3 + i * 0.5, 0.46, { rz: -PI / 2, ry: 0 }); jar(0, 1.55, 0, 1.2, 0.8); jar(0, 1.5, 0, 0.75, 0.7); break;
    case 'anforas':
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (k / 3) * PI * 2; amph(1.6 + Math.cos(a) * 0.15, -0.05, s * 1.15 + Math.sin(a) * 0.15, { rz: Math.cos(a) * 0.2, rx: -Math.sin(a) * 0.2, ry: 0 }); }
      for (let i = 0; i < 4; i++) amph(0.26, top + 0.165, -1.3 + i * 0.36, { rz: -PI / 2, ry: 0 }); for (let i = 0; i < 3; i++) amph(0.26, top + 0.44, -1.12 + i * 0.36, { rz: -PI / 2, ry: 0 });
      for (let i = 0; i < 4; i++) jar(i % 3, 0.6 + (i % 2) * 0.3, top, 0.35 + i * 0.36, 0.42); for (let i = 0; i < 3; i++) put(bowl(), T.gloss, 0.95, top, 0.5 + i * 0.26, 0.07); break;
    case 'panos':
      for (let s = 0; s < 5; s++) for (let k = 0; k < 4 + (s % 3); k++) put(once('dobra' + ((s + k) % 4), () => { const q = (s + k) % 4, g = new THREE.BoxGeometry(0.62, 0.055, 0.46, 6, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 0.31, b = p.getZ(i) / 0.23, e = Math.max(Math.abs(a), Math.abs(b)); p.setY(i, p.getY(i) * (1 - 0.45 * Math.pow(e, 8)) + 0.006 * Math.sin(a * 4 + q * 2) * Math.cos(b * 3 + q)); } g.computeVertexNormals(); return g; }), T.cloths[(s * 2 + (k >> 1)) % 5], 0.6 + rr(-0.015, 0.015), top + 0.028 + k * 0.052, -1.3 + s * 0.52, 1, { ry: rr(-0.05, 0.05) });
      for (let i = 0; i < 3; i++) { put(once('rolo', () => new THREE.CylinderGeometry(0.1, 0.1, 1.0, 22, 1, true)), T.cloths[[3, 0, 2][i]], 0.6, top + 0.1 + (i === 2 ? 0.17 : 0), 1.2 + (i === 2 ? 0.105 : i * 0.21), 1, { rz: PI / 2, ry: 0 }); put(once('rolof', () => new THREE.CircleGeometry(0.1, 22).rotateY(PI / 2)), T.rollEnd, 1.102, top + 0.1 + (i === 2 ? 0.17 : 0), 1.2 + (i === 2 ? 0.105 : i * 0.21), 1, { ry: 0 }); }
      for (let i = 0; i < 4; i++) put(once('pano' + i, () => { const g = new THREE.PlaneGeometry(0.72, 1.3, 18, 6), p = g.attributes.position; for (let q = 0; q < p.count; q++) p.setZ(q, 0.035 * Math.sin(p.getX(q) * 26 + i * 2) * (0.6 - p.getY(q) * 0.5)); g.computeVertexNormals(); return g.rotateY(PI / 2); }), once('m' + i, () => { const m = T.cloths[[3, 4, 2, 0][i]].clone(); m.side = THREE.DoubleSide; m.userData = { noBack: true }; return m; }), -0.95, 1.98, -1.22 + i * 0.82, 1, { ry: 0 }); break;
    case 'ceramica':
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) put(bowl(), T.gloss, 0.36, top + k * 0.036, -1.35 + i * 0.36, 0.13); for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) put(plate(), T.gloss, 0.85, top + k * 0.022, -1.25 + i * 0.44, 0.19);
      for (let i = 0; i < 4; i++) jar(i % 3, 0.36 + (i % 2) * 0.42, top, 0.25 + i * 0.35, rr(0.42, 0.55)); for (let i = 0; i < 4; i++) jar((i + 1) % 3, 1.55, 0, -1.3 + i * 0.5, rr(0.75, 0.95)); break;
    case 'lamparinas':
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) put(lamp(), (i + j) % 4 ? T.clay : T.gloss, 0.32 + j * 0.32 + rr(-0.02, 0.02), top, -1.45 + i * 0.32, rr(0.062, 0.075), { ry: rr(-0.35, 0.35) });
      for (let i = 0; i < 5; i++) put(lamp(), T.clay, -0.95, 2.1, -1.2 + i * 0.6, 0.085); for (let i = 0; i < 2; i++) jar(2, 1.55, 0, -1.2 + i * 0.6, 0.8); basket(1.55, 0, 1.0, 0.3, 0.28, 14, T.grain, (a, b, c) => put(lamp(), T.clay, a, b - 0.02, c, 0.06, turn())); break;
  }
}
