// O que as pessoas detalhadas (gente.js) levam nas mãos, nas costas e na cabeça. Só no gráfico alto.
// place(osso, objeto, [x, y, z], [rx, ry, rz]): posição no espaço do modelo em pé, de braços abertos (metros).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y) => new THREE.Vector2(x, y), M = {}, G = {};
const mat = (k, color, o = {}) => (M[k] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }));
// perfil de torno com a curva macia
const lathe = (P, n) => new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(48), n);
const geo = (k, f) => (G[k] ||= f());
const wood = () => mat('madeira', 0x6a4a2c, { roughness: 0.75 }), bronze = () => mat('bronze', 0xa87038, { metalness: 0.9, roughness: 0.38 }), gold = () => mat('ouro', 0xe0a040, { metalness: 1, roughness: 0.3 });
const iron = () => mat('ferro', 0xa4a7aa, { metalness: 0.75, roughness: 0.42 }), steel = () => mat('aco', 0xc4c9ce, { metalness: 0.85, roughness: 0.26 }), brass = () => mat('latao', 0xb8913e, { metalness: 0.8, roughness: 0.4 });
const blue = () => mat('lapis', 0x1c3f86, { roughness: 0.35 });
const mesh = (g, m, x = 0, y = 0, z = 0, r) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); return o; };
// vara torneada à mão: um pouco torta e com a grossura variando
const pole = (len, r, y0) => geo(`vara${len},${r}`, () => { const g = new THREE.CylinderGeometry(r * 0.85, r, len, 9, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.1 * Math.sin(y * 23) * Math.sin(y * 7); p.setX(i, p.getX(i) * k + 0.006 * Math.sin(y * 4.1)); p.setZ(i, p.getZ(i) * k + 0.005 * Math.sin(y * 3.3 + 1)); } g.translate(0, y0 + len / 2, 0); g.computeVertexNormals(); return g; });
// lâmina chata com nervura no meio
function blade(pts, thick) {
  const n = pts.length, P = [], I = [];
  pts.forEach(([y, x0, x1]) => { const c = (x0 + x1) / 2; P.push(x0, y, 0, c, y, thick, x1, y, 0, c, y, -thick); });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); I.push(a, a + 4, b, b, a + 4, b + 4); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}

