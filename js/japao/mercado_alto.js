// O comércio da rua dos peregrinos no gráfico alto: na frente de cada loja, debaixo do beiral, a bancada de tábuas com a
// mercadoria — louça esmaltada, barris de saquê enrolados em palha, peças de tecido, verdura, caqui e peixe seco, chapéus de
// junco, sandálias e cabaças para quem vai subir o Fuji, guarda-chuvas e lanternas de papel. E as cortinas (noren) de pano de
// verdade, em quatro folhas. A porta de cada loja continua livre. Cestos, peixes e grãos vêm do mercado de Mênfis.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../comum/util.js';
import { mat4 } from '../comum/batcher.js';
import { marketMaterials, SHAPES as S } from '../egito/mercado_alto.js';
import { STREET } from './terrain.js';

const V = (x, y) => new THREE.Vector2(x, y), PI = Math.PI, G = {}, once = (k, f) => (G[k] ||= f());
const std = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o }); m.userData.noBack = true; return m; };
const art = mulberry32(1707);
function paint(w, h, f, clear) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = clear ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const grainy = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.globalAlpha = art() * a; x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect(art() * w, art() * h, 1 + art() * 2, 1 + art() * 2); } x.globalAlpha = 1; };
const SERIF = '"Yu Mincho","MS Mincho","Noto Serif CJK JP",serif';

// o que cada loja vende, na ordem da rua (a quinta é a do oleiro, que conversa na porta)
const TRADES = ['palha', 'verdura', 'sake', 'pano', 'louca', 'papel'];
const SIGNS = { palha: ['#2c3a52', '笠'], verdura: ['#37452c', '青'], sake: ['#5a2420', '酒'], pano: ['#4a3550', '呉'], louca: ['#27404a', '陶'], papel: ['#6a4a1e', '傘'], cha: ['#3f2f24', '茶'] };

