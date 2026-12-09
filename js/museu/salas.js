// As salas do museu, na ala direita do corpo da frente (de quem entra pelo saguão) e no pavilhão da ponta, em fila,
// uma porta atrás da outra (a enfilada dos palácios):
// 1. sem telhado: o caco de barro com o olho pintado (Mênfis) e a moedinha de prata com a coruja (Atenas);
// 2. sem telhado: o pedaço de parede vermelha com a figura dançando (Roma), e as vitrines vazias;
// 3. coberta (o papel não aguentaria a chuva): a gravura da montanha de neve (Japão) e a bateia com a pedrinha (Vila Rica);
// 4. a sala das expedições: o manequim com o chapéu e a jaqueta, os mapas, a bússola, a etiqueta de metal;
// 5. a sala da ampulheta: a vitrine intacta, sozinha, e a areia dourada que sobe.
// As etiquetas das peças estão em branco ou ilegíveis (o catálogo era digital e se perdeu no apagão).
// O que é real: as peças são do tipo que se acha de cada lugar (o olho de Hórus pintado em cerâmica, o tetradracma de
// Atenas com a coruja, a pintura de parede romana de fundo vermelho, a gravura em madeira japonesa do Fuji, a bateia
// das Minas). O museu do futuro, as salas e a ampulheta são inventados.
import * as THREE from 'three';
import { frame } from '../ouropreto/kit.js';
import { pbrSet, toTexture } from '../ouropreto/textures.js';
import { mulberry32 } from '../comum/util.js';
import { PY } from './terreno.js';
import { PAL, SALAS } from './palacio.js';
import { SAG, muro } from './saguao.js';

const R = mulberry32(2018);
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const rr = (a, b) => a + R() * (b - a);
const mancha = (x, px, py, r, cor, a) => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${cor},${a})`); g.addColorStop(1, `rgba(${cor},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };

// ---------------- as peças, desenhadas ----------------
// o caco: barro alaranjado, gasto, com o olho de Hórus (o udjat) pintado em azul e preto
function cacoTex() {
  return toTexture(cv(256, 256, (x, W, H) => {
    x.fillStyle = '#b8683e'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '230,170,120' : '90,44,24'},0.12)`; x.fillRect(R() * W, R() * H, 2 + R() * 6, 2 + R() * 6); }
    x.save(); x.translate(W / 2 + 6, H / 2 - 6); x.lineCap = 'round'; x.lineJoin = 'round';
    x.strokeStyle = '#1c1814'; x.lineWidth = 9; x.beginPath(); x.moveTo(-70, -42); x.quadraticCurveTo(0, -70, 70, -44); x.stroke(); // (a sobrancelha)
    x.fillStyle = '#ece2cc'; x.beginPath(); x.moveTo(-72, 0); x.quadraticCurveTo(0, -42, 66, -4); x.quadraticCurveTo(0, 30, -72, 0); x.fill();
    x.strokeStyle = '#1c1814'; x.lineWidth = 7; x.stroke();
    x.fillStyle = '#1c1814'; x.beginPath(); x.arc(-2, -6, 17, 0, Math.PI * 2); x.fill(); // (a pupila)
    x.strokeStyle = '#2a58a6'; x.lineWidth = 8; x.beginPath(); x.moveTo(66, -4); x.lineTo(100, -2); x.stroke(); // (o traço do canto, em azul)
    x.beginPath(); x.moveTo(-20, 22); x.lineTo(-26, 78); x.stroke(); // (a lágrima, reta)
    x.beginPath(); x.moveTo(14, 20); x.quadraticCurveTo(30, 70, 64, 64); x.quadraticCurveTo(86, 58, 76, 40); x.stroke(); // (a espiral)
    x.restore();
    for (let i = 0; i < 18; i++) mancha(x, R() * W, R() * H, 15 + R() * 40, R() < 0.5 ? '184,104,62' : '60,36,22', 0.35); // (a tinta descascada)
  }));
}
// a moedinha: prata gasta, a coruja de frente com os olhos grandes, o raminho de oliveira e as letras ΑΘΕ
function corujaTex() {
  return toTexture(cv(256, 256, (x, W, H) => {
    const g = x.createRadialGradient(W * 0.4, H * 0.35, 10, W / 2, H / 2, W / 2); g.addColorStop(0, '#e6e4de'); g.addColorStop(1, '#8a8780');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W / 2 - 14, H / 2 + 8);
    x.fillStyle = '#a9a69e'; x.beginPath(); x.ellipse(0, 18, 48, 66, 0, 0, Math.PI * 2); x.fill(); // (o corpo)
    x.strokeStyle = '#5c5a54'; x.lineWidth = 3; x.stroke();
    for (const s of [-1, 1]) { x.fillStyle = '#d6d3cb'; x.beginPath(); x.arc(s * 20, -30, 19, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = '#3e3c38'; x.beginPath(); x.arc(s * 20, -30, 8, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = '#6e6b64'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-30 + i * 4, 10 + i * 12); x.quadraticCurveTo(0, 18 + i * 12, 30 - i * 4, 10 + i * 12); x.stroke(); } // (as penas)
    x.restore();
    x.strokeStyle = '#5c5a54'; x.lineWidth = 4; x.beginPath(); x.moveTo(40, 60); x.quadraticCurveTo(60, 40, 80, 50); x.stroke(); // (a oliveira)
    for (let i = 0; i < 3; i++) { x.fillStyle = '#9a978f'; x.beginPath(); x.ellipse(50 + i * 12, 48 - i * 2, 7, 3, -0.5, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#4e4c46'; x.font = 'bold 34px Georgia, serif'; x.save(); x.translate(W - 46, H / 2 + 10); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.fillText('ΑΘΕ', 0, 0); x.restore();
    for (let i = 0; i < 30; i++) mancha(x, R() * W, R() * H, 10 + R() * 30, '60,58,52', 0.25);
  }));
}
// a parede vermelha: o vermelho de Pompeia, a faixa preta embaixo com o filete amarelo, e uma moça dançando, de véu
function afrescoTex() {
  return toTexture(cv(512, 400, (x, W, H) => {
    x.fillStyle = '#9a2c1e'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '190,80,60' : '70,20,14'},0.1)`; x.fillRect(R() * W, R() * H, 3 + R() * 12, 3 + R() * 12); }
    x.fillStyle = '#1e1612'; x.fillRect(0, H - 70, W, 70); x.fillStyle = '#c8a040'; x.fillRect(0, H - 76, W, 6); x.fillRect(30, 20, 4, H - 96); x.fillRect(W - 34, 20, 4, H - 96);
    x.save(); x.translate(W / 2, H / 2 - 20); x.lineCap = 'round';
    // o véu, num arco por cima da cabeça
    x.strokeStyle = 'rgba(214,196,150,0.85)'; x.lineWidth = 10; x.beginPath(); x.moveTo(-70, -40); x.quadraticCurveTo(-30, -120, 30, -96); x.quadraticCurveTo(70, -80, 76, -20); x.stroke();
    // o corpo e a roupa esvoaçando
    x.fillStyle = '#e2d2a8'; x.beginPath(); x.moveTo(-6, -50); x.quadraticCurveTo(-30, 0, -46, 70); x.quadraticCurveTo(-10, 60, 20, 78); x.quadraticCurveTo(40, 40, 18, -50); x.closePath(); x.fill();
    x.fillStyle = '#c9b07a'; x.beginPath(); x.moveTo(20, 78); x.quadraticCurveTo(60, 60, 84, 84); x.quadraticCurveTo(50, 40, 24, 20); x.fill(); // (a barra da roupa no ar)
    x.strokeStyle = '#d8b08a'; x.lineWidth = 7; x.beginPath(); x.moveTo(-4, -42); x.lineTo(-48, -60); x.lineTo(-70, -40); x.stroke(); x.beginPath(); x.moveTo(14, -42); x.lineTo(50, -54); x.lineTo(76, -22); x.stroke(); // (os braços)
    x.fillStyle = '#d8b08a'; x.beginPath(); x.arc(4, -64, 14, 0, Math.PI * 2); x.fill(); x.fillStyle = '#3a2418'; x.beginPath(); x.arc(8, -72, 10, 0, Math.PI * 2); x.fill(); // (a cabeça e o coque)
    x.strokeStyle = '#d8b08a'; x.lineWidth = 6; x.beginPath(); x.moveTo(-20, 76); x.lineTo(-30, 104); x.stroke(); x.beginPath(); x.moveTo(8, 80); x.lineTo(26, 102); x.stroke(); // (as pernas, na ponta do pé)
    x.restore();
    for (let i = 0; i < 26; i++) mancha(x, R() * W, R() * H, 20 + R() * 70, R() < 0.6 ? '200,190,170' : '40,20,14', 0.3); // (o reboco gasto)
  }));
}
// a gravura: papel fino amarelado, o céu de azul que esmaece (a bokashi), a montanha de cume branco, as nuvens, o lago
function fujiTex() {
  return toTexture(cv(384, 512, (x, W, H) => {
    x.fillStyle = '#e6d8b8'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 30, 0, 230); g.addColorStop(0, '#3e5a86'); g.addColorStop(1, 'rgba(120,150,180,0)'); x.fillStyle = g; x.fillRect(20, 20, W - 40, 220);
    // a montanha
    x.fillStyle = '#4a5a78'; x.beginPath(); x.moveTo(20, 340); x.lineTo(150, 150); x.lineTo(176, 140); x.lineTo(206, 142); x.lineTo(234, 152); x.lineTo(W - 20, 330); x.lineTo(W - 20, 360); x.lineTo(20, 360); x.fill();
    x.fillStyle = '#f2ece0'; x.beginPath(); x.moveTo(150, 150); x.lineTo(176, 140); x.lineTo(206, 142); x.lineTo(234, 152); x.lineTo(256, 186); x.lineTo(240, 178); x.lineTo(232, 198); x.lineTo(214, 180); x.lineTo(200, 204); x.lineTo(186, 182); x.lineTo(168, 200); x.lineTo(158, 180); x.lineTo(132, 186); x.fill(); // (a neve)
    // as nuvens em faixa e o lago
    x.fillStyle = 'rgba(244,238,224,0.92)'; for (const [cx, cy, w] of [[110, 280, 120], [270, 300, 140], [190, 320, 160]]) { x.beginPath(); x.ellipse(cx, cy, w / 2, 14, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#5a7a96'; x.fillRect(20, 360, W - 40, 110); x.strokeStyle = 'rgba(230,226,210,0.6)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(30 + R() * 200, 375 + i * 10); x.lineTo(80 + R() * 260, 375 + i * 10); x.stroke(); }
    x.fillStyle = '#2e3a2a'; x.beginPath(); x.moveTo(20, 470); x.quadraticCurveTo(120, 430, 200, 470); x.fill(); // (a margem de cá)
    x.strokeStyle = '#2a2620'; x.lineWidth = 3; x.strokeRect(20, 20, W - 40, 450);
    x.fillStyle = 'rgba(232,220,190,0.9)'; x.fillRect(W - 70, 34, 36, 110); x.strokeStyle = 'rgba(60,50,40,0.5)'; x.lineWidth = 1; x.strokeRect(W - 70, 34, 36, 110); // (a cartela do título, apagada)
    x.fillStyle = '#a83a2a'; x.fillRect(40, 440, 18, 18); // (o selo)
    for (let i = 0; i < 40; i++) mancha(x, R() * W, R() * H, 10 + R() * 40, '150,120,70', 0.2); // (as manchas do papel velho)
  }));
}
// os mapas desbotados das expedições: o papel, a grade, uma costa e um rio desenhados à mão, a rosa dos ventos
function mapaTex(sem) {
  const Rm = mulberry32(sem);
  return toTexture(cv(512, 384, (x, W, H) => {
    x.fillStyle = '#d8ccaa'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(120,100,70,0.35)'; x.lineWidth = 1; for (let i = 0; i < W; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 48) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
    x.strokeStyle = '#5a4630'; x.lineWidth = 2.5; x.beginPath(); let px = 60 + Rm() * 80, py = 0; x.moveTo(px, py); while (py < H) { px += (Rm() - 0.45) * 40; py += 10 + Rm() * 14; x.lineTo(px, py); } x.stroke(); // (a costa)
    x.strokeStyle = '#4a6a80'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); px = 140 + Rm() * 300; py = Rm() * H; x.moveTo(px, py); for (let i = 0; i < 14; i++) { px += (Rm() - 0.5) * 50; py += (Rm() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); } // (os rios)
    x.fillStyle = 'rgba(70,56,40,0.5)'; for (let i = 0; i < 14; i++) x.fillRect(180 + Rm() * 300, 20 + Rm() * 340, 30 + Rm() * 60, 2); // (as anotações, ilegíveis)
    x.save(); x.translate(W - 70, H - 70); x.strokeStyle = '#5a4630'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 36, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? 22 : 44; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.stroke(); } x.restore();
    for (let i = 0; i < 30; i++) mancha(x, Rm() * W, Rm() * H, 20 + Rm() * 80, '140,110,60', 0.22);
  }));
}
// uma plaqueta de metal com letras gravadas (as que ainda se leem)
function plaquetaTex(linhas, { w = 512, h = 128, fundo = '#9a8656', letra = '#3a2e1a' } = {}) {
  return toTexture(cv(w, h, (x, W, H) => {
    x.fillStyle = fundo; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,240,200' : '40,30,16'},0.08)`; x.fillRect(R() * W, R() * H, 10 + R() * 40, 1 + R() * 2); }
    x.strokeStyle = 'rgba(40,30,16,0.6)'; x.lineWidth = 4; x.strokeRect(6, 6, W - 12, H - 12);
    x.textAlign = 'center'; x.fillStyle = letra;
    linhas.forEach(([t, s], i) => { x.font = `${s}px Georgia, "Times New Roman", serif`; x.fillText(t, W / 2, H / 2 + (i - (linhas.length - 1) / 2) * s * 1.15 + s * 0.35); });
    for (let i = 0; i < 8; i++) mancha(x, R() * W, R() * H, 20 + R() * 40, '50,60,40', 0.25);
  }));
}
// a etiqueta em branco: o cartão desbotado onde só restaram uns riscos (o resto estava no catálogo digital)
function etiquetaTex() {
  return toTexture(cv(256, 160, (x, W, H) => {
    x.fillStyle = '#ddd6c6'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(80,72,60,0.25)'; for (let i = 0; i < 4; i++) x.fillRect(24, 34 + i * 28, 60 + R() * 140, 5);
    x.fillStyle = 'rgba(40,34,28,0.5)'; x.fillRect(W - 60, H - 28, 36, 10); // (o código, a única coisa impressa)
    for (let i = 0; i < 12; i++) mancha(x, R() * W, R() * H, 20 + R() * 50, '150,130,90', 0.3);
  }));
}

