// Mercado e objetos de casa de Mênfis no gráfico alto: pães, frutas, peixes, panos, jarros e cestos com forma e
// textura próprias, no lugar das bolinhas e cilindros lisos. Mesmo lugar e tamanho das barracas comuns (buildings.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../comum/util.js';
import { weave, clay } from '../comum/gente_objetos.js';

const V = (x, y) => new THREE.Vector2(x, y), PI = Math.PI;
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
const art = mulberry32(4321); // (as texturas saem sempre iguais)
function paint(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// manchas macias e pintas: nada na natureza tem uma cor só
const mottle = (x, w, h, n, cols, r0, r1, a) => { for (let i = 0; i < n; i++) { x.globalAlpha = a * (0.3 + art() * 0.7); x.fillStyle = cols[Math.floor(art() * cols.length)]; x.beginPath(); x.ellipse(art() * w, art() * h, r0 + art() * (r1 - r0), (r0 + art() * (r1 - r0)) * 0.7, art() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
const fruit = (base, cols, n = 900) => paint(256, 256, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); x.filter = 'blur(6px)'; mottle(x, w, h, 60, cols, 10, 34, 0.5); x.filter = 'none'; mottle(x, w, h, n, cols, 0.5, 2.2, 0.5); });

const fruitMat = (c, d) => std({ map: fruit(c, d, 2600) });
export function marketMaterials(M) {
  const m = {};
  // pão: a crosta escura na beirada e em cima a farinha e os cortes (v = 1 é o topo da bola)
  m.bread = std({ roughness: 0.95, map: paint(512, 256, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c99a5c'); g.addColorStop(0.3, '#b67c3c'); g.addColorStop(0.5, '#8a5222'); g.addColorStop(1, '#4e2c12'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.filter = 'blur(5px)'; mottle(x, w, h, 90, ['#6a3a16', '#d9b27a', '#a56a30'], 8, 30, 0.45); x.filter = 'none'; mottle(x, w, h * 0.45, 2200, ['#f0e2c4', '#e2cba0'], 0.4, 1.8, 0.7); mottle(x, w, h, 1500, ['#4a2810', '#7a4a20'], 0.4, 1.8, 0.5); }) });
  m.fig = std({ roughness: 0.7, map: fruit('#4a2a40', ['#2c1830', '#6e4456', '#7d6a3a']) });
  m.date = std({ roughness: 0.45, map: fruit('#5a2c12', ['#3a1a0a', '#8a4a1c', '#a8642a']) });
  m.pomegranate = std({ roughness: 0.55, map: fruit('#84382a', ['#642020', '#b07a4c', '#9c5038']) });
  m.melon = std({ roughness: 0.6, map: paint(512, 256, (x, w, h) => { x.fillStyle = '#7d8f4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { const X = (i + 0.5) * w / 12; for (let y = 0; y < h; y += 3) { x.fillStyle = art() < 0.5 ? '#3d5524' : '#4c6630'; const k = 9 + Math.sin(y * 0.16 + i) * 4 + art() * 5; x.globalAlpha = 0.75; x.fillRect(X - k / 2 + Math.sin(y * 0.09 + i * 2) * 4, y, k, 4); } } x.globalAlpha = 1; mottle(x, w, h, 800, ['#a9b070', '#55682f'], 0.5, 2, 0.4); }) });
  m.onion = std({ roughness: 0.5, map: paint(256, 256, (x, w, h) => { x.fillStyle = '#c79a62'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.globalAlpha = 0.35; x.strokeStyle = ['#8a5a2c', '#ead0a0', '#a8683a'][i % 3]; x.lineWidth = 0.6 + art() * 1.8; const X = art() * w; x.beginPath(); x.moveTo(X, 0); x.lineTo(X + (art() - 0.5) * 8, h); x.stroke(); } x.globalAlpha = 1; }) });
  m.leaf = std({ roughness: 0.75, side: THREE.DoubleSide, map: paint(64, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f7a34'); g.addColorStop(0.7, '#6f8c40'); g.addColorStop(1, '#cfcf9c'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { x.globalAlpha = 0.3; x.fillStyle = i % 2 ? '#3f5a20' : '#9ab060'; x.fillRect(i * 4.6, 0, 1.4, h); } }) });
  // peixe: dorso escuro, barriga clara e as escamas em fileira
  m.fish = std({ roughness: 0.38, metalness: 0.15, side: THREE.DoubleSide, map: paint(512, 256, (x, w, h) => {
    for (let i = 0; i < w; i++) { const k = 0.5 + 0.5 * Math.sin((i / w) * PI * 2); x.fillStyle = `rgb(${84 + k * 112},${82 + k * 106},${70 + k * 92})`; x.fillRect(i, 0, 1, h); }
    for (let j = 0; j < 40; j++) for (let i = 0; i < 64; i++) { x.globalAlpha = 0.32; x.strokeStyle = '#3a3a30'; x.lineWidth = 0.8; x.beginPath(); x.arc((i + (j % 2) / 2) * 8, j * 6.4, 4.4, 0, PI); x.stroke(); } x.globalAlpha = 1; mottle(x, w, h, 300, ['#f2efe0', '#5a5a48'], 0.5, 2.4, 0.3); }) });
  const powder = (c, d) => std({ roughness: 1, map: fruit(c, d, 4200) });
  m.spices = [powder('#8f3f1e', ['#6a2a12', '#b0602e']), powder('#b98a30', ['#94681c', '#d6ac54']), powder('#a5805a', ['#7c5a3a', '#cdb08a']), powder('#5e6636', ['#434a24', '#83895a'])];
  m.grain = powder('#b99652', ['#8a6a30', '#dcc080']);
  // linho em rolo e dobrado: os fios e, na ponta, as voltas do pano
  const cloth = (c, a) => std({ roughness: 1, map: paint(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 256; i += 2) { x.globalAlpha = 0.02 + art() * 0.05; x.fillStyle = (i >> 1) % 2 ? '#3a2a18' : '#fff8e8'; x.fillRect(i, 0, 1, h); x.fillRect(0, i, w, 1); } x.globalAlpha = 1; x.filter = 'blur(9px)'; mottle(x, w, h, 26, [a, '#fff4dc'], 14, 40, 0.16); }) });
  m.cloths = [cloth('#d8cbb0', '#a08a64'), cloth('#c3ae86', '#8a7048'), cloth('#566a80', '#384a60'), cloth('#85483a', '#5e2c20'), cloth('#b08a3e', '#7a5a22')];
  m.rollEnd = std({ roughness: 1, map: paint(256, 256, (x) => { x.fillStyle = '#b8a888'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#5c4a30'; x.lineWidth = 2.2; x.beginPath(); for (let a = 0; a < 80; a += 0.1) x.lineTo(128 + Math.cos(a) * a * 1.55 * (1 + art() * 0.02), 128 + Math.sin(a) * a * 1.55); x.stroke(); }) });
  m.weave = std({ roughness: 1, color: new THREE.Color(1.35, 1.3, 1.2), map: weave(), side: THREE.DoubleSide });
  m.mat = matting(); m.pole = std({ roughness: 0.9, map: paint(256, 512, (x, w, h) => { x.fillStyle = '#7a5c3c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { x.globalAlpha = 0.28; x.strokeStyle = ['#4a3220', '#a98a60', '#5c4028'][i % 3]; x.lineWidth = 0.6 + art() * 2.2; const X = art() * w, y = art() * h; x.beginPath(); x.moveTo(X, y); x.bezierCurveTo(X + 3, y + 40, X - 3, y + 80, X + (art() - 0.5) * 8, y + 70 + art() * 120); x.stroke(); } x.globalAlpha = 0.6; for (let i = 0; i < 5; i++) { x.fillStyle = '#382414'; x.beginPath(); x.ellipse(art() * w, art() * h, 5 + art() * 6, 9 + art() * 9, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }) });
  m.mat.userData.uv = { s: 1.3 };
  M.wood.color.setRGB(2.1, 1.62, 0.92); // (a foto da tábua é quase preta; a madeira do Egito é clara e seca)
  M.terracotta.map = clay(); M.terracotta.normalMap = null; M.terracotta.userData.uv = { s: 1.2 }; M.terracotta.needsUpdate = true;
  m.clay = M.terracotta; m.papyrus = fruitMat('#d2bf8c', ['#a88e58', '#efe2b8']);
  for (const k in m) for (const q of [m[k]].flat()) q.userData.noBack = true; // (as formas já têm o lado de dentro: o avesso automático dobrava a conta)
  for (const q of [m.fig, m.date, m.pomegranate, m.grain, m.leaf, m.onion, ...m.spices]) q.userData.noShadow = true; // (miudeza dentro do cesto: a sombra é a do cesto)
  M.goods = m; M.reed = m.mat; M.esteira = m.mat; M.bread = m.bread; M.fish = m.fish;
  return M;
}
// esteira de junco: hastes finas, cada uma de um tom, presas por cordões
function matting() {
  const S = 1024, nor = document.createElement('canvas'); nor.width = nor.height = S; const b = nor.getContext('2d');
  const map = paint(S, S, (x) => {
    const n = 64, w = S / n;
    for (let i = 0; i < n; i++) { let l = 0.75 + art() * 0.35; for (let y = 0; y < S; y += 32) { l += (art() - 0.5) * 0.08; const g = x.createLinearGradient(i * w, 0, (i + 1) * w, 0); const c = (k) => `rgb(${168 * l * k},${136 * l * k},${84 * l * k})`; g.addColorStop(0, c(0.42)); g.addColorStop(0.35, c(1.05)); g.addColorStop(0.75, c(0.85)); g.addColorStop(1, c(0.35)); x.fillStyle = g; x.fillRect(i * w, y, w + 0.5, 33); } 
      const g = b.createLinearGradient(i * w, 0, (i + 1) * w, 0); g.addColorStop(0, 'rgb(40,128,200)'); g.addColorStop(0.5, 'rgb(128,128,255)'); g.addColorStop(1, 'rgb(216,128,200)'); b.fillStyle = g; b.fillRect(i * w, 0, w + 0.5, S); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) { const y = j * 128 + 60 + (i % 2) * 5; x.fillStyle = i % 2 ? '#4a3318' : '#8f7444'; x.fillRect(i * w, y, w, 6); b.fillStyle = 'rgb(128,60,200)'; b.fillRect(i * w, y, w, 3); b.fillStyle = 'rgb(128,196,200)'; b.fillRect(i * w, y + 3, w, 3); }
    x.filter = 'blur(20px)'; mottle(x, S, S, 22, ['#6a4e28', '#d8bc84'], 40, 120, 0.18);
  });
  const n = new THREE.CanvasTexture(nor); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.anisotropy = 8;
  return std({ map, normalMap: n, roughness: 1, side: THREE.DoubleSide });
}

// ---- formas (feitas uma vez e copiadas)
const G = {}, once = (k, f) => (G[k] ||= f());
const smooth = (P, n, k = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(k), n);
// bola amassada: raio variando em ondas largas, nunca redonda de compasso
function lump(a, b, sy, amp, seed, f) {
  const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + amp * (Math.sin(x * 2.3 + seed) * Math.cos(z * 2.9 - seed * 2) + 0.5 * Math.sin(y * 5 + x * 3 + seed * 3)); x *= k; y *= k * sy; z *= k; if (f) [x, y, z] = f(x, y, z); p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
const loaf = (k) => once('pao' + k, () => lump(16, 10, 0.52, 0.06, k * 3 + 1, (x, y, z) => { const c = k % 2 ? Math.exp(-(x * x) * 60) * 0.1 : Math.exp(-((x + z) ** 2) * 50) * 0.07 + Math.exp(-((x - z) ** 2) * 50) * 0.07; return [x * (k === 2 ? 1.35 : 1), y < -0.2 ? -0.2 + (y + 0.2) * 0.2 : y - (y > 0.1 ? c : 0), z]; }));
const figG = () => once('figo', () => smooth([V(0, -1), V(0.5, -0.92), V(0.9, -0.4), V(0.86, 0.1), V(0.45, 0.68), V(0.16, 1.02), V(0.12, 1.25), V(0, 1.27)], 9, 8));
const dateG = () => once('tamara', () => lump(6, 5, 2.0, 0.05, 2));
const pomG = () => once('roma', () => mergeGeometries([lump(12, 9, 0.93, 0.05, 4), smooth([V(0.2, 0.8), V(0.17, 1.05), V(0.34, 1.32), V(0.26, 1.3), V(0.12, 1.02)], 8, 5)]));
const melonG = () => once('melao', () => lump(24, 16, 0.92, 0.025, 6, (x, y, z) => { const a = Math.atan2(z, x), k = 1 + 0.02 * Math.cos(a * 12); return [x * k * 1.15, y, z * k]; }));
const onionG = () => once('cebola', () => smooth([V(0, -0.86), V(0.2, -0.84), V(0.8, -0.5), V(1, 0), V(0.75, 0.5), V(0.25, 0.85), V(0.12, 1.3), V(0.09, 1.7), V(0, 1.72)], 10, 10));
// peixe: corpo em fuso achatado, cauda e barbatanas (cabeça em +x)
const fishG = () => once('peixe', () => {
  const L = [], n = 14, r = 10, P = [], U = [], I = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = 0.5 - t * 0.82, h = 0.155 * Math.pow(Math.sin(Math.min(1, t * 0.93 + 0.035) * PI), 0.72) * (1 - 0.25 * t) + 0.012; for (let j = 0; j <= r; j++) { const a = (j / r) * PI * 2; P.push(x, Math.sin(a) * h, Math.cos(a) * h * 0.42); U.push(j / r, t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) { const a = i * (r + 1) + j, b = a + r + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); L.push(g.toNonIndexed());
  const fin = (pts) => { const s = new THREE.Shape(pts.map(([x, y]) => V(x, y))), f = new THREE.ShapeGeometry(s); const u = f.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.85, 0.5 + u.getY(i) * 0.5); L.push(f.toNonIndexed()); };
  fin([[-0.3, 0.02], [-0.5, 0.14], [-0.46, 0], [-0.5, -0.14], [-0.3, -0.02]]); fin([[0.16, 0.13], [0.02, 0.215], [-0.2, 0.11], [-0.2, 0.07]]); fin([[0.1, -0.13], [0, -0.19], [-0.06, -0.12]]);
  return mergeGeometries(L);
});
const heapG = () => once('monte', () => { const g = smooth([V(0, 1), V(0.16, 0.9), V(0.5, 0.5), V(0.86, 0.1), V(1, 0)], 22, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) + r * 0.05 * Math.sin(a * 5 + r * 9) + 0.02 * Math.sin(a * 13)); } g.computeVertexNormals(); return flipUp(g); });
// (torno feito de cima para baixo sai do avesso)
function flipUp(g) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } g.computeVertexNormals(); return g; }
const basketG = () => once('cesto', () => { // fundo, parede bojuda, beirada enrolada e o lado de dentro
  const g = smooth([V(0.01, 0), V(0.7, 0.01), V(0.82, 0.08), V(0.95, 0.5), V(1.0, 0.92), V(1.05, 1.0), V(1.0, 1.05), V(0.94, 0.98), V(0.88, 0.5), V(0.72, 0.16), V(0.01, 0.12)], 26, 22), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i) * 0.8); return g; });
const poleG = (h) => once('pau' + h, () => { const g = new THREE.CylinderGeometry(0.052, 0.075, h, 8, 6), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y / h + 0.5, k = 1 + 0.07 * Math.sin(y * 9) + 0.05 * Math.sin(y * 21); p.setXYZ(i, p.getX(i) * k + 0.05 * Math.sin(t * PI), y, p.getZ(i) * k + 0.03 * Math.sin(t * PI * 2)); } for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * h / 1.4); g.computeVertexNormals(); return g; });
const JARS = [ // ânfora de alças sem alça, pote bojudo, jarro de cerveja, garrafa
  [V(0, 0), V(0.09, 0.01), V(0.2, 0.14), V(0.3, 0.36), V(0.3, 0.5), V(0.2, 0.64), V(0.115, 0.7), V(0.11, 0.75), V(0.15, 0.8), V(0.13, 0.8), V(0.09, 0.74), V(0.09, 0.6)],
  [V(0, 0), V(0.13, 0.01), V(0.27, 0.12), V(0.33, 0.3), V(0.28, 0.48), V(0.17, 0.57), V(0.16, 0.61), V(0.21, 0.66), V(0.19, 0.665), V(0.14, 0.61), V(0.13, 0.5)],
  [V(0, 0), V(0.06, 0.01), V(0.15, 0.1), V(0.23, 0.34), V(0.25, 0.56), V(0.18, 0.7), V(0.13, 0.74), V(0.13, 0.79), V(0.16, 0.82), V(0.14, 0.82), V(0.105, 0.77), V(0.1, 0.66)]];
const jarG = (k, near = true) => once('jarro' + k + near, () => { const g = near ? smooth(JARS[k], 24, 26) : smooth(JARS[k], 14, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = 1 + 0.008 * Math.sin(y * 95) + 0.012 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) + y * 4); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } g.computeVertexNormals(); return g; }); // (as voltas do torno marcadas no barro)
export const SHAPES = { smooth, loaf, figG, dateG, pomG, melonG, onionG, fishG, heapG, basketG, poleG, jarG }; // (usadas também no mercado de Roma)
let jarN = 0;
export function jarFine(B, M, x, y, z, s = 1, near = true) { const k = jarN++; B.geo(jarG(k % 3, near), M.terracotta, x, y, z, { s, ry: k * 1.7 }); }

// ---- a barraca
export function stallFine(B, M, x, y, z, type, seed) {
  const T = M.goods, R = mulberry32(seed * 131 + 7), rr = (a, b) => a + R() * (b - a), L = { uv: false }, top = y + 0.93;
  const put = (g, m, px, py, pz, s, o = {}) => B.geo(g, m, px, py, pz, { uv: false, s, ry: R() * 6.28, ...o });
  for (const [dx, dz, h] of [[-1.6, -1.2, 2.95], [1.6, -1.2, 2.95], [-1.6, 1.4, 2.55], [1.6, 1.4, 2.55]]) B.geo(poleG(h), T.pole, x + dx, y + h / 2 - 0.02, z + dz, { uv: false, ry: R() * 6 });
  { // a esteira do teto, cedendo entre as varas e com a beirada torta
    const g = new THREE.BoxGeometry(3.8, 0.035, 3.2, 24, 1, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i); p.setY(i, p.getY(i) - 0.07 * Math.abs(Math.sin((a + 1.6) / 0.8 * PI)) * (0.5 + 0.5 * Math.sin(a * 3 + seed)) - 0.1 * Math.pow(Math.abs(b) / 1.6, 4) * (1 + Math.sin(a * 5 + seed) * 0.5)); if (Math.abs(b) > 1.59) p.setZ(i, b + 0.06 * Math.sin(a * 11 + seed) * Math.sign(b)); }
    g.computeVertexNormals(); B.geo(g, T.mat, x, y + 2.71, z + 0.1, { rx: 0.14 }); }
  for (let i = 0; i < 5; i++) B.geo(poleG(3.3), T.pole, x - 1.6 + i * 0.8, y + 2.79, z + 0.1, { rx: PI / 2 + 0.14, uv: false, sx: 0.55, sz: 0.55 });
  for (const dz of [-1.2, 1.4]) B.geo(poleG(3.3), T.pole, x, y + (dz > 0 ? 2.5 : 2.87), z + dz, { rz: PI / 2, uv: false, sx: 0.7, sz: 0.7, sy: 1.04 });
  B.box(T.mat, 2.6, 0.025, 1.6, x + (seed % 2 ? 1.2 : -1.2), y + 0.01, z - 1.6, { ry: (seed % 3) * 0.2 });
  // balcão: tábuas em cima, esteira na frente e atrás, travessa embaixo
  for (let k = 0; k < 4; k++) B.box(M.wood, 3.1 + rr(-0.06, 0.06), 0.05, 0.315, x + rr(-0.02, 0.02), y + 0.875, z + 0.3 - 0.49 + k * 0.327, { noGround: true });
  B.box(T.mat, 2.98, 0.87, 1.2, x, y, z + 0.3);
  for (const dx of [-1.48, 1.48]) for (const dz of [-0.3, 0.9]) B.geo(poleG(0.95), T.pole, x + dx, y + 0.43, z + dz, L);
  // cheio: um cesto com o que se vende dentro, amontoado
  const filled = (px, py, pz, r, h, n, fill, item) => { B.geo(basketG(), T.weave, px, py, pz, { uv: false, sx: r, sy: h, sz: r, ry: R() * 6 }); if (fill) B.geo(heapG(), fill, px, py + h * 0.62, pz, { uv: false, sx: r * 0.93, sy: h * 0.7, sz: r * 0.93 }); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4, d = r * 0.8 * Math.sqrt(t); item(px + Math.cos(a) * d, py + h * (0.86 + 0.5 * (1 - t)), pz + Math.sin(a) * d); } };
  const grain = (px, py, pz, r, h, m) => { B.geo(basketG(), T.weave, px, py, pz, { uv: false, sx: r, sy: h, sz: r, ry: R() * 6 }); B.geo(heapG(), m, px, py + h * 0.72, pz, { uv: false, sx: r * 0.93, sy: h * 0.75, sz: r * 0.93, ry: R() * 6 }); };
  for (let i = 0; i < 2; i++) grain(x + (seed % 2 ? 0.6 : -0.6) + i * 0.75, y, z - 1.9, 0.31, 0.3, i ? T.grain : T.spices[2]);
  const rows = (n, m, dx0, f) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) f(x + dx0 + i * ((-dx0 * 2) / (n - 1)) + rr(-0.03, 0.03), z + 0.3 + (m === 1 ? 0 : -0.4 + j * (0.8 / (m - 1))) + rr(-0.03, 0.03), i, j); };
  switch (type) {
    case 'bread':
      rows(7, 3, -1.25, (a, b, i, j) => { const s = rr(0.15, 0.175); put(loaf((i + j * 2) % 3), T.bread, a, top + s * 0.22, b, s); if (j === 1 && i % 2) put(loaf(i % 3), T.bread, a + 0.12, top + s * 0.85, b + 0.1, s * 0.95, { rx: rr(-0.15, 0.15) }); });
      { const g = smooth([V(0.82, 0), V(0.84, 0.3), V(0.78, 0.8), V(0.62, 1.2), V(0.5, 1.34), V(0.42, 1.32), V(0.5, 1.1)], 28, 24); B.geo(g, M.terracotta, x - 2.6, y, z + 1.4); B.box(M.dark, 0.34, 0.3, 0.06, x - 2.6, y + 0.12, z + 0.6, L); } break;
    case 'fruit':
      filled(x - 1.05, top, z + 0.3, 0.36, 0.2, 64, T.fig, (a, b, c) => put(figG(), T.fig, a, b, c, rr(0.034, 0.042), { rx: rr(-1, 1), rz: rr(-1, 1) }));
      filled(x - 0.22, top, z + 0.3, 0.36, 0.2, 170, T.date, (a, b, c) => put(dateG(), T.date, a, b - 0.02, c, rr(0.016, 0.02), { rx: rr(-1.5, 1.5), rz: rr(-1.5, 1.5) }));
      filled(x + 0.62, top, z + 0.3, 0.36, 0.2, 30, T.pomegranate, (a, b, c) => put(pomG(), T.pomegranate, a, b, c, rr(0.055, 0.066), { rx: rr(-1, 1), rz: rr(-1, 1) }));
      for (const [a, b] of [[1.22, 0.02], [1.25, 0.55]]) put(melonG(), T.melon, x + a, top + 0.14, z + b, 0.155, { rz: 0.1 }); for (let i = 0; i < 3; i++) put(melonG(), T.melon, x + 2.2 + (i % 2) * 0.36, y + 0.16, z + 0.2 + i * 0.36, 0.175); break;
    case 'pottery': rows(5, 1, -1.2, (a, b) => jarFine(B, M, a, top, b, rr(0.5, 0.8))); for (let i = 0; i < 4; i++) jarFine(B, M, x - 1.3 + i * 0.8, y, z - 1.3, 1.1); break;
    case 'fish':
      B.box(T.mat, 2.7, 0.012, 1.1, x, top, z + 0.3, { noGround: true }); rows(12, 2, -1.2, (a, b, i, j) => put(fishG(), T.fish, a, top + 0.045 + (i % 2) * 0.02, b, rr(0.5, 0.64), { rx: PI / 2 + rr(-0.08, 0.08), ry: 0, rz: 1.35 + rr(-0.25, 0.25) + (j ? 0.2 : 0) }));
      for (let i = 0; i < 6; i++) put(fishG(), T.fish, x - 1.4 + i * 0.55, y + 2.13, z - 1.2, 0.5, { rz: -PI / 2, ry: 0, order: 0 });
      B.geo(poleG(3.6), T.pole, x - 0.03, y + 2.42, z - 1.2, { rz: PI / 2, uv: false, sx: 0.5, sz: 0.5 }); for (const dx of [-1.8, 1.75]) B.geo(poleG(2.5), T.pole, x + dx, y + 1.22, z - 1.2, L); break;
    case 'linen':
      for (let i = 0; i < 4; i++) { const r = 0.12, c = T.cloths[[0, 2, 1, 3][i]], px = x - 1.25 + i * 0.29, g = new THREE.CylinderGeometry(r, r, 1.05, 24, 6, true), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const w = 1 + 0.03 * Math.sin(p.getY(k) * 9 + i) + 0.03 * Math.sin(Math.atan2(p.getZ(k), p.getX(k)) * 2 + i); p.setX(k, p.getX(k) * w); p.setZ(k, p.getZ(k) * w); } g.computeVertexNormals(); B.geo(g, c, px, top + r, z + 0.3, { rx: PI / 2, uv: false }); for (const sd of [-1, 1]) { const e = new THREE.CircleGeometry(r * 1.0, 24); B.geo(e, T.rollEnd, px, top + r, z + 0.3 + sd * 0.523, { ry: sd > 0 ? 0 : PI, uv: false }); } }
      for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(0.46, 0.05, 0.62, 6, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 0.23, b = p.getZ(i) / 0.31, e = Math.max(Math.abs(a), Math.abs(b)); p.setY(i, p.getY(i) * (1 - 0.45 * Math.pow(e, 8)) + 0.006 * Math.sin(a * 4 + k * 2) * Math.cos(b * 3 + s)); } g.computeVertexNormals(); B.geo(g, T.cloths[(s * 2 + (k >> 1)) % 5], x + 0.15 + s * 0.52 + rr(-0.012, 0.012), top + 0.025 + k * 0.047, z + 0.3 + rr(-0.015, 0.015), { uv: false, ry: rr(-0.05, 0.05) }); } break;
    case 'spice': for (let i = 0; i < 4; i++) grain(x - 1.12 + i * 0.75, top, z + 0.12, 0.3, 0.2, T.spices[i]); for (let i = 0; i < 5; i++) jarFine(B, M, x - 1.2 + i * 0.6, top, z + 0.72, 0.28); break;
    case 'beer': rows(6, 1, -1.2, (a, b) => jarFine(B, M, a, top, b, 0.6)); for (let i = 0; i < 3; i++) jarFine(B, M, x + 2.4, y, z - 1 + i * 0.8, 1.2); break;
    case 'onion': rows(4, 2, -1.1, (a, b) => { for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * 0.085, s = rr(0.038, 0.048); put(onionG(), T.onion, a + u, top + 0.045 + (i > 2 ? 0.07 : 0), b - 0.1 + (i > 2 ? 0.03 : 0), s, { rx: PI / 2 + rr(-0.15, 0.15), ry: 0, rz: rr(-0.2, 0.2) });
      const lf = new THREE.PlaneGeometry(0.022, 0.36, 2, 6), p = lf.attributes.position; for (let q = 0; q < p.count; q++) { const t = p.getY(q) / 0.36 + 0.5; p.setZ(q, Math.sin(t * 2.6) * 0.035 - Math.abs(p.getX(q)) * 0.6); p.setX(q, p.getX(q) * (1.1 - t) + u * t * 0.8); } lf.computeVertexNormals(); B.geo(lf, T.leaf, a + u, top + 0.05 + (i > 2 ? 0.06 : 0), b + 0.14, { uv: false, rx: PI / 2 }); } }); break;
  }
}

// ---- a carga do jumento: manta dobrada no lombo e dois cestos amarrados por cordas
export function saddlebags(holder, T) {
  const add = (g, m, x, y, z, r = [0, 0, 0], k = [1, 1, 1]) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...k); holder.add(o); };
  const arc = (w, rad, t) => { const g = new THREE.CylinderGeometry(rad, rad, w, 30, 6, true, -1.75, 3.5), p = g.attributes.position; g.rotateX(PI / 2); g.rotateZ(PI); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), k = 1 + t * Math.sin(p.getZ(i) * 30 + a * 9); p.setXYZ(i, a * k, b * k, p.getZ(i)); } g.computeVertexNormals(); return g; };
  const two = (m) => { const c = m.clone(); c.side = THREE.DoubleSide; return c; };
  add(once('manta', () => arc(0.56, 0.262, 0.012)), (T.blanket ||= two(T.cloths[3])), 0, 0.8, 0.02); add(once('manta2', () => arc(0.4, 0.275, 0.01)), (T.blanket2 ||= two(T.cloths[1])), 0, 0.8, 0.02);
  for (const s of [-1, 1]) { add(basketG(), T.weave, s * 0.4, 0.6, 0.02, [0, s, -s * 0.06], [0.155, 0.36, 0.2]); add(heapG(), T.grain, s * 0.4, 0.88, 0.02, [0, 0, -s * 0.06], [0.145, 0.1, 0.185]);
    for (const z of [-0.1, 0.14]) { const c = new THREE.CatmullRomCurve3([[0, 1.085, z], [s * 0.16, 1.055, z], [s * 0.28, 0.98, z], [s * 0.37, 0.94, z * 0.9], [s * 0.5, 0.9, z * 0.7], [s * 0.56, 0.75, z * 0.6]].map((v) => new THREE.Vector3(...v))); add(once('corda' + s + z, () => new THREE.TubeGeometry(c, 20, 0.009, 7)), T.mat, 0, 0, 0); } }
}