const MAKE = {
  spear: ({ handR }) => { handR.add(mesh(pole(1.95, 0.015, -0.45), wood()));
    handR.add(mesh(geo('lanca', () => blade([[0, -0.012, 0.012], [0.05, -0.016, 0.016], [0.08, -0.038, 0.038], [0.13, -0.036, 0.036], [0.22, -0.018, 0.018], [0.28, -0.001, 0.001]], 0.007)), bronze(), 0, 1.47, 0)); handR.add(mesh(geo('amarra', () => new THREE.CylinderGeometry(0.019, 0.018, 0.09, 8)), mat('couro', 0x4a2c18), 0, 1.45, 0)); },
  khopesh: ({ handR }) => { const g = new THREE.Group(); g.add(mesh(geo('punho', () => new THREE.CylinderGeometry(0.015, 0.018, 0.15, 10)), mat('couro', 0x4a2c18), 0, 0.02, 0));
    g.add(mesh(geo('khopesh', () => { const a = []; for (let i = 0; i <= 18; i++) { const t = i / 18, x = t < 0.35 ? 0 : 0.085 * Math.sin(((t - 0.35) / 0.65) * Math.PI), w = t < 0.35 ? 0.011 : 0.011 + 0.017 * Math.sin(Math.min(1, (t - 0.35) / 0.6) * Math.PI * 0.9); a.push([0.09 + t * 0.42, x - w, x + w]); } return blade(a, 0.004); }), bronze())); g.rotation.x = 1.8; handR.add(g); } /* (apontado para a frente, um pouco para baixo) */,
  staff: ({ handR }) => handR.add(mesh(pole(1.5, 0.016, -0.95), wood())),
  scroll: ({ handL }) => handL.add(mesh(geo('rolo', () => new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12)), mat('papiro', 0xd8c79a, { roughness: 0.95 }), 0, 0, 0.03, [0, 0, Math.PI / 2])),
  shield: ({ place }) => { const s = new THREE.Shape(); s.moveTo(-0.21, -0.36); s.lineTo(0.21, -0.36); s.quadraticCurveTo(0.235, 0, 0.215, 0.18); s.absarc(0, 0.18, 0.215, 0, Math.PI); s.quadraticCurveTo(-0.235, 0, -0.21, -0.36);
    const body = geo('escudo', () => { const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 18 }); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { u.setXY(i, p.getX(i) / 0.5 + 0.5, p.getY(i) / 0.8 + 0.5); p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * 0.6); } g.computeVertexNormals(); return g; });
    const g = new THREE.Group(); g.add(mesh(body, mat('couro_boi', 0xffffff, { map: hide(), roughness: 0.9 }))); g.add(mesh(geo('umbo', () => new THREE.SphereGeometry(0.035, 14, 8, 0, 7, 0, 1.5)), bronze(), 0, 0.16, 0.018, [Math.PI / 2, 0, 0])); place('Spine2', g, [0.02, 1.16, -0.2], [0.1, Math.PI, 0.1]); },
  flabellum: ({ handR }) => { handR.add(mesh(pole(2.2, 0.017, -0.45), wood())); handR.add(mesh(geo('botao', () => new THREE.CylinderGeometry(0.1, 0.022, 0.12, 14)), gold(), 0, 1.78, 0));
    const f = geo('plumas', () => { const L = []; for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25, p = new THREE.PlaneGeometry(0.15, 0.6, 2, 8), q = p.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k) / 0.6 + 0.5; q.setX(k, q.getX(k) * (0.35 + 0.75 * Math.sin(Math.min(1, y * 0.95 + 0.05) * 2.6))); q.setZ(k, 0.05 * y * y * (i % 2 ? 1 : -1)); } p.translate(0, 0.36, 0); p.rotateZ(-a); L.push(p); } const g = mergeGeometries(L); g.computeVertexNormals(); return g; });
    handR.add(mesh(f, mat('pluma', 0xf2ead8, { side: THREE.DoubleSide, roughness: 0.95 }), 0, 1.82, 0)); },
  crook: ({ handR, handL }) => { const rings = (n, h, r) => geo(`aneis${n}`, () => mergeGeometries(Array.from({ length: n }, (_, i) => new THREE.CylinderGeometry(r, r, h * 0.5, 10).translate(0, i * h, 0)))), rod = (n, h, r) => geo(`vareta${n}`, () => new THREE.CylinderGeometry(r * 0.94, r * 0.94, n * h, 10).translate(0, ((n - 1) * h) / 2, 0));
    handR.add(mesh(rod(8, 0.065, 0.015), blue(), 0, -0.1, 0), mesh(rings(8, 0.065, 0.015), gold(), 0, -0.1, 0)); handR.add(mesh(geo('gancho', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0], [0.004, 0.06], [0.05, 0.11], [0.1, 0.07], [0.1, 0.02], [0.125, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 24, 0.014, 8)), gold(), 0, 0.4, 0));
    handL.add(mesh(rod(6, 0.06, 0.014), blue(), 0, -0.08, 0), mesh(rings(6, 0.06, 0.014), gold(), 0, -0.08, 0)); const s = geo('mangual', () => { const L = []; for (let k = -1; k < 2; k++) for (let j = 0; j < 7; j++) L.push(new THREE.ConeGeometry(0.011, 0.034, 8).translate(0.02 + j * 0.016 + k * 0.004, 0.26 - j * 0.032, k * 0.024)); return mergeGeometries(L); }); handL.add(mesh(s, gold())); },
  basket: ({ place, top, mid }) => { const g = new THREE.Group(), w = mat('vime', 0xffffff, { map: weave(), roughness: 1, side: THREE.DoubleSide });
    g.add(mesh(geo('rodilha', () => new THREE.TorusGeometry(0.062, 0.02, 10, 28).rotateX(Math.PI / 2)), mat('pano', 0x9c8a68, { roughness: 1 }), 0, 0.005, 0)); g.add(mesh(geo('cesto', () => new THREE.LatheGeometry([V(0.0, 0.01), V(0.13, 0.015), V(0.17, 0.05), V(0.2, 0.12), V(0.21, 0.16), V(0.222, 0.165), V(0.215, 0.155)], 32)), w, 0, 0.02, 0));
    const fr = geo('paes', () => { const L = []; let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 0.15 * Math.sqrt((i + 0.4) / 13); L.push(new THREE.SphereGeometry(0.052, 12, 8).scale(1.15, 0.62, 0.95).rotateY(r() * 6).translate(Math.sin(a) * d, 0.165 + 0.02 * r() + 0.03 * (1 - d / 0.15), Math.cos(a) * d)); } return mergeGeometries(L); }); g.add(mesh(fr, mat('pao', 0xa87440, { roughness: 0.95 }))); place('Head', g, [0, top - 0.02, mid]); },
  jar: ({ place, top, mid }) => { const g = new THREE.Group(); g.add(mesh(geo('rodilha', () => new THREE.TorusGeometry(0.062, 0.02, 10, 28).rotateX(Math.PI / 2)), mat('pano', 0x9c8a68, { roughness: 1 }), 0, 0.005, 0));
    g.add(mesh(geo('jarro', () => lathe([V(0, 0), V(0.05, 0.008), V(0.1, 0.06), V(0.135, 0.14), V(0.138, 0.2), V(0.11, 0.27), V(0.066, 0.31), V(0.056, 0.335), V(0.07, 0.365), V(0.074, 0.372), V(0.06, 0.366), V(0.048, 0.33), V(0.05, 0.2)], 48)), mat('barro', 0xffffff, { map: clay(), roughness: 0.92, side: THREE.DoubleSide }), 0, 0.005, 0)); place('Head', g, [0, top - 0.02, mid]); },
};
// ---- Roma
// o scutum: tábua curva de madeira e couro, pintada, com a borda de latão e o umbo de ferro no meio; na mão esquerda
export function scutumBody(color = 0xa8261e) {
  const W = 0.66, H = 1.05, R = 0.62, a0 = W / 2 / R, g = new THREE.Group();
  const face = geo('scutum', () => { const q = new THREE.PlaneGeometry(1, 1, 22, 16), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) * 2, r = 0.07, ex = Math.max(0, Math.abs(u) - 1 + r / W * 2), ey = Math.max(0, Math.abs(v) - 1 + r / H * 2), t = u * a0 * (1 - ey * ey * 1.2), y = v * H / 2 * (1 - ex * ex * 0.5); p.setXYZ(i, Math.sin(t) * R, y, (Math.cos(t) - 1) * R); } q.computeVertexNormals(); return q; });
  g.add(mesh(face, mat('scutum' + color, 0xffffff, { map: shieldArt(color), roughness: 0.62 })));
  g.add(mesh(face, mat('scutum_dentro', 0x6a4a2c, { map: planks(), roughness: 0.9, side: THREE.BackSide }), 0, 0, -0.006));
  g.add(mesh(geo('scutum_borda', () => { const L = [], n = 60; for (let i = 0; i < n; i++) { const s = (i / n) * 4, k = Math.floor(s), f = (s - k) * 2 - 1, [u, v] = k === 0 ? [f, 1] : k === 1 ? [1, -f] : k === 2 ? [-f, -1] : [-1, f]; const c = 0.965, x = Math.max(-1, Math.min(1, u)), y = Math.max(-1, Math.min(1, v)), t = x * a0 * (Math.abs(y) > 0.97 && Math.abs(x) > 0.93 ? c : 1); L.push(new THREE.Vector3(Math.sin(t) * R, y * H / 2, (Math.cos(t) - 1) * R)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L, true, 'catmullrom', 0.2), 140, 0.009, 6, true); }), brass()));
  g.add(mesh(geo('scutum_umbo', () => { const q = lathe([V(0.0, 0.075), V(0.035, 0.07), V(0.066, 0.045), V(0.082, 0.012), V(0.086, 0.006), V(0.125, 0.004), V(0.127, 0)], 28); q.rotateX(Math.PI / 2); return q; }), iron(), 0, 0, 0.002));
  g.add(mesh(geo('scutum_placa', () => { const q = new THREE.BoxGeometry(0.24, 0.2, 0.004, 8, 1, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (Math.cos(p.getX(i) / R) - 1) * R); q.computeVertexNormals(); return q; }), iron(), 0, 0, 0.003));
  for (const [x, y] of [[-0.1, 0.085], [0.1, 0.085], [-0.1, -0.085], [0.1, -0.085]]) g.add(mesh(geo('rebite', () => new THREE.SphereGeometry(0.008, 8, 5, 0, 7, 0, 1.57).rotateX(Math.PI / 2)), brass(), x, y, (Math.cos(x / R) - 1) * R + 0.005));
  return g;
}
MAKE.scutum = ({ handL, look }) => { const g = scutumBody(look?.shieldColor ?? undefined); g.rotation.set(0, Math.PI / 2, 0); g.position.set(0.05, 0.02, 0.06); handL.add(g); };
// o gládio: cabo torneado de osso, guarda e pomo de madeira, lâmina de dois gumes com a ponta longa
MAKE.gladius = ({ handR }) => { const g = new THREE.Group(), bone = mat('osso', 0xd8c9a4, { roughness: 0.5 });
  g.add(mesh(geo('gladio_cabo', () => lathe([V(0.012, -0.045), V(0.015, -0.035), V(0.012, -0.024), V(0.015, -0.012), V(0.012, 0), V(0.015, 0.012), V(0.012, 0.024), V(0.015, 0.036), V(0.013, 0.045)], 14)), bone), mesh(geo('gladio_pomo', () => new THREE.SphereGeometry(0.026, 16, 12).scale(1, 0.85, 0.85)), wood(), 0, -0.064, 0), mesh(geo('gladio_guarda', () => new THREE.SphereGeometry(0.032, 16, 8).scale(1.1, 0.5, 0.7)), wood(), 0, 0.055, 0));
  g.add(mesh(geo('gladio', () => blade([[0.062, -0.026, 0.026], [0.2, -0.024, 0.024], [0.34, -0.025, 0.025], [0.46, -0.026, 0.026], [0.5, -0.018, 0.018], [0.56, -0.0005, 0.0005]], 0.0045)), steel())); g.rotation.x = Math.PI * 0.45; handR.add(g); };