export function dressMarket(M) {
  const P = { wood: std({}), terracotta: std({}) }; marketMaterials(P); const T = (M.goods = P.goods);
  // ---- louça
  T.celadon = std({ color: 0x8ea68f, roughness: 0.22 }); T.ash = std({ map: paint(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a4a2c'); g.addColorStop(0.45, '#b89c70'); g.addColorStop(1, '#cdb991'); x.fillStyle = g; x.fillRect(0, 0, w, h); grainy(x, w, h, 5000, 0.16); for (let i = 0; i < 26; i++) { x.globalAlpha = 0.45; x.fillStyle = '#7c9470'; const a = art() * w; x.fillRect(a, 0, 3 + art() * 7, h * (0.2 + art() * 0.45)); } }), roughness: 0.38 });
  T.tenmoku = std({ color: 0x2a1812, roughness: 0.16 }); T.china = std({ map: paint(512, 256, (x, w, h) => { x.fillStyle = '#e9ebe6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2c4a86'; x.lineWidth = 4; for (const y of [0.1, 0.16, 0.86]) { x.beginPath(); x.moveTo(0, y * h); x.lineTo(w, y * h); x.stroke(); } for (let i = 0; i < 16; i++) { const a = (i + 0.5) * w / 16; x.lineWidth = 3; x.beginPath(); for (let k = 0; k < 5; k++) { x.moveTo(a, h * 0.74); x.quadraticCurveTo(a + (k - 2) * 8, h * 0.5, a + (k - 2) * 13, h * (0.34 + Math.abs(k - 2) * 0.06)); } x.stroke(); } }), roughness: 0.2 });
  // ---- palha, papel, pano
  T.straw = std({ map: paint(512, 512, (x, w, h) => { x.fillStyle = '#8f7440'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const l = 130 + art() * 90; x.globalAlpha = 0.75; x.strokeStyle = `rgb(${l},${l * 0.85},${l * 0.55})`; x.lineWidth = 1 + art() * 2.2; const a = art() * w, b = art() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (art() - 0.5) * 8, b + 30 + art() * 70); x.stroke(); } x.globalAlpha = 1; }), side: THREE.DoubleSide, roughness: 1 });
  T.rope = std({ color: 0x9c8350, roughness: 1 }); T.white = std({ map: paint(128, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b9c58c'); g.addColorStop(0.14, '#e8e6d2'); g.addColorStop(1, '#efe9da'); x.fillStyle = g; x.fillRect(0, 0, w, h); grainy(x, w, h, 900, 0.12); }), roughness: 0.55 });
  T.kaki = std({ map: paint(256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9822c'); g.addColorStop(0.6, '#d0631c'); g.addColorStop(1, '#b84d16'); x.fillStyle = g; x.fillRect(0, 0, w, h); grainy(x, w, h, 900, 0.14); }), roughness: 0.32 }); T.nasu = std({ color: 0x2b1a36, roughness: 0.2 }); T.gourd = std({ color: 0xa8712f, roughness: 0.3 }); T.cord = std({ color: 0x8a2a20, roughness: 1 });
  T.tea = std({ color: 0x4c5a2a, roughness: 1 });
  T.kegs = [['富士', '#1c1714', '#a42a1c'], ['寿', '#a42a1c', '#1c1714'], ['正宗', '#1c1714', '#2c4a7a']].map(([t, a, b]) => std({ map: paint(1024, 320, (x, w, h) => { x.fillStyle = '#d9cba4'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { x.globalAlpha = 0.16 + art() * 0.2; x.fillStyle = art() < 0.5 ? '#8f7846' : '#fff6da'; x.fillRect(i, 0, 2.5, h); } x.globalAlpha = 0.88; for (let q = 0; q < 2; q++) { const cx = w * (0.25 + q * 0.5); x.fillStyle = b; x.beginPath(); x.arc(cx - w * 0.15, h * 0.5, h * 0.17, 0, 7); x.fill(); x.fillRect(cx - w * 0.2, h * 0.06, w * 0.4, h * 0.05); x.fillStyle = a; x.font = `bold ${h * (t.length > 1 ? 0.42 : 0.66)}px ${SERIF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; t.length > 1 ? [...t].forEach((c, i) => x.fillText(c, cx + w * 0.02, h * (0.34 + i * 0.4))) : x.fillText(t, cx + w * 0.02, h * 0.55); } x.globalAlpha = 1; }), roughness: 0.95 }));
  // as peças de tecido: oito estampas num quadro só
  const DY = [['#2c3c5c', '#d8d2c0'], ['#6a2a30', '#e0c9a8'], ['#3f4a3a', '#cfc7a6'], ['#8a6a34', '#2c2420'], ['#4b3a56', '#d9c8d4'], ['#b9ad90', '#37465e'], ['#23282f', '#a8a08a'], ['#a3563a', '#f0ddc0']];
  T.bolts = std({ map: paint(1024, 512, (x) => { DY.forEach(([a, b], i) => { const X = (i % 4) * 256, Y = (i >> 2) * 256; x.save(); x.beginPath(); x.rect(X, Y, 256, 256); x.clip(); x.fillStyle = a; x.fillRect(X, Y, 256, 256); x.fillStyle = x.strokeStyle = b; x.globalAlpha = 0.85; const k = i % 4;
    if (k === 0) for (let j = 0; j < 12; j++) x.fillRect(X, Y + j * 22 + 3, 256, j % 2 ? 3 : 8); if (k === 1) for (let j = 0; j < 12; j++) for (let l = 0; l < 12; l++) { x.beginPath(); x.arc(X + l * 22 + (j % 2) * 11, Y + j * 22 + 8, 4, 0, 7); x.fill(); } if (k === 2) for (let j = 0; j < 8; j++) { x.fillRect(X, Y + j * 32 + 4, 256, 9); x.globalAlpha = 0.4; x.fillRect(X + j * 32 + 4, Y, 9, 256); x.globalAlpha = 0.85; } if (k === 3) { x.lineWidth = 3; for (let j = 0; j < 9; j++) for (let l = -1; l < 9; l++) for (const r of [17, 10]) { x.beginPath(); x.arc(X + l * 36 + (j % 2) * 18, Y + j * 30 + 20, r, PI, 0); x.stroke(); } } x.restore(); }); grainy(x, 1024, 512, 9000, 0.12); }), roughness: 0.95 });
  T.paper = [0x8c3a2c, 0x3a4860, 0xc4b083, 0x54404e].map((c) => std({ map: paint(512, 128, (x, w, h) => { x.fillStyle = '#' + new THREE.Color(c).getHexString(); x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(245,235,210,0.85)'; x.fillRect(0, h * 0.42, w, h * 0.13); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(20,12,8,0.5)'; x.fillRect((i * w) / 40, 0, 2, h); } grainy(x, w, h, 2500, 0.1); }), side: THREE.DoubleSide, roughness: 0.6 }));
  T.lamp = std({ map: paint(512, 256, (x, w, h) => { x.fillStyle = '#eddfbd'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(90,60,30,0.35)'; x.fillRect(0, (i * h) / 16, w, 2.5); } x.fillStyle = '#1c1714'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${h * 0.42}px ${SERIF}`; for (const a of [0.25, 0.75]) x.fillText('御', w * a, h * 0.5); }), roughness: 0.9, emissive: 0xffb060, emissiveIntensity: 0.06 });
  for (const k of ['kaki', 'nasu', 'tea', 'celadon', 'china']) T[k].userData.noShadow = true; // (miudeza: a sombra é a da bancada e do cesto)
  // (a miudeza some a 70 m; barris, fardos e lanternas, a 130)
  for (const q of [...Object.values(T), ...T.kegs, ...T.paper]) if (q.isMaterial) { q.userData.cell = 25; q.userData.far = 70; } for (const q of [...T.kegs, T.straw, T.lamp, T.pole, T.bolts]) q.userData.far = 130;
  // ---- as cortinas: o pano tingido, com a letra do ofício e o debrum
  T.noren = Object.fromEntries(Object.entries(SIGNS).map(([k, [c, t]]) => [k, std({ map: paint(1024, 448, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) { x.globalAlpha = 0.05 + art() * 0.07; x.fillStyle = art() < 0.5 ? '#000' : '#fff'; x.fillRect(i, 0, 1.5, h); } for (let i = 0; i < h; i += 3) { x.globalAlpha = 0.05; x.fillStyle = '#fff'; x.fillRect(0, i, w, 1); } x.globalAlpha = 0.92; x.fillStyle = '#ece4d0'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${h * 0.56}px ${SERIF}`; x.fillText(t, w / 2, h * 0.56); x.globalAlpha = 0.5; x.fillRect(0, h * 0.94, w, 4); x.globalAlpha = 1; }, true), side: THREE.DoubleSide, roughness: 1 })]));
}

// ---- formas
const lathe = (k, pts, n = 22, m = 22) => once(k, () => S.smooth(pts.map(([a, b]) => V(a, b)), n, m));
const join = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));
const bowl = () => lathe('tigela', [[0.001, 0.008], [0.026, 0.006], [0.028, 0], [0.032, 0.004], [0.034, 0.014], [0.062, 0.04], [0.074, 0.074], [0.071, 0.074], [0.056, 0.04], [0.001, 0.02]]);
const flask = () => lathe('tokkuri', [[0.001, 0], [0.042, 0.002], [0.056, 0.04], [0.054, 0.085], [0.03, 0.125], [0.016, 0.148], [0.018, 0.17], [0.024, 0.18], [0.018, 0.18], [0.012, 0.15]]);
const crock = () => lathe('kame', [[0.001, 0], [0.12, 0.003], [0.17, 0.12], [0.195, 0.3], [0.18, 0.42], [0.145, 0.47], [0.165, 0.5], [0.15, 0.505], [0.125, 0.46], [0.15, 0.3], [0.001, 0.05]], 28, 28);
const teapot = () => once('dobin', () => join([S.smooth([V(0.001, 0), V(0.05, 0.002), V(0.085, 0.035), V(0.088, 0.065), V(0.06, 0.1), V(0.034, 0.108), V(0.03, 0.116), V(0.012, 0.12), V(0.012, 0.134), V(0.001, 0.137)], 24, 24), new THREE.CylinderGeometry(0.009, 0.016, 0.07, 9).rotateZ(-0.9).translate(0.105, 0.075, 0), new THREE.TorusGeometry(0.07, 0.005, 6, 20, PI).translate(0, 0.085, 0)]));
const tray = () => lathe('prato', [[0.001, 0.004], [0.05, 0.003], [0.055, 0], [0.06, 0.006], [0.115, 0.022], [0.118, 0.026], [0.06, 0.012], [0.001, 0.009]], 26, 16);
// o barril de saquê vestido de palha (komodaru): o bojo com o rótulo e as cordas
const keg = () => once('barril', () => { const g = new THREE.CylinderGeometry(0.285, 0.265, 0.5, 30, 6, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.045 * Math.cos(p.getY(i) * 5.2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g.translate(0, 0.25, 0); });
const kegRope = () => once('barril_corda', () => { const L = []; for (const y of [0.035, 0.465]) L.push(new THREE.TorusGeometry(y < 0.1 ? 0.278 : 0.294, 0.013, 6, 30).rotateX(PI / 2).translate(0, y, 0)); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; L.push(new THREE.CylinderGeometry(0.0075, 0.0075, 0.52, 5).rotateZ((i % 2 ? 1 : -1) * 0.3).translate(0, 0.25, 0.302).rotateY(a)); } L.push(new THREE.CylinderGeometry(0.272, 0.272, 0.03, 26).translate(0, 0.49, 0)); return join(L); });
const tub = () => once('tina', () => join([S.smooth([V(0.001, 0.02), V(0.2, 0.02), V(0.205, 0), V(0.235, 0.26), V(0.22, 0.262), V(0.19, 0.04), V(0.001, 0.035)], 26, 24), ...[0.06, 0.2].map((y) => new THREE.TorusGeometry(0.212 + y * 0.1, 0.006, 5, 26).rotateX(PI / 2).translate(0, y, 0))]));
const bale = () => once('tawara', () => { const g = new THREE.CylinderGeometry(0.21, 0.21, 0.7, 22, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.35, k = 1 - 0.1 * y * y + 0.02 * Math.sin(p.getY(i) * 40); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); u.setXY(i, u.getX(i) * 2, u.getY(i) * 1.2); } g.computeVertexNormals(); return g.rotateZ(PI / 2); });
const baleRope = () => once('tawara_corda', () => join([...[-0.24, -0.08, 0.08, 0.24].map((x) => new THREE.TorusGeometry(0.212 - x * x * 0.2, 0.011, 6, 24).rotateY(PI / 2).translate(x, 0, 0))]));
const daikon = () => once('daikon', () => S.smooth([V(0.001, -0.23), V(0.008, -0.2), V(0.026, -0.08), V(0.036, 0.06), V(0.034, 0.15), V(0.018, 0.185), V(0.001, 0.187)], 12, 16));
const leaves = () => once('folhas', () => { const L = []; for (let i = 0; i < 6; i++) { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.045, 0.12, 0, 0.26); s.quadraticCurveTo(-0.045, 0.12, 0, 0); L.push(new THREE.ShapeGeometry(s, 5).rotateX(0.35 + (i % 3) * 0.16).rotateY((i / 6) * PI * 2)); } return join(L); });
const kaki = () => once('caqui', () => { const g = new THREE.SphereGeometry(0.042, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.cos(4 * a); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.76, p.getZ(i) * k); } g.computeVertexNormals(); return g; });
const calyx = () => once('calice', () => join([0, 1, 2, 3].map((i) => new THREE.CircleGeometry(0.014, 6).scale(1, 1.5, 1).translate(0, 0.016, 0).rotateX(-1.35).rotateY((i * PI) / 2).translate(0, 0.031, 0))));
const eggplant = () => once('berinjela', () => S.smooth([V(0.001, -0.075), V(0.024, -0.068), V(0.034, -0.035), V(0.028, 0.01), V(0.017, 0.05), V(0.001, 0.062)], 12, 12));
const gourd = () => once('cabaca', () => join([S.smooth([V(0.001, 0), V(0.05, 0.004), V(0.078, 0.05), V(0.066, 0.1), V(0.033, 0.135), V(0.047, 0.17), V(0.042, 0.205), V(0.014, 0.232), V(0.011, 0.262), V(0.001, 0.264)], 18, 24)]));
// a sandália de palha do peregrino (waraji): a sola trançada e os cordões
const waraji = () => once('waraji', () => { const s = new THREE.SphereGeometry(1, 16, 7).scale(0.05, 0.011, 0.125); return join([s, new THREE.TorusGeometry(0.045, 0.006, 5, 14, PI).rotateX(-0.5).translate(0, 0.004, 0.03), new THREE.TorusGeometry(0.04, 0.005, 5, 12, PI).rotateX(0.5).translate(0, 0.004, -0.075)]); });
const hat = () => lathe('chapeu', [[0.001, 0.15], [0.07, 0.118], [0.14, 0.072], [0.205, 0.026], [0.256, -0.014], [0.25, -0.02], [0.2, 0.018], [0.001, 0.138]], 26, 12);
const brolly = () => once('guardachuva', () => { const n = 40, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = (i / n) * PI * 2, w = i % 2 ? 0.978 : 1; for (const [r, y, v] of [[0.02, 0.2, 0], [0.3, 0.12, 0.45], [0.58, 0, 1]]) { P.push(Math.cos(a) * r * w, y, Math.sin(a) * r * w); U.push(i / n, v); } } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; });
const folded = () => once('guardachuva_fechado', () => new THREE.CylinderGeometry(0.018, 0.045, 0.62, 14, 1).translate(0, 0.31, 0));
const lamp = () => lathe('lanterna', [[0.05, -0.15], [0.088, -0.125], [0.118, -0.06], [0.122, 0], [0.118, 0.06], [0.088, 0.125], [0.05, 0.15]], 24, 26);
const bolt = (i) => once('peca' + i, () => { const g = new THREE.CylinderGeometry(0.036, 0.036, 0.37, 14, 1, true).rotateZ(PI / 2), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, ((i % 4) + 0.02 + u.getX(k) * 0.96) / 4, 1 - ((i >> 2) + 0.02 + u.getY(k) * 0.96) / 2); return g; });
const boltEnd = () => once('peca_ponta', () => join([-1, 1].map((s) => new THREE.CircleGeometry(0.036, 14).rotateY((s * PI) / 2).translate(s * 0.185, 0, 0))));
const drape = (i, w, h) => once(`pano${i},${w},${h}`, () => { const g = new THREE.PlaneGeometry(w, h, 10, 6).translate(0, -h / 2, 0), p = g.attributes.position, u = g.attributes.uv; for (let k = 0; k < p.count; k++) { p.setZ(k, 0.018 * Math.sin(p.getX(k) * 34 + i) * (0.3 - p.getY(k) / h)); u.setXY(k, ((i % 4) + 0.02 + u.getX(k) * 0.96) / 4, 1 - ((i >> 2) + 0.02 + u.getY(k) * 0.96) / 2); } g.computeVertexNormals(); return g; });

// a cortina da porta: quatro folhas de pano num bambu, cada uma caindo um pouco diferente
export function norenFine(f, M, kind, lx, y1, lz, w = 1.9, h = 0.82, seed = 1) {
  const L = [], n = 4; for (let k = 0; k < n; k++) { const g = new THREE.PlaneGeometry(w / n - 0.012, h, 8, 8), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / h; u.setXY(i, (k + u.getX(i)) / n, u.getY(i)); p.setXYZ(i, p.getX(i) + (k - (n - 1) / 2) * (w / n), p.getY(i) - h / 2, (0.022 * Math.sin(p.getX(i) * 22 + k * 2 + seed) + 0.03 * Math.sin(k * 1.9 + seed)) * t); } g.computeVertexNormals(); L.push(g); }
  f.geo(join(L), M.goods.noren[kind] || M.goods.noren.cha, lx, y1, lz, { uv: false }); f.geo(new THREE.CylinderGeometry(0.018, 0.018, w + 0.25, 8).rotateZ(PI / 2), M.goods.pole, lx, y1 + 0.008, lz, { uv: false });
}
export const tradeOf = (n) => TRADES[n % TRADES.length];

// a bancada e a mercadoria. f: o prédio (x para o lado, z para a rua); de x0 a x1; hd: a parede da frente
export function shopFront(B, M, f, o, n, x0, x1, hd) {
  const T = M.goods, kind = tradeOf(n), R = mulberry32(n * 91 + 17), rr = (a, b) => a + R() * (b - a), F = mat4(f.x ?? o.x, f.y ?? o.y, f.z ?? o.z, 0, o.ry, 0);
  // (a lanterna de pedra da rua fica livre: a bancada usa o lado maior)
  for (let z = STREET.z0 + 20; z < STREET.z1; z += 34) { const l = (z - o.z) * -Math.sin(o.ry); if (l > x0 - 0.5 && l < x1 + 0.5) { if (l - x0 > x1 - l) x1 = l - 0.6; else x0 = l + 0.6; } }
  const W = x1 - x0, xc = (x0 + x1) / 2, top = 0.46, z0 = hd + 0.1, D = 0.82, up = 0.8; if (W < 1.2) return kind;
  const put = (g, m, x, y, z, s = 1, q = {}) => B.geo(g, m, x, y, z, { uv: false, ry: R() * 6.28, frame: F, ...(Array.isArray(s) ? { sx: s[0], sy: s[1], sz: s[2] } : { s }), ...q });
  // ---- a bancada: quatro tábuas, os pés e a prateleira de trás, um degrau acima
  for (let k = 0; k < 3; k++) f.box(M.wood, W - rr(0, 0.04), 0.045, D / 3 - 0.006, xc + rr(-0.01, 0.01), top - 0.045, z0 + (D * (k + 0.5)) / 3);
  for (const x of [x0 + 0.1, xc, x1 - 0.1]) for (const z of [z0 + 0.08, z0 + D - 0.08]) f.box(M.darkWood, 0.08, top + 0.2, 0.08, x, -0.25, z); f.box(M.darkWood, W - 0.1, 0.09, 0.04, xc, top - 0.15, z0 + D - 0.06);
  f.solid(xc, z0 + D / 2, W, D, -1, top, true);
  const shelf = kind !== 'sake' && kind !== 'palha'; if (shelf) { f.box(M.wood, W - 0.1, 0.035, 0.3, xc, up - 0.035, z0 + 0.17); for (const x of [x0 + 0.12, xc, x1 - 0.12]) f.box(M.darkWood, 0.05, up - top - 0.03, 0.24, x, top, z0 + 0.17); }
  const line = (step, z, g, a = x0 + 0.16, b = x1 - 0.16) => { const m = Math.max(1, Math.floor((b - a) / step)); for (let i = 0; i <= m; i++) g(a + ((b - a) * i) / m, z, i); };
  const basket = (x, z, r, h, m, g, cover) => { put(S.basketG(), T.weave, x, top, z, [r, h, r]); if (cover) put(S.heapG(), cover, x, top + h * 0.6, z, [r * 0.92, h * 0.6, r * 0.92]); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, a = i * 2.4, d = r * 0.78 * Math.sqrt(t); g(x + Math.cos(a) * d, top + h * (1.0 + 0.35 * (1 - t)), z + Math.sin(a) * d, i); } };
  const bar = (z, y, len = W + 0.1) => f.geo(new THREE.CylinderGeometry(0.02, 0.02, len, 8).rotateZ(PI / 2), T.pole, xc, y, z, { uv: false });
  if (kind === 'louca') {
    const gl = [T.ash, T.tenmoku, T.celadon, T.china];
    line(0.2, z0 + 0.62, (x, z, i) => { const m = gl[(i * 3 + n) % 4], q = 2 + Math.floor(R() * 4); for (let j = 0; j < q; j++) put(bowl(), m, x + rr(-0.004, 0.004), top + j * 0.021, z + rr(-0.01, 0.01), rr(0.97, 1.03)); });
    line(0.26, z0 + 0.42, (x, z, i) => put(tray(), gl[(i + 1) % 4], x, top, z, rr(0.85, 1.05))); line(0.24, z0 + 0.17, (x, z, i) => (i % 3 === 1 ? put(teapot(), gl[(i + n) % 3], x, up, z, rr(0.95, 1.15)) : put(flask(), gl[(i * 2 + n) % 4], x, up, z, rr(0.95, 1.2))));
    for (let i = 0; i < 4; i++) put(crock(), i % 2 ? T.ash : T.tenmoku, x1 - 0.3 - i * 0.46, -0.02, z0 + D + 0.28, rr(0.8, 1.0));
  } else if (kind === 'sake') {
    const c = Math.max(2, Math.floor((W - 0.3) / 0.66)), kegAt = (x, y, z, i) => { const ry = rr(-0.18, 0.18); put(keg(), T.kegs[(i + n) % 3], x, y, z, 1, { ry: ry - PI / 2 }); /* (o rótulo para a rua) */ put(kegRope(), T.straw, x, y, z, 1, { ry }); };
    for (let i = 0; i < c; i++) kegAt(x0 + 0.42 + i * 0.64, top, z0 + 0.36, i); for (let i = 0; i < c - 1; i++) if (i % 4 !== 3) kegAt(x0 + 0.74 + i * 0.64, top + 0.512, z0 + 0.36, i + 1);
    line(0.3, z0 + 0.72, (x, z, i) => put(flask(), i % 2 ? T.ash : T.celadon, x, top, z, rr(1, 1.25)), x0 + 0.2, x1 - 0.2); for (let i = 0; i < 2; i++) put(tub(), T.pole, x1 - 0.35 - i * 0.55, 0, z0 + D + 0.32);
    put(new THREE.SphereGeometry(0.24, 20, 14), T.tea, xc, 2.36, hd + 0.75); f.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 5), T.rope, xc, 2.84, hd + 0.75, { uv: false }); // a bola de folhas de cedro: o sinal de saquê novo
  } else if (kind === 'pano') {
    line(0.4, z0 + 0.5, (x, z, i) => { for (let r = 0; r < 3; r++) for (let j = 0; j < 4 - r; j++) { const q = (i * 3 + r * 2 + j) % 8, zz = z - 0.11 + j * 0.076 + r * 0.038, yy = top + 0.037 + r * 0.066; put(bolt(q), T.bolts, x, yy, zz, 1, { ry: 0 }); put(boltEnd(), T.rollEnd, x, yy, zz, 1, { ry: 0 }); } }, x0 + 0.26, x1 - 0.26);
    line(0.4, z0 + 0.17, (x, z, i) => { for (let j = 0; j < 3; j++) { const q = (i * 5 + j) % 8, a = j === 2 ? [0, 0.066] : [j * 0.078 - 0.039, 0]; put(bolt(q), T.bolts, x, up + 0.037 + a[1], z + a[0], 1, { ry: 0 }); put(boltEnd(), T.rollEnd, x, up + 0.037 + a[1], z + a[0], 1, { ry: 0 }); } }, x0 + 0.26, x1 - 0.26);
    bar(z0 + 0.1, 2.42); line(0.52, z0 + 0.13, (x, z, i) => put(drape((i * 3 + n) % 8, 0.38, 1.0), T.bolts, x, 2.42, z, 1, { ry: 0 }), x0 + 0.3, x1 - 0.3);
  } else if (kind === 'verdura') {
    const b = Math.max(3, Math.floor(W / 0.62)); for (let i = 0; i < b; i++) { const x = x0 + (W * (i + 0.5)) / b, z = z0 + 0.56; const t = (i + n) % 5;
      if (t === 0) basket(x, z, 0.25, 0.16, 34, (a, y, c) => { put(kaki(), T.kaki, a, y, c, rr(0.95, 1.1)); }, T.kaki); if (t === 1) for (let j = 0; j < 11; j++) { put(daikon(), T.white, x - 0.22 + (j % 6) * 0.085, top + 0.035 + (j > 5 ? 0.062 : 0), z + 0.02, rr(0.95, 1.12), { rx: -PI / 2 + rr(-0.05, 0.05), ry: 0 }); put(leaves(), T.leaf, x - 0.22 + (j % 6) * 0.085, top + 0.04 + (j > 5 ? 0.062 : 0), z - 0.16, rr(0.7, 0.9), { rx: -PI / 2, ry: 0 }); }
      if (t === 2) basket(x, z, 0.25, 0.15, 30, (a, y, c) => put(eggplant(), T.nasu, a, y, c, rr(0.95, 1.2), { rx: rr(-1.6, 1.6), rz: rr(-1, 1) }), T.nasu); if (t === 3) basket(x, z, 0.26, 0.18, 0, null, T.grain); if (t === 4) basket(x, z, 0.25, 0.15, 24, (a, y, c) => put(S.onionG(), T.onion, a, y, c, rr(0.036, 0.045), { rx: rr(-1, 1) }), T.onion); }
    line(0.5, z0 + 0.17, (x, z, i) => { put(S.basketG(), T.weave, x, up, z, [0.14, 0.12, 0.14]); put(S.heapG(), i % 2 ? T.tea : T.grain, x, up + 0.08, z, [0.13, 0.09, 0.13]); });
    bar(z0 + 0.52, 2.36); line(0.17, z0 + 0.52, (x, z, i) => put(S.fishG(), T.fish, x, 2.18, z, 0.36, { rz: -PI / 2, ry: rr(-0.4, 0.4) }), x0 + 0.2, x0 + W * 0.6); line(0.12, z0 + 0.52, (x, z) => { for (let j = 0; j < 4; j++) put(kaki(), T.kaki, x, 2.24 - j * 0.095, z, 0.72); put(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 4), T.rope, x, 2.16, z); }, x0 + W * 0.66, x1 - 0.2); // (caquis secando no cordão)
    for (let i = 0; i < 3; i++) { const p = i < 2 ? [x1 - 0.4, 0.2, z0 + D + 0.26 + i * 0.42] : [x1 - 0.4, 0.56, z0 + D + 0.47]; put(bale(), T.straw, ...p, 1, { ry: 0 }); put(baleRope(), T.rope, ...p, 1, { ry: 0 }); }
  } else if (kind === 'palha') {
    line(0.56, z0 + 0.3, (x, z, i) => { for (let j = 0; j < 3 + ((i + n) % 4); j++) put(hat(), T.weave, x + rr(-0.01, 0.01), top + 0.02 + j * 0.034, z + rr(-0.01, 0.01)); }, x0 + 0.32, x1 - 0.32);
    line(0.17, z0 + 0.7, (x, z) => { for (const s of [-0.055, 0.055]) put(waraji(), T.straw, x + s, top + 0.014, z, 1, { ry: rr(-0.1, 0.1) }); }, x0 + 0.2, x1 - 0.2);
    bar(z0 + 0.5, 2.4); bar(z0 + 0.5, 1.98, W * 0.5); line(0.15, z0 + 0.5, (x, z, i) => { for (const s of [-0.018, 0.018]) put(waraji(), T.straw, x, 2.2 + (i % 2) * 0.04, z + s, 1, { rx: PI / 2 + rr(-0.06, 0.06), ry: 0 }); put(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4), T.rope, x, 2.36, z); }, x0 + 0.2, x1 - 0.2);
    line(0.2, z0 + 0.5, (x, z) => { put(gourd(), T.gourd, x, 1.66, z, rr(0.8, 1.1)); put(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), T.cord, x, 1.94, z); }, xc - W * 0.22, xc + W * 0.22);
    for (let i = 0; i < 6; i++) put(S.poleG(1.5), T.pole, x1 - 0.12 - i * 0.17 + rr(-0.04, 0.04), 0.72 + rr(-0.06, 0.04), z0 + D + 0.12, [0.26, 1, 0.26], { rx: -0.17 + rr(-0.03, 0.03), ry: 0, rz: rr(-0.07, 0.07) }); // os cajados encostados na bancada
  } else { // guarda-chuvas e lanternas de papel
    line(0.3, z0 + 0.17, (x, z, i) => put(folded(), T.paper[(i + n) % 4], x, up, z, 0.95, { rz: rr(-0.05, 0.05) })); line(0.7, z0 + 0.66, (x, z, i) => put(brolly(), T.paper[(i * 3 + n) % 4], x, top + 0.14, z + 0.06, 0.82, { rx: 0.55, ry: rr(-0.3, 0.3) }), x0 + 0.5, x1 - 0.5);
    bar(z0 + 0.6, 2.5); line(0.42, z0 + 0.6, (x, z, i) => { put(lamp(), T.lamp, x, 2.22, z, i % 2 ? 1 : 0.82, { ry: 0 }); put(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), T.tenmoku, x, 2.22 + (i % 2 ? 0.155 : 0.128), z); put(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), T.tenmoku, x, 2.22 - (i % 2 ? 0.155 : 0.128), z); put(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 4), T.rope, x, 2.43, z); }, x0 + 0.25, x1 - 0.25);
  }
  return kind;
}

// a casa de chá: chaleira no braseiro, xícaras e pratinhos de bolinho nos bancos vermelhos
export function teaFine(B, M, f, o, seats, hd) {
  const T = M.goods, R = mulberry32(Math.abs(Math.round(o.z * 7)) + 3), F = mat4(f.x ?? o.x, f.y ?? o.y, f.z ?? o.z, 0, o.ry, 0), put = (g, m, x, y, z, s = 1, q = {}) => B.geo(g, m, x, y, z, { uv: false, ry: R() * 6.28, frame: F, ...(Array.isArray(s) ? { sx: s[0], sy: s[1], sz: s[2] } : { s }), ...q });
  for (const dx of seats) { f.box(M.blackWood, 0.36, 0.025, 0.26, dx + 0.45, 0.51, hd + 1.0); put(teapot(), T.tenmoku, dx + 0.36, 0.535, hd + 0.96); for (const [a, b] of [[0.5, 1.05], [0.57, 0.95]]) put(bowl(), T.celadon, dx + a, 0.535, hd + b, 0.55); put(tray(), T.ash, dx + 0.1, 0.51, hd + 1.02, 0.8); for (let i = 0; i < 5; i++) put(new THREE.SphereGeometry(0.021, 10, 8), i % 2 ? T.white : T.kaki, dx + 0.06 + (i % 3) * 0.04, 0.543, hd + 1.0 + (i > 2 ? 0.04 : 0)); }
}
