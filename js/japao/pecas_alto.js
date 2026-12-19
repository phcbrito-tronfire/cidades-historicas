// Peças soltas do Japão no gráfico alto: a lanterna de pedra (kasuga-dōrō, com o chapéu sextavado de pontas enroladas),
// a lanterna de papel de aros de bambu, a corda trançada do santuário, as pedras arredondadas e o banco da casa de chá.
import * as THREE from 'three';
import { fbm, mulberry32 } from '../comum/util.js';
import { toTexture } from './textures.js';

const G = {}, once = (k, f) => (G[k] ||= f()), V = (x, y) => new THREE.Vector2(x, y);
export const merge = (list) => { // junta formas numa geometria só (sem índice; a uv fica em metros, quem mede é o material)
  const P = [], N = [], U = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
};
const facet = (g0) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); return g; };
const at = (g, x, y, z) => { g.translate(x, y, z); return g; };
const hex = (r0, r1, h, y) => at(facet(new THREE.CylinderGeometry(r1, r0, h, 6)), 0, y + h / 2, 0);

// ---- lanterna de pedra: 2,05 m de altura (a câmara do fogo tem as janelas vazadas de verdade)
const toroStone = () => once('toro', () => {
  const P = [hex(0.40, 0.40, 0.10, 0), hex(0.37, 0.34, 0.12, 0.10), facet(at(new THREE.LatheGeometry([V(0.34, 0), V(0.33, 0.05), V(0.25, 0.11), V(0.17, 0.13)], 12), 0, 0.22, 0))];
  P.push(new THREE.LatheGeometry([[0.165, 0.33], [0.155, 0.36], [0.15, 0.62], [0.152, 0.64], [0.185, 0.655], [0.195, 0.69], [0.185, 0.725], [0.152, 0.74], [0.15, 0.76], [0.15, 1.02], [0.17, 1.06]].map(([a, b]) => V(a, b)), 18)); // a haste com o anel
  P.push(facet(at(new THREE.LatheGeometry([V(0.16, 0), V(0.25, 0.04), V(0.33, 0.11), V(0.34, 0.13)], 12), 0, 1.05, 0)), hex(0.36, 0.36, 0.09, 1.18));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = new THREE.BoxGeometry(0.075, 0.30, 0.075); p.rotateY(-a); P.push(at(p, Math.cos(a) * 0.205, 1.42, Math.sin(a) * 0.205)); } // os montantes da câmara
  for (let i = 1; i < 6; i += 2) { const a = ((i + 0.5) / 6) * Math.PI * 2, p = new THREE.BoxGeometry(0.03, 0.30, 0.18); p.rotateY(-a); P.push(at(p, Math.cos(a) * 0.185, 1.42, Math.sin(a) * 0.185)); } // três lados fechados
  P.push(hex(0.25, 0.25, 0.04, 1.27), hex(0.25, 0.27, 0.05, 1.56));
  { // o chapéu: seis águas côncavas com a ponta de cada quina enrolada para cima
    const g = new THREE.CylinderGeometry(0.09, 0.50, 0.26, 24, 6, true), p = g.attributes.position;
    const shape = (i, under) => { const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + 0.13, t = y / 0.26, a = Math.atan2(z, x), q = Math.cos(Math.PI / 6) / Math.cos(((a + Math.PI * 4 + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6), rr = (0.10 + 0.41 * (1 - t) ** 0.8) * q, corner = Math.max(0, (q - 0.93) / 0.07); p.setXYZ(i, Math.cos(a) * rr, 1.63 + 0.24 * Math.pow(t, 1.35) + 0.055 * corner * (1 - t) ** 3 - (under ? 0.05 * (1 - t) : 0), Math.sin(a) * rr); };
    for (let i = 0; i < p.count; i++) shape(i); g.computeVertexNormals(); P.push(g);
    const lo = hex(0.30, 0.47, 0.03, 1.605); P.push(lo); const rim = new THREE.CylinderGeometry(0.5, 0.485, 0.05, 24, 1, true), r = rim.attributes.position; for (let i = 0; i < r.count; i++) { const x = r.getX(i), z = r.getZ(i), top = r.getY(i) > 0, a = Math.atan2(z, x), q = Math.cos(Math.PI / 6) / Math.cos(((a + Math.PI * 4 + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6), corner = Math.max(0, (q - 0.93) / 0.07), rr = (top ? 0.51 : 0.48) * q; r.setXYZ(i, Math.cos(a) * rr, (top ? 1.63 : 1.59) + 0.055 * corner, Math.sin(a) * rr); } rim.computeVertexNormals(); P.push(rim);
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2 + Math.PI / 6 * 0, c = new THREE.TorusGeometry(0.035, 0.022, 5, 9, 4.2); c.rotateY(-a); P.push(at(c, Math.cos(a + Math.PI / 6) * 0.50, 1.71, Math.sin(a + Math.PI / 6) * 0.50)); }
  }
  P.push(new THREE.LatheGeometry([[0.11, 1.86], [0.13, 1.88], [0.06, 1.90], [0.085, 1.93], [0.115, 1.98], [0.085, 2.04], [0.02, 2.09], [0, 2.10]].map(([a, b]) => V(a, b)), 14)); // a joia
  return merge(P);
});
export function toroFine(B, M, x, y, z, s, lit) {
  const ry = Math.abs(Math.sin(x * 3.1 + z * 1.7)) * 0.3; B.noBack = true; B.geo(toroStone(), M.stoneLight, x, y - 0.04, z, { s, ry, uv: false }); B.noBack = false; // (fechada por todos os lados: sem o avesso, que dobrava a malha)
  B.geo(once('papel', () => new THREE.CylinderGeometry(0.15, 0.15, 0.25, 6)), lit ? M.toroGlow : M.dark, x, y + 1.42 * s - 0.04, z, { s, ry, uv: false }); // o papel da janela: acende à noite
}

// ---- lanterna de papel (chōchin): aros de bambu, papel oleado com o nome da casa, argolas de laca
export function dressPieces(M) {
  const paper = (draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), R = mulberry32(31); x.fillStyle = '#efe0bb'; x.fillRect(0, 0, 512, 256);
    x.filter = 'blur(9px)'; for (let i = 0; i < 40; i++) { x.globalAlpha = 0.10; x.fillStyle = i % 2 ? '#b98f4e' : '#fff6dc'; x.beginPath(); x.ellipse(R() * 512, R() * 256, 20 + R() * 50, 10 + R() * 26, 0, 0, 7); x.fill(); } x.filter = 'none'; x.globalAlpha = 1;
    draw(x); for (let y = 4; y < 256; y += 11) { const g = x.createLinearGradient(0, y - 5, 0, y + 6); g.addColorStop(0, 'rgba(90,60,24,0)'); g.addColorStop(0.5, 'rgba(90,60,24,0.5)'); g.addColorStop(1, 'rgba(90,60,24,0)'); x.fillStyle = g; x.fillRect(0, y - 5, 512, 11); } return toTexture(c); };
  const name = (txt, col) => (x) => { x.fillStyle = col; x.font = 'bold 92px "Yu Mincho","MS Mincho",serif'; x.textAlign = 'center'; for (const cx of [128, 384]) [...txt].forEach((ch, i) => x.fillText(ch, cx, txt.length > 1 ? 112 + i * 92 : 162)); };
  const lamp = (txt, col) => { const t = paper(name(txt, col)); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffa040, emissiveMap: t, emissiveIntensity: 0.15, roughness: 0.85 }); };
  M.lantern = lamp('御宿', '#2a1c14'); M.lantern.name = 'lantern'; M.toroGlow = new THREE.MeshStandardMaterial({ color: 0xe6d6ae, emissive: 0xff9a3c, emissiveIntensity: 0.1, roughness: 0.9 });
  M.rock = M.boulder; M.toroParts = () => [[toroStone().clone().scale(0.9, 0.9, 0.9), M.stoneLight, 0, -0.03, 0]]; // (as lanternas que se acendem na missão do santuário)
}
export const chochinGeo = () => once('chochin', () => { const p = []; for (let i = 0; i <= 44; i++) { const t = i / 44, y = -0.30 + 0.60 * t, r = 0.225 * Math.pow(Math.max(0, 1 - Math.abs(2 * t - 1) ** 3.2), 0.5) * 0.45 + 0.125; p.push(V(r + 0.006 * Math.cos(t * Math.PI * 2 * 11), y)); } return new THREE.LatheGeometry(p, 22); });
export const chochinRing = () => once('argola', () => merge([at(new THREE.CylinderGeometry(0.125, 0.135, 0.05, 18), 0, 0.31, 0), at(new THREE.CylinderGeometry(0.135, 0.125, 0.05, 18), 0, -0.31, 0)]));