// a espada de pau do treino (e da liberdade do gladiador)
MAKE.rudis = ({ handR }) => { const g = new THREE.Group(); g.add(mesh(geo('rudis', () => blade([[-0.06, -0.015, 0.015], [0.05, -0.014, 0.014], [0.052, -0.05, 0.05], [0.075, -0.05, 0.05], [0.077, -0.02, 0.02], [0.5, -0.018, 0.018], [0.56, -0.004, 0.004]], 0.011)), wood())); g.rotation.x = Math.PI * 0.45; handR.add(g); };
// a bula: o amuleto de ouro das crianças livres, no cordão do pescoço
MAKE.bulla = ({ place, mid, top }) => { const g = new THREE.Group(), y = top * 0.735; g.add(mesh(geo('bula', () => new THREE.SphereGeometry(0.019, 18, 12).scale(1, 1, 0.5)), gold())); place('Spine2', g, [0, y, top * 0.083]); };
// o gorro de feltro dos marinheiros e libertos
MAKE.pilos = ({ place, top, mid }) => { const g = new THREE.Group(); g.add(mesh(geo('pilos', () => lathe([V(0.0, 0.13), V(0.03, 0.122), V(0.066, 0.085), V(0.092, 0.03), V(0.101, -0.025), V(0.106, -0.03), V(0.102, -0.036)], 28).scale(0.92, 1, 1.12)), mat('feltro', 0x8a6f4e, { roughness: 1, side: THREE.DoubleSide }))); place('Head', g, [0, top - 0.062, mid], [-0.12, 0, 0]); };
const draw = (k, size, f) => (M['t' + k] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = size; f(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })());
const speckle = (x, s, n, a, cols) => { for (let i = 0; i < n; i++) { x.globalAlpha = Math.random() * a; x.fillStyle = cols[i % cols.length]; const r = 0.5 + Math.random() * 2; x.fillRect(Math.random() * s, Math.random() * s, r * 2, r); } x.globalAlpha = 1; };
export const weave = () => draw('vime', 1024, (x, s) => { x.fillStyle = '#4c3a1e'; x.fillRect(0, 0, s, s); // tiras de palma enroladas em espiral
  for (let j = 0; j < 22; j++) for (let i = -1; i < 90; i++) { const h = s / 22, w = s / 90, l = 105 + Math.random() * 70, X = i * w + (j % 2) * w * 0.5 - 4, g = x.createLinearGradient(0, j * h, 0, (j + 1) * h); g.addColorStop(0, `rgb(${l * 0.55},${l * 0.44},${l * 0.26})`); g.addColorStop(0.45, `rgb(${l * 1.15},${l * 0.95},${l * 0.6})`); g.addColorStop(1, `rgb(${l * 0.42},${l * 0.33},${l * 0.18})`); x.fillStyle = g; x.beginPath(); x.moveTo(X + 2, j * h + 2); x.lineTo(X + w - 1, j * h + 2); x.lineTo(X + w + 6, (j + 1) * h - 2); x.lineTo(X + 7, (j + 1) * h - 2); x.fill(); } });