// ---- as coisas que se pegam na mão (items.js), com as mesmas formas e cores das barracas
export function itemFine(type, M) {
  const T = M, L = [], add = (g, m, x, y, z, s, r = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(...r); if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s); o.castShadow = true; L.push(o); };
  const few = (n, r, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4, d = r * Math.sqrt((i + 0.3) / n); f(Math.cos(a) * d, Math.sin(a) * d, i); } };
  switch (type) {
    case 'cerveja': add(jarG(2), T.clay, 0, 0, 0, 0.52); add(once('tampa', () => lump(18, 10, 0.5, 0.06, 5)), T.grain, 0, 0.425, 0, 0.075); break;
    case 'agua': add(jarG(1), (T.paleClay ||= (() => { const m = T.clay.clone(); m.color.setRGB(1.5, 1.45, 1.35); return m; })()), 0, 0, 0, 0.6); break;
    case 'pao': add(loaf(2), T.bread, 0, 0.026, 0, 0.11); break;
    case 'figo': few(4, 0.06, (x, z, i) => add(figG(), T.fig, i < 3 ? x : 0, i < 3 ? 0.035 : 0.085, i < 3 ? z : 0, 0.036, [i * 0.5, i, 0.3])); break;
    case 'roma': add(pomG(), T.pomegranate, 0, 0.062, 0, 0.066, [0.15, 0, 0.1]); break;
    case 'tamaras': add(basketG(), T.weave, 0, 0, 0, [0.125, 0.085, 0.125]); add(heapG(), T.date, 0, 0.05, 0, [0.11, 0.05, 0.11]); few(26, 0.095, (x, z, i) => add(dateG(), T.date, x, 0.1 - Math.hypot(x, z) * 0.25, z, 0.014, [1.3 + i, i, i * 2])); break;
    case 'peixe': add(fishG(), T.fish, 0, 0.03, 0, 0.46, [PI / 2, 0, PI / 2]); break;
    case 'papiro': add(once('rolo', () => new THREE.CylinderGeometry(0.032, 0.032, 0.28, 22, 1, true)), T.papyrus, 0, 0.034, 0, 1, [0, 0, PI / 2]); for (const s of [-1, 1]) add(once('rolof', () => new THREE.CircleGeometry(0.032, 22)), T.rollEnd, s * 0.139, 0.034, 0, 1, [0, s * PI / 2, 0]); break;
    case 'cebola': for (let i = 0; i < 3; i++) add(onionG(), T.onion, i * 0.085 - 0.085, 0.04, 0, 0.044, [1.35, 0, (i - 1) * 0.25]); break;
    default: return null;
  }
  return L;
}