// ---------------- os objetos ----------------
const lathe = (pts, seg = 24) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
// um caco: um pedaço de bojo de pote (a parede curva), com a borda quebrada em zigue-zague
function cacoGeo() {
  const s = new THREE.Shape(), n = 13;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.075 + R() * 0.03; const [px, py] = [Math.cos(a) * r * 1.2, Math.sin(a) * r]; i ? s.lineTo(px, py) : s.moveTo(px, py); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 2.2); uv.setXY(i, p.getX(i) / 0.24 + 0.5, p.getY(i) / 0.24 + 0.5); } // (curvo como o bojo do pote)
  g.computeVertexNormals(); return g;
}
function pedacoGeo(w, h, d, uvw, uvh) { // um pedaço de parede de bordas quebradas (o afresco): falta um canto, as bordas em lascas
  const s = new THREE.Shape(), pts = [];
  const contorno = [[-0.5, -0.5], [0.1, -0.5], [0.5, -0.22], [0.47, 0.18], [0.5, 0.5], [-0.12, 0.47], [-0.44, 0.3], [-0.5, -0.05]];
  contorno.forEach(([ax, ay], i) => { const [bx, by] = contorno[(i + 1) % contorno.length]; for (let k = 0; k < 4; k++) { const t = k / 4, j = k ? 0.035 : 0; pts.push([(ax + (bx - ax) * t) * w + (R() - 0.5) * j, (ay + (by - ay) * t) * h + (R() - 0.5) * j]); } });
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / uvw + 0.5, p.getY(i) / uvh + 0.5);
  return g;
}