export const clay = () => draw('barro', 1024, (x, s) => { x.fillStyle = '#94583a'; x.fillRect(0, 0, s, s); x.filter = 'blur(2px)'; for (let y = 0; y < s; y += 3) { x.globalAlpha = Math.random() * 0.13; x.fillStyle = Math.random() < 0.5 ? '#5a3220' : '#c08a66'; x.fillRect(0, y, s, 1 + Math.random() * 5); }
  x.filter = 'blur(26px)'; for (let i = 0; i < 26; i++) { x.globalAlpha = 0.25; x.fillStyle = i % 3 ? '#b98a68' : '#4e2c1c'; x.beginPath(); x.ellipse(Math.random() * s, Math.random() * s, 40 + Math.random() * 90, 20 + Math.random() * 60, Math.random() * 3, 0, 7); x.fill(); } x.filter = 'none'; speckle(x, s, 9000, 0.22, ['#4a2818', '#c89a78', '#33190e']); });
const hide = () => draw('couro_boi', 512, (x, s) => { x.fillStyle = '#d8c6a8'; x.fillRect(0, 0, s, s); const blob = (cx, cy, r) => { x.beginPath(); for (let a = 0; a <= 6.3; a += 0.2) { const q = r * (0.8 + 0.25 * Math.sin(a * 3 + cx) + 0.12 * Math.sin(a * 7 + cy)); x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); }; x.fillStyle = '#4a2a18'; x.filter = 'blur(3px)'; for (const [a, b, r] of [[120, 130, 80], [390, 210, 95], [190, 360, 75], [420, 430, 60], [60, 470, 50]]) blob(a, b, r); x.filter = 'none';
  for (let i = 0; i < 9000; i++) { x.globalAlpha = Math.random() * 0.22; x.strokeStyle = i % 2 ? '#2a180c' : '#f0e2c8'; const a = Math.random() * s, b = Math.random() * s; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 3 * Math.random(), b + 9); x.stroke(); } x.globalAlpha = 1; });