// ---- sicômoro: tronco de várias pernas, galhos que se dividem e a copa larga feita de muitos raminhos, cada um com a luz
// do lado em que está (o jardim do palácio tinha umas "couves" verdes)
export function sycamoreFine(bark) {
  const R = mulberry32(77), rr = (a, b) => a + R() * (b - a), W = [], F = [], v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const limb = (pts, r0, r1) => { const c = new THREE.CatmullRomCurve3(pts), n = 12, m = 10, g = new THREE.TubeGeometry(c, n, 1, m), p = g.attributes.position, u = g.attributes.uv, len = c.getLength(), q = v3(0, 0, 0);
    for (let i = 0; i <= n; i++) { const t = i / n, o = c.getPointAt(t), r = r0 + (r1 - r0) * t; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r * (1 + 0.1 * Math.sin(j * 1.9 + t * 7))).add(o); p.setXYZ(k, q.x, q.y, q.z); u.setXY(k, (j / m) * Math.max(1, Math.round(r * 7)), t * len / 1.1); } } g.computeVertexNormals(); W.push(g); };
  const tips = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + rr(-0.3, 0.3), d = v3(Math.cos(a), 0, Math.sin(a)); limb([d.clone().multiplyScalar(0.75).setY(-0.3), d.clone().multiplyScalar(0.34).setY(0.25), d.clone().multiplyScalar(0.16).setY(1.1), v3(0, 2.2, 0)], 0.16, 0.2); } // raízes e o tronco em gomos
  limb([v3(0, -0.2, 0), v3(0.05, 1, 0.03), v3(0, 2.1, 0), v3(0.02, 2.6, 0)], 0.36, 0.28);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + rr(-0.2, 0.2), l = rr(1.5, 2.5), h = rr(3.5, 4.6), e = v3(Math.cos(a) * l, h, Math.sin(a) * l), m = v3(Math.cos(a + 0.2) * l * 0.42, 2.9 + R() * 0.3, Math.sin(a + 0.2) * l * 0.42); limb([v3(0, 2.0, 0), m, e], 0.19, 0.07); tips.push(e);
    for (let k = 0; k < 2; k++) { const b = a + (k ? 0.5 : -0.5) + rr(-0.2, 0.2), f = v3(m.x + Math.cos(b) * rr(1.2, 2.2), m.y + rr(0.4, 1.6), m.z + Math.sin(b) * rr(1.2, 2.2)); limb([m, m.clone().lerp(f, 0.5).add(v3(0, 0.18, 0)), f], 0.08, 0.03); tips.push(f); } }
  tips.push(v3(0, 5.0, 0), v3(0.7, 4.9, 0.5), v3(-0.6, 4.8, -0.4));
  const C = v3(0, 3.3, 0), n = v3(0, 0, 0), M4 = new THREE.Matrix4();
  for (const t of tips) for (let k = 0; k < 34; k++) { // raminhos em volta de cada ponta, caindo um pouco para fora
    const d = v3(rr(-1, 1), rr(-0.75, 1), rr(-1, 1)).normalize().multiplyScalar(rr(0.35, 1.0)), o = t.clone().add(d.clone().multiply(v3(1, 0.62, 1))), s = rr(0.55, 0.85), g = new THREE.PlaneGeometry(s, s, 1, 1);
    g.translate(0, s * 0.35, 0); g.applyMatrix4(M4.makeRotationFromEuler(new THREE.Euler(rr(-1.9, -0.3), rr(0, 6.28), rr(-0.5, 0.5), 'YXZ'))); g.translate(o.x, o.y, o.z);
    const p = g.attributes.position, N = g.attributes.normal, c = new Float32Array(12), dark = 0.42 + 0.58 * Math.min(1, Math.max(0, (o.distanceTo(v3(C.x, C.y, C.z)) - 0.6) / 1.9)) * (0.6 + 0.4 * Math.min(1, Math.max(0, d.y + 0.9)));
    for (let i = 0; i < 4; i++) { n.fromBufferAttribute(p, i).sub(t).multiplyScalar(0.8).add(n.clone().fromBufferAttribute(p, i).sub(C).multiplyScalar(0.35)).normalize(); N.setXYZ(i, n.x, n.y, n.z); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = dark; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); F.push(g); }
  const map = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    for (let b = 0; b < 9; b++) { const a = -PI / 2 + (b - 4) * 0.27 + rr(-0.08, 0.08), l = rr(250, 430), X = 256 + (b - 4) * 10, ex = X + Math.cos(a) * l, ey = 506 + Math.sin(a) * l; x.strokeStyle = '#5c4c30'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, 508); x.lineTo(ex, ey); x.stroke();
      for (let i = 2; i < 13; i++) for (const sd of [-1, 1]) { const t = i / 12, px = X + (ex - X) * t, py = 506 + (ey - 506) * t, s = rr(26, 42), li = 62 + R() * 46; x.save(); x.translate(px, py); x.rotate(a + sd * rr(0.5, 1.25)); // folha oval de ponta, com a nervura e um lado mais claro
        x.fillStyle = `rgb(${li * 0.92},${li * 1.1},${li * 0.46})`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 0.3, -s * 0.52, s * 0.85, -s * 0.42, s * 1.25, 0); x.bezierCurveTo(s * 0.85, s * 0.42, s * 0.3, s * 0.52, 0, 0); x.fill();
        x.fillStyle = 'rgba(225,230,150,0.2)'; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 0.3, -s * 0.52, s * 0.85, -s * 0.42, s * 1.25, 0); x.fill(); x.strokeStyle = 'rgba(215,215,150,0.45)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 1.15, 0); x.stroke(); x.restore(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const leafMat = std({ map, alphaTest: 0.4, side: THREE.DoubleSide, vertexColors: true, roughness: 0.7 });
  leafMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; leafMat.customProgramCacheKey = () => 'folha-sicomoro'; // (a luz vem da copa, não do avesso do cartão)
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F), woodMat: std({ map: bark.d, normalMap: bark.n, color: 0xb9a88e }), leafMat, leafDepth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.4 }) };
}