export function buildSalas(scene, tex, palacio) {
  const P = tex.pbr, M0 = palacio.M, MS = palacio.saguao.M, B = palacio.B, f = frame(B, 0, PY, 0, Math.PI), Y = PAL.y;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  const Y0 = SAG.Y0, ZF = -0.9, ZB = -15, TETO = Y.n1 - 0.2;
  const { x0: X0, x1: X1, caiu: XC } = SALAS;
  // nas salas cobertas a luz é pouca: as mesmas paredes e o mesmo piso, mais escuros (a luz que não chega)
  const M = {
    sombra: MS.dentro.clone(), pisoSombra: MS.piso.clone(),
    madeira: std({ ...pbrSet(P.madeira_clara, 1), color: 0x6a4a34 }), madeiraEsc: std({ ...pbrSet(P.madeira_clara, 1), color: 0x3a2618 }),
    vidro: std({ color: 0xd8e4e0, transparent: true, opacity: 0.14, roughness: 0.08, metalness: 0.1, depthWrite: false }),
    embacado: std({ color: 0xd4d8d0, transparent: true, opacity: 0.42, roughness: 0.9, depthWrite: false }),
    latao: std({ color: 0xa8884e, metalness: 0.8, roughness: 0.4 }), ferro: M0.ferro,
    veludo: std({ color: 0x2e2a30, roughness: 1 }),
    caco: std({ map: cacoTex(), roughness: 0.85 }), coruja: std({ map: corujaTex(), metalness: 0.7, roughness: 0.35 }), prata: std({ color: 0xa6a49e, metalness: 0.75, roughness: 0.4 }),
    afresco: std({ map: afrescoTex(), roughness: 0.95 }), reboco: std({ color: 0xc8bca4, roughness: 1 }),
    fuji: std({ map: fujiTex(), roughness: 0.9 }), etiqueta: std({ map: etiquetaTex(), roughness: 0.9 }),
    bateia: std({ ...pbrSet(P.madeira_clara, 1), color: 0x8a6a4a }), ouro: std({ color: 0xd8a83a, metalness: 1, roughness: 0.3 }),
    couro: std({ color: 0x5a3824, roughness: 0.7 }), feltro: std({ color: 0x4a3324, roughness: 0.95 }), linho: std({ color: 0xcfc4ae, roughness: 1 }),
    papel: [mapaTex(11), mapaTex(23), mapaTex(37)].map((map) => std({ map, roughness: 0.95 })),
    expedicoes: std({ map: plaquetaTex([['Expedições científicas do Museu', 46]]), metalness: 0.6, roughness: 0.45 }),
    origem: std({ map: plaquetaTex([['Origem desconhecida', 50]], { w: 512, h: 112 }), metalness: 0.6, roughness: 0.45 }),
  };
  M.sombra.color.set(0xb8ae98); M.pisoSombra.color.set(0xc4b49a); M.madeira.userData.uv = { s: 1.5 }; M.madeiraEsc.userData.uv = { s: 1.5 }; M.bateia.userData.uv = { s: 0.6 };
  for (const k of ['vidro', 'embacado']) M[k].userData.noBack = true;
  const pecas = {};
  const W = (x, z, y = 0) => { const [wx, wz] = f.W(x, z); return { x: wx, z: wz, y: PY + y }; };

  // ---- o piso de todas as salas e o teto das cobertas ----
  f.box(MS.piso, XC - X0 - 0.1, Y0, ZF - ZB, (X0 + 0.1 + XC) / 2, 0, (ZF + ZB) / 2, { noGround: true });
  f.box(M.pisoSombra, X1 - XC, Y0, ZF - ZB, (XC + X1) / 2, 0, (ZF + ZB) / 2, { noGround: true });
  f.solid((X0 + X1) / 2, (ZF + ZB) / 2, X1 - X0, ZF - ZB, -0.5, Y0, true);
  f.box(M.sombra, X1 - XC, 0.3, ZF - ZB + 0.2, (XC + X1) / 2, TETO, (ZF + ZB) / 2, { noGround: true });
  f.box(MS.piso, 0.62, Y0, 2.2, SAG.X + 0.25, 0, -4.2, { noGround: true }); f.solid(SAG.X + 0.25, -4.2, 0.7, 2.2, -0.5, Y0, true); // (a soleira da porta do saguão)

  // ---- as paredes: o forro da fachada por dentro, o fundo, as divisões com as portas em fila e a ponta do pavilhão ----
  const ALA = PAL.ala, PV = PAL.pav;
  const vaosAla = Array.from({ length: ALA.vaos }, (_, i) => ALA.x0 + ((ALA.x1 - ALA.x0) / ALA.vaos) * (i + 0.5));
  const vaosPav = Array.from({ length: PV.vaos }, (_, i) => PV.x0 + ((PV.x1 - PV.x0) / PV.vaos) * (i + 0.5));
  { const v = [];
    for (const c of vaosAla) { v.push({ c, w: 1.5, y0: 1.7, y1: 4.7 }); if (c < XC) { v.push({ c, w: 1.5, y0: Y.n1 + 0.15, y1: Y.n1 + 3.65 }); v.push({ c, w: 1.3, y0: Y.n2 + 0.9, y1: Y.n2 + 3.3 }); } }
    for (const c of vaosPav) v.push({ c, w: 1.9, y0: 1.2, y1: TETO });
    muro(f, MS.dentro, 'x', ZF - 0.03, X0 + 0.1, XC, 0.06, v.filter((q) => q.c < XC), () => Y.cimalha, Y0);
    muro(f, M.sombra, 'x', ZF - 0.03, XC, X1, 0.06, v.filter((q) => q.c > XC), () => TETO, Y0); }
  { const quebra = (u) => 14.5 + 2.5 * Math.abs(Math.sin(u * 0.7 + 1)) + rr(-0.4, 0.4);
    muro(f, MS.dentro, 'x', ZB - 0.4, X0 + 0.1, XC, 0.8, [16, 25].map((c) => ({ c, w: 1.6, y0: Y.n1 + 0.4, y1: Y.n1 + 3.6 })), quebra);
    muro(f, M.sombra, 'x', ZB - 0.4, XC, X1, 0.8, [], () => TETO); }
  // a ponta do pavilhão: as três janelas do térreo
  muro(f, M.sombra, 'z', X1 - 0.03 + 0.02, ZB, ZF, 0.06, [-2.58, -7.95, -13.32].map((c) => ({ c, w: 1.5, y0: 1.7, y1: 4.7 })), () => TETO, Y0);
  // as divisões: a porta de cada uma na mesma linha da porta do saguão (z = -4,2)
  const DIV = [20.5, XC, PV.x0, 44.3];
  for (const x of DIV) {
    const alta = x === XC ? () => Y.topo - 0.3 : x < XC ? (u) => 12 + 3 * Math.abs(Math.sin(u * 0.9 + x)) : () => TETO;
    muro(f, x < XC ? MS.dentro : M.sombra, 'z', x, ZB, ZF, x === PV.x0 ? 0.9 : 0.4, [{ c: -4.2, w: 2.0, y0: 0, y1: Y0 + 3.6 }], alta);
    f.box(M0.friso, 0.12, 0.25, 2.3, x + (x < XC ? -0.24 : 0.24) * (x === PV.x0 ? 1.8 : 1), Y0 + 3.6, -4.2, { noGround: true }); // (a verga clara da porta)
  }
  // os tocos das vigas do andar nobre nas salas sem teto
  for (const zq of [ZF - 0.06, ZB]) for (let x = X0 + 0.8; x < XC - 0.5; x += 0.9) { if (R() < 0.35 || (zq > -1 && vaosAla.some((c) => Math.abs(x - c) < 1.1))) continue; const l = rr(0.25, 1); f.box(M0.carvao, 0.2, 0.28, l, x, Y.n1 - 0.35, zq + (zq > -1 ? -l / 2 : l / 2), { noGround: true }); }

  // ---- as vitrines ----
  // base de madeira escura, o tampo de vidro com a armação de latão; quebrada (faltam vidros, cacos no chão) ou embaçada
  const vitrine = (x, z, { w = 1.1, d = 0.7, hb = 0.9, hv = 0.55, estado = 'quebrada', ry = 0 } = {}) => {
    const g = frame(B, ...(() => { const p = W(x, z); return [p.x, PY, p.z]; })(), Math.PI + ry);
    g.box(M.madeiraEsc, w, hb - 0.05, d, 0, Y0, 0, { noGround: true }); g.box(M.madeira, w + 0.06, 0.05, d + 0.06, 0, Y0 + hb - 0.05, 0, { noGround: true });
    g.box(M.veludo, w - 0.04, 0.02, d - 0.04, 0, Y0 + hb, 0, { noGround: true });
    const yt = Y0 + hb; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(M.latao, 0.025, hv, 0.025, sx * (w / 2 - 0.012), yt, sz * (d / 2 - 0.012), { noGround: true });
    for (const s of [-1, 1]) { g.box(M.latao, w, 0.025, 0.025, 0, yt + hv - 0.025, s * (d / 2 - 0.012), { noGround: true }); g.box(M.latao, 0.025, 0.025, d, s * (w / 2 - 0.012), yt + hv - 0.025, 0, { noGround: true }); }
    const vid = estado === 'embacada' ? M.embacado : M.vidro, faces = [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]];
    faces.forEach(([px, pz, l, lado], i) => { if (estado === 'quebrada' && (i === 0 || R() < 0.3)) return; g.box(vid, lado ? 0.006 : l, hv, lado ? l : 0.006, px, yt, pz, { noGround: true, uv: false }); });
    if (estado !== 'quebrada' || R() < 0.5) g.box(vid, w, 0.006, d, 0, yt + hv, 0, { noGround: true, uv: false });
    if (estado === 'quebrada') for (let k = 0; k < 9; k++) g.box(M.vidro, rr(0.05, 0.2), 0.006, rr(0.04, 0.15), rr(-w / 2 - 0.4, w / 2 + 0.4), Y0 + 0.004, d / 2 + rr(0.05, 0.6), { noGround: true, ry: R() * 3, uv: false });
    g.solid(0, 0, w + 0.1, d + 0.1, -0.5, Y0 + hb + hv);
    return { g, yt, w, d };
  };
  // as etiquetas em branco (o catálogo era digital); etq guarda onde cada uma está, para a etiqueta escrita por ele no final (js/museu/final.js)
  const etq = {}, marca = (id, F, x, y, z, rx) => { etq[id] = F.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationX(rx)); };
  const etiqueta = (g, yt, d, id) => { g.geo(new THREE.PlaneGeometry(0.16, 0.1).rotateX(-1.1), M.etiqueta, 0, yt + 0.03, d / 2 - 0.09, { uv: false }); if (id) marca(id, g.F, 0, yt + 0.03, d / 2 - 0.09, -1.1); };

  // sala 1: o caco com o olho e a moedinha da coruja (e uma vitrine vazia, de vidro quebrado)
  { const v = vitrine(15.2, -8.6, { estado: 'quebrada' });
    v.g.box(M.ferro, 0.012, 0.09, 0.012, 0, v.yt, 0, { noGround: true }); // (o suporte de arame)
    v.g.geo(cacoGeo(), M.caco, 0, v.yt + 0.17, 0.02, { rx: -0.25, uv: false }); etiqueta(v.g, v.yt, v.d, 'caco');
    pecas.caco = W(15.2, -8.6, v.yt + 0.17); }
  { const v = vitrine(18.6, -11.6, { estado: 'inteira', w: 0.7, d: 0.6 });
    v.g.geo(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 32), M.linho, 0, v.yt + 0.026, 0.02, { uv: false }); // (o disquinho claro onde a moeda está deitada)
    v.g.geo(new THREE.CylinderGeometry(0.0125, 0.0125, 0.003, 32), M.prata, 0, v.yt + 0.0335, 0.02, { uv: false });
    v.g.geo(new THREE.CircleGeometry(0.0123, 32).rotateX(-Math.PI / 2), M.coruja, 0, v.yt + 0.0352, 0.02, { ry: 0.4, uv: false }); etiqueta(v.g, v.yt, v.d, 'coruja');
    pecas.coruja = W(18.6, -11.6, v.yt + 0.04); }
  vitrine(15.4, -12.6, { estado: 'quebrada' }); vitrine(18.8, -7.4, { estado: 'quebrada', w: 0.8 });

  // sala 2: o pedaço de parede vermelha, preso num suporte de ferro, e as vitrines vazias
  { const x = 25.2, z = -11.4, w = 0.7, h = 0.55;
    f.box(M.madeiraEsc, 0.9, 0.08, 0.5, x, Y0, z, { noGround: true }); for (const s of [-1, 1]) f.box(M.ferro, 0.04, 1.0, 0.04, x + s * 0.3, Y0 + 0.08, z - 0.1, { noGround: true, rx: 0.12 });
    f.box(M.veludo, 0.95, 0.8, 0.04, x, Y0 + 0.95, z - 0.14, { noGround: true, rx: 0.12 }); // (o painel de feltro escuro, inclinado, onde o pedaço está preso)
    const pg = pedacoGeo(w, h, 0.07, w + 0.1, h + 0.1); f.geo(pg, M.reboco, x, Y0 + 1.33, z - 0.11, { rx: 0.12, uv: false }); // (o reboco grosso, nas bordas quebradas)
    f.geo(((g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (w + 0.1) + 0.5, p.getY(i) / (h + 0.1) + 0.5); return g; })(new THREE.ShapeGeometry(pg.parameters.shapes).translate(0, 0, 0.071)), M.afresco, x, Y0 + 1.33, z - 0.11, { rx: 0.12, uv: false });
    f.geo(new THREE.PlaneGeometry(0.16, 0.1), M.etiqueta, x + 0.34, Y0 + 1.02, z - 0.112, { rx: 0.12, uv: false }); marca('afresco', f.F, x + 0.34, Y0 + 1.02, z - 0.112, 0.12);
    f.solid(x, z, 1, 0.6, -0.5, Y0 + 1.8); pecas.afresco = W(x, z, Y0 + 1.33); }
  vitrine(22.4, -9.0, { estado: 'quebrada' }); vitrine(27.8, -8.6, { estado: 'quebrada', w: 0.9 }); vitrine(22.6, -12.8, { estado: 'embacada' });
  for (let i = 0; i < 3; i++) f.box(M.madeiraEsc, rr(0.6, 1.2), 0.05, 0.6, rr(21.5, 29), Y0, rr(-14, -6), { noGround: true, ry: R() * 3 }); // (tampos de vitrine caídos)

  // sala 3 (coberta): a gravura num quadro na parede do fundo, atrás do vidro embaçado, e a bateia numa vitrine baixa
  { const x = 33.4, z = ZB + 0.04, w = 0.6, h = 0.8;
    f.box(M.madeiraEsc, w + 0.14, h + 0.14, 0.05, x, Y0 + 1.25, z, { noGround: true });
    f.geo(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), M.fuji, x, Y0 + 1.32, z + 0.052, { uv: false });
    f.geo(new THREE.PlaneGeometry(w + 0.08, h + 0.08).translate(0, h / 2, 0), M.vidro, x, Y0 + 1.28, z + 0.07, { uv: false });
    f.geo(new THREE.PlaneGeometry(0.16, 0.1), M.etiqueta, x + 0.52, Y0 + 1.4, z - 0.028, { uv: false }); marca('fuji', f.F, x + 0.52, Y0 + 1.4, z - 0.028, 0); /* (rente à parede) */
    pecas.fuji = W(x, z, Y0 + 1.6); }
  { const v = vitrine(33.6, -8.2, { estado: 'inteira', w: 1.2, d: 1.0, hb: 0.6, hv: 0.4 });
    v.g.geo(lathe([[0.001, 0], [0.05, 0], [0.2, 0.06], [0.27, 0.1], [0.28, 0.115], [0.27, 0.12], [0.2, 0.075], [0.05, 0.015], [0.001, 0.015]], 28), M.bateia, 0, v.yt + 0.01, 0, { uv: false });
    v.g.geo(new THREE.IcosahedronGeometry(0.009, 0), M.ouro, 0.03, v.yt + 0.03, 0.02, { uv: false }); etiqueta(v.g, v.yt, v.d, 'bateia');
    pecas.bateia = W(33.6, -8.2, v.yt + 0.05); }
  vitrine(34.4, -12.0, { estado: 'embacada', w: 0.9 });

  // sala 4: as expedições — o manequim com a jaqueta de couro e o chapéu, a mesa com os mapas e a bússola, a etiqueta de metal
  let roupa; // (a jaqueta e o chapéu, fora do lote estático: saem do manequim quando o viajante os veste — js/museu/prologo.js)
  { const x = 40.2, z = -9.6;
    roupa = new THREE.Group(); { const p = W(x, z); roupa.position.set(p.x, PY, p.z); roupa.rotation.y = Math.PI; } scene.add(roupa);
    const peca = (g, mat, lx, ly, lz, o = {}) => { const m = new THREE.Mesh(g, mat); m.position.set(lx - x, ly, lz - z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); m.scale.set(1, 1, o.sz || 1); m.castShadow = true; m.receiveShadow = true; roupa.add(m); };
    f.box(M.ferro, 0.36, 0.03, 0.36, x, Y0, z, { noGround: true }); f.box(M.ferro, 0.03, 1.0, 0.03, x, Y0 + 0.03, z, { noGround: true });
    f.geo(lathe([[0.001, 0], [0.13, 0], [0.16, 0.12], [0.15, 0.3], [0.17, 0.48], [0.19, 0.56], [0.14, 0.62], [0.06, 0.65], [0.05, 0.72], [0.001, 0.72]], 18), M.linho, x, Y0 + 1.0, z, { sz: 0.72, uv: false }); // (o busto de linho)
    peca(lathe([[0.001, 0.02], [0.15, 0.02], [0.18, 0.14], [0.17, 0.3], [0.19, 0.48], [0.215, 0.57], [0.15, 0.63], [0.09, 0.66], [0.001, 0.66]], 18), M.couro, x, Y0 + 0.96, z, { sz: 0.78 }); // (a jaqueta de couro, por cima)
    for (const s of [-1, 1]) { peca(new THREE.CylinderGeometry(0.055, 0.065, 0.56, 10), M.couro, x + s * 0.235, Y0 + 1.3, z, { rz: s * 0.08 }); // (as mangas, caídas)
      peca(new THREE.BoxGeometry(0.09, 0.2, 0.03), M.couro, x + s * 0.06, Y0 + 1.58, z + 0.13, { rz: s * 0.35 }); } // (a gola)
    f.geo(new THREE.SphereGeometry(0.1, 14, 10).scale(0.85, 1.15, 1), M.linho, x, Y0 + 1.78, z, { uv: false }); f.box(M.ferro, 0.025, 0.08, 0.025, x, Y0 + 1.66, z, { noGround: true }); // (a cabeça de manequim)
    peca(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 28), M.feltro, x, Y0 + 1.835, z); // (a aba do chapéu)
    peca(lathe([[0.1, 0], [0.105, 0.08], [0.09, 0.12], [0.04, 0.135], [0.001, 0.13]], 20), M.feltro, x, Y0 + 1.835, z);
    peca(new THREE.CylinderGeometry(0.104, 0.104, 0.022, 20, 1, true), M.couro, x, Y0 + 1.85, z); // (a fita)
    f.solid(x, z, 0.6, 0.5, -0.5, Y0 + 2); pecas.manequim = W(x, z, Y0 + 1.4);
    // a etiqueta de metal, num pedestal ao lado
    f.box(M.ferro, 0.04, 1.0, 0.04, x + 0.7, Y0, z + 0.2, { noGround: true });
    f.geo(new THREE.PlaneGeometry(0.4, 0.1).rotateX(-0.5), M.expedicoes, x + 0.7, Y0 + 1.03, z + 0.22, { uv: false }); f.box(M.latao, 0.42, 0.012, 0.1, x + 0.7, Y0 + 0.99, z + 0.2, { noGround: true, rx: -0.5 }); }
  { const x = 42.6, z = -12.6; // a mesa, os mapas abertos e a bússola de latão
    f.box(M.madeira, 1.8, 0.06, 0.95, x, Y0 + 0.76, z, { noGround: true }); for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) f.box(M.madeiraEsc, 0.07, 0.76, 0.07, x + sx * 0.82, Y0, z + sz * 0.4, { noGround: true });
    f.geo(new THREE.PlaneGeometry(0.75, 0.55).rotateX(-Math.PI / 2), M.papel[0], x - 0.35, Y0 + 0.825, z + 0.05, { ry: 0.15, uv: false });
    f.geo(new THREE.PlaneGeometry(0.6, 0.45).rotateX(-Math.PI / 2), M.papel[1], x + 0.45, Y0 + 0.83, z - 0.1, { ry: -0.3, uv: false });
    f.geo(new THREE.CylinderGeometry(0.06, 0.065, 0.025, 24), M.latao, x + 0.35, Y0 + 0.83, z + 0.22, { uv: false });
    f.geo(new THREE.CircleGeometry(0.052, 24).rotateX(-Math.PI / 2), M.linho, x + 0.35, Y0 + 0.8565, z + 0.22, { uv: false });
    f.box(M.ferro, 0.008, 0.004, 0.09, x + 0.35, Y0 + 0.858, z + 0.22, { noGround: true, ry: 0.6 }); // (a agulha)
    f.solid(x, z, 1.9, 1.0, -0.5, Y0 + 0.85); pecas.bussola = W(x + 0.35, z + 0.22, Y0 + 0.85); }
  // os mapas na parede do fundo e o baú
  [[38.6, 0.9, 0.7], [40.4, 1.1, 0.8], [42.6, 0.8, 0.6]].forEach(([x, w, h], i) => { f.box(M.madeiraEsc, w + 0.08, h + 0.08, 0.04, x, Y0 + 1.6, ZB + 0.02, { noGround: true }); f.geo(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), M.papel[i], x, Y0 + 1.64, ZB + 0.045, { uv: false }); });
  f.box(M.madeiraEsc, 0.9, 0.5, 0.5, 43.4, Y0, -7.0, { noGround: true, ry: 0.2 }); f.box(M.latao, 0.92, 0.04, 0.52, 43.4, Y0 + 0.44, -7.0, { noGround: true, ry: 0.2 }); f.solid(43.4, -7, 1, 0.65, -0.5, Y0 + 0.5);

  // sala 5: a ampulheta, sozinha numa vitrine intacta
  const AX = 47.7, AZ = -9.2;
  const va = vitrine(AX, AZ, { estado: 'inteira', w: 0.8, d: 0.8, hb: 0.95, hv: 0.75 });
  va.g.geo(new THREE.PlaneGeometry(0.22, 0.05).rotateX(-1.1), M.origem, 0, va.yt + 0.025, va.d / 2 - 0.09, { uv: false });
  // a ampulheta: dois discos de madeira escura, três colunas torneadas, o vidro em duas bolhas e a areia
  const amp = new THREE.Group(), ya = va.yt + 0.02, H = 0.42;
  const madeiraA = std({ color: 0x2e1c12, roughness: 0.55 });
  for (const y of [0, H - 0.03]) amp.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 32).translate(0, y + 0.015, 0), madeiraA));
  const coluna = lathe([[0.012, 0], [0.016, 0.03], [0.01, 0.08], [0.016, 0.18], [0.01, 0.28], [0.016, 0.33], [0.012, 0.36]], 10).translate(0, 0.03, 0);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(coluna, madeiraA), a = i * Math.PI * 2 / 3; m.position.set(Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095); amp.add(m); }
  const perfil = []; for (let i = 0; i <= 24; i++) { const t = i / 24, y = 0.03 + t * 0.36, r = 0.012 + 0.07 * Math.pow(Math.abs(Math.sin(t * Math.PI)), 0.8) * (1 - 0.85 * Math.exp(-((t - 0.5) ** 2) / 0.004)); perfil.push([Math.max(0.008, r), y]); }
  const vidroA = std({ color: 0xe8f0f0, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
  amp.add(new THREE.Mesh(lathe(perfil, 28), vidroA));
  const areiaM = std({ color: 0xd9a640, emissive: 0x7a4a10, emissiveIntensity: 0.9, roughness: 0.6 });
  amp.add(new THREE.Mesh(lathe([[0.001, 0.04], [0.06, 0.04], [0.045, 0.06], [0.02, 0.075], [0.001, 0.08]], 20), areiaM)); // (o pouco que sobrou embaixo)
  amp.add(new THREE.Mesh(lathe([[0.001, 0.38], [0.065, 0.375], [0.07, 0.36], [0.05, 0.33], [0.02, 0.31], [0.001, 0.3]], 20), areiaM)); // (a areia que subiu e se juntou no alto)
  // o fio de areia subindo pelo gargalo: grãos que nascem embaixo e somem em cima
  const NG = 40, gp = new Float32Array(NG * 3), gv = Array.from({ length: NG }, () => R());
  const graos = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(gp, 3)), new THREE.PointsMaterial({ color: 0xffd070, size: 0.006, sizeAttenuation: true }));
  amp.add(graos);
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xffb040, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  brilho.scale.set(0.9, 0.9, 1); brilho.position.y = 0.21; amp.add(brilho);
  const luz = new THREE.PointLight(0xffb050, 1.2, 4, 2); luz.position.y = 0.25; amp.add(luz);
  const pa = W(AX, AZ, ya); amp.position.set(pa.x, pa.y, pa.z); scene.add(amp);
  pecas.ampulheta = { ...pa, y: pa.y + 0.21 };

  // ---- o que caiu e o que nasceu ----
  for (let i = 0; i < 60; i++) { const x = rr(X0 + 0.5, X1 - 0.5), z = rr(ZB + 0.4, ZF - 0.4); if (Math.abs(z + 4.2) < 1.2) continue; if (Object.values(pecas).some((p) => Math.hypot(-p.x - x, -p.z - z) < 1.2)) continue;
    f.box(R() < 0.5 ? MS.dentro : R() < 0.5 ? M0.friso : MS.tijolo, rr(0.08, 0.4), rr(0.03, 0.1), rr(0.08, 0.3), x, Y0, z, { noGround: true, ry: R() * 3 }); }
  f.box(M0.carvao, 0.24, 0.3, 5.2, 24.0, Y0, -5.6, { noGround: true, ry: 1.35 }); f.box(M0.carvao, 0.24, 0.3, 4.0, 13.4, Y0, -12.4, { noGround: true, ry: 0.4 });
  for (let i = 0; i < 220; i++) { const x = rr(X0 + 0.3, XC - 0.3), z = rr(ZB + 0.3, ZF - 0.3), junto = Math.min(x - X0, XC - x, z - ZB, ZF - z);
    if (junto > 2 && R() < 0.75) continue; if (Math.abs(z + 4.2) < 1 && R() < 0.8) continue; const p = W(x, z, Y0 - 0.04); palacio.capim.push({ ...p, s: rr(0.35, 0.7), sy: rr(0.3, 0.8), ry: R() * 6 }); }
  { const p = W(26.8, -13.2); palacio.arvores.push({ x: p.x, z: p.z, y: PY + Y0 + 0.3, s: 0.5 }); } // (a árvore que nasceu na sala 2)

  palacio.pecas = pecas;
  const t0 = R() * 10;
  return {
    pecas, M, roupa, amp, brilho, luz, etq,
    update(dt, t) { // a areia sobe: cada grão vai do fundo ao alto do gargalo e recomeça
      for (let i = 0; i < NG; i++) { const k = (gv[i] + (t + t0) * 0.35) % 1, y = 0.08 + k * 0.23, r = 0.003 * Math.sin(i * 7.1 + t * 3); gp[i * 3] = r * Math.cos(i); gp[i * 3 + 1] = y; gp[i * 3 + 2] = r * Math.sin(i); }
      graos.geometry.attributes.position.needsUpdate = true;
      if (!amp.userData.pega) { brilho.material.opacity = 0.3 + 0.08 * Math.sin(t * 1.7); luz.intensity = 1.1 + 0.2 * Math.sin(t * 1.7); } // (quando ele pega, quem acende é o prólogo)
    },
  };
}