// a pintura do escudo: raios e asas douradas sobre a cor da legião, com o uso (arranhões, barro embaixo)
const shieldArt = (color) => draw('scutum' + color, 1024, (x, s) => {
  const c = new THREE.Color(color), css = (k) => `rgb(${[c.r, c.g, c.b].map((v) => Math.round(255 * Math.min(1, (v ** (1 / 2.2)) * k))).join(',')})`; x.fillStyle = css(0.86); x.fillRect(0, 0, s, s);
  x.filter = 'blur(30px)'; for (let i = 0; i < 24; i++) { x.globalAlpha = 0.2; x.fillStyle = css(i % 2 ? 0.6 : 1.05); x.beginPath(); x.arc(Math.random() * s, Math.random() * s, 40 + Math.random() * 90, 0, 7); x.fill(); } x.filter = 'none'; x.globalAlpha = 1;
  x.save(); x.translate(s / 2, s / 2); x.scale(1, 0.63); const gold = '#d2a545', dark = '#4a1a10'; // (o escudo é mais alto que largo)
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.save(); x.scale(sx, sy);
    for (let k = 0; k < 6; k++) { const a = 0.36 + k * 0.17, r = 620 - k * 52; x.beginPath(); x.moveTo(90, 150); x.quadraticCurveTo(Math.cos(a) * r * 0.55 + 60, Math.sin(a) * r * 0.6 + 40, Math.cos(a + 0.22) * r * 0.74, Math.sin(a + 0.25) * r + 90); x.quadraticCurveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.75 + 60, 90, 190); x.fillStyle = gold; x.fill(); x.lineWidth = 4; x.strokeStyle = dark; x.stroke(); }
    x.restore(); }
  for (const r of [0, Math.PI]) { x.save(); x.rotate(r); x.beginPath(); x.moveTo(-14, 170); x.lineTo(30, 330); x.lineTo(4, 330); x.lineTo(40, 520); x.lineTo(10, 520); x.lineTo(0, 700); x.lineTo(-26, 480); x.lineTo(2, 480); x.lineTo(-34, 300); x.lineTo(-6, 300); x.closePath(); x.fillStyle = '#e4c06a'; x.fill(); x.strokeStyle = dark; x.lineWidth = 4; x.stroke(); x.restore(); }
  x.restore(); x.strokeStyle = gold; x.lineWidth = 9; x.strokeRect(34, 24, s - 68, s - 48);
  x.filter = 'blur(1px)'; for (let i = 0; i < 160; i++) { x.globalAlpha = Math.random() * 0.4; x.strokeStyle = i % 3 ? '#2a120c' : '#e8c8a0'; x.lineWidth = 0.6 + Math.random() * 2; const a = Math.random() * s, b = Math.random() * s; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (Math.random() - 0.5) * 130, b + (Math.random() - 0.5) * 130); x.stroke(); } x.filter = 'none';
  const m = x.createLinearGradient(0, s, 0, s * 0.72); m.addColorStop(0, 'rgba(110,84,58,.75)'); m.addColorStop(1, 'rgba(110,84,58,0)'); x.globalAlpha = 1; x.fillStyle = m; x.fillRect(0, 0, s, s); speckle(x, s, 7000, 0.2, ['#2a1008', '#d8b088', '#7a5a3a']); });
const planks = () => draw('tabuas', 512, (x, s) => { for (let i = 0; i < 7; i++) { const l = 150 + Math.random() * 50; x.fillStyle = `rgb(${l},${l * 0.78},${l * 0.55})`; x.fillRect(i * s / 7, 0, s / 7 - 3, s); } speckle(x, s, 9000, 0.3, ['#3a2414', '#c8a078']); });

export function giveProps(list, ctx) {
  for (const e of list || []) MAKE[e]?.(ctx);
  for (const h of [ctx.handR, ctx.handL]) h.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}