// ---- corda de palha trançada (shimenawa): três cordões torcidos, mais grossa no meio, com os fios caindo
export function ropeGeo(L, thick, sag) {
  const n = Math.max(24, Math.round(L * 16)), K = 18, pos = [], uv = [], ix = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = (t - 0.5) * L, y = -Math.sin(t * Math.PI) * sag, R = thick * (0.45 + 0.75 * Math.sin(t * Math.PI) ** 0.8), tw = (x / (thick * 5.2)) * Math.PI * 2;
    for (let j = 0; j <= K; j++) { const a = (j / K) * Math.PI * 2, r = R * (0.80 + 0.30 * Math.abs(Math.cos((a + tw) * 1.5))); pos.push(x, y + Math.sin(a) * r, Math.cos(a) * r); uv.push(j / K * R * 7 + x * 0.6, x * 1.2); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, b = a + 1, c = a + K + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// papel dobrado em raio (shide)
export const shideGeo = () => once('shide', () => { const s = []; [[0, 0.12, 0], [0.07, 0, 0.02], [0.0, -0.13, 0], [0.07, -0.26, 0.02]].forEach(([x, y, z], i) => { const g = new THREE.PlaneGeometry(0.11, 0.17); g.rotateZ(i % 2 ? -0.25 : 0.25); s.push(at(g, x, y, z)); }); return merge(s); });

// ---- rocha quebrada (paredão da cachoeira, pedras soltas): um sólido cortado por planos, com as faces um pouco gastas
export const cragGeo = (seed = 0) => once('rocha' + seed, () => {
  const R = mulberry32(700 + seed * 31), cuts = Array.from({ length: 15 }, () => { const n = new THREE.Vector3(R() * 2 - 1, (R() * 2 - 1) * 0.9, R() * 2 - 1).normalize(); return [n, 0.60 + R() * 0.30]; });
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1; for (const [n, d] of cuts) { const q = v.dot(n); if (q > 0.05) r = Math.min(r, d / q); }
    r *= 1 + (fbm(v.x * 2.6 + seed * 5 + v.y, v.z * 2.6 + v.y * 1.7, 4) - 0.5) * 0.20; p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
  g.computeVertexNormals(); const N = g.attributes.normal, key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, sum = new Map();
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || sum.set(k, new THREE.Vector3()).get(k); s.add(v.fromBufferAttribute(N, i)); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)); v.copy(s).normalize().lerp(new THREE.Vector3().fromBufferAttribute(N, i), 0.35).normalize(); N.setXYZ(i, v.x, v.y, v.z); } return g; });
// a pedra solta de cada lugar: no gráfico alto a rocha quebrada, nos outros o sólido de doze faces de sempre
export const looseRock = (M, r, i, detail = 0) => (M.fine ? cragGeo(i % 5).clone().scale(r * 1.12, r * 1.12, r * 1.12) : new THREE.DodecahedronGeometry(r, detail));

// ---- pedra arredondada pelo tempo (em vez do sólido de doze faces)
export const rockGeo = (seed = 0) => once('pedra' + seed, () => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + (fbm(x * 1.1 + seed * 7, y * 1.1 + z * 1.3 + seed, 3) - 0.5) * 0.75 + (fbm(x * 3.4 + seed, z * 3.4 + y * 2, 2) - 0.5) * 0.16; p.setXYZ(i, x * k, y * k * (y < 0 ? 0.8 : 1), z * k); }
  const q = new Map(), n = []; // (normais macias: o icosaedro vem com as faces soltas)
  g.computeVertexNormals(); const N = g.attributes.normal, key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < p.count; i++) { const k = key(i), v = q.get(k) || q.set(k, new THREE.Vector3()).get(k); v.add(n[i] = new THREE.Vector3(N.getX(i), N.getY(i), N.getZ(i))); } for (let i = 0; i < p.count; i++) { const v = q.get(key(i)), l = v.length() || 1; N.setXYZ(i, v.x / l, v.y / l, v.z / l); } return g; });
