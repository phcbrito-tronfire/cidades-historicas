// A entrada do museu: a escadaria de granito diante das três portas, a placa de bronze verde de tempo e o saguão,
// sem teto nenhum (os dois andares de cima caíram), com o Bendegó no meio, no pedestal de mármore claro.
// O que é real: o Bendegó (5,36 t de ferro, achado no sertão da Bahia em 1784, no Museu Nacional desde 1888) ficava
// no saguão, logo depois da entrada principal, sobre um pedestal de mármore claro com a origem e o ano gravados; tem
// 2,15 × 1,50 × 0,65 m, achatado, com forma de sela, a casca cheia de covinhas (os regmagliptos) e o alto gasto e
// brilhante de tanta mão que passou nele. Passou pelo incêndio de 2018 sem estrago.
// O resto é o futuro: a placa da reconstrução, o saguão sem teto, as vigas queimadas, o entulho, o mato e uma árvore.
// Quadro local (o mesmo do palácio): x ao longo da fachada, z para fora (o parque), y a partir da esplanada (PY).
import * as THREE from 'three';
import { frame } from '../ouropreto/kit.js';
import { pbrSet, toTexture } from '../ouropreto/textures.js';
import { addCircle } from '../comum/collision.js';
import { mulberry32, fbm } from '../comum/util.js';
import { PY } from './terreno.js';
import { PAL, BALAUSTRE } from './palacio.js';

const R = mulberry32(1888); // (1888: o ano em que o Bendegó chegou ao museu)
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const rr = (a, b) => a + R() * (b - a);

// as medidas do saguão (x de -X a X, z de -Z1 a -Z0; o piso a Y0 acima da esplanada, na altura da soleira)
export const SAG = { X: 11, Z0: 0.9, Z1: 15, Y0: 0.6, bendego: { x: 0, z: -5.2 } };

// ---------------- texturas ----------------
// a placa: bronze escuro, as letras em relevo (mais claras, gastas pela mão) e o verde do zinabre escorrendo
function placaTex() {
  return toTexture(cv(1024, 716, (x, W, H) => {
    x.fillStyle = '#4a3a24'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '90,72,44' : '40,30,18'},0.25)`; x.fillRect(R() * W, R() * H, 3 + R() * 6, 2 + R() * 4); }
    // a moldura em relevo
    x.strokeStyle = '#8a7244'; x.lineWidth = 14; x.strokeRect(22, 22, W - 44, H - 44);
    x.strokeStyle = 'rgba(20,14,8,0.8)'; x.lineWidth = 4; x.strokeRect(34, 34, W - 68, H - 68);
    const linhas = [
      ['MUSEU NACIONAL', 64, 118], ['PAÇO DE SÃO CRISTÓVÃO', 36, 178],
      ['Residência da família real e, depois, da família', 34, 272], ['imperial, de 1808 a 1889. Sede do Museu Nacional,', 34, 318],
      ['criado em 1818, desde 1892.', 34, 364],
      ['Reconstruído após o incêndio', 38, 470], ['de 2 de setembro de 2018 e devolvido ao público.', 34, 520],
    ];
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const [t, s, y] of linhas) {
      x.font = `${s > 40 ? 'bold ' : ''}${s}px Georgia, "Times New Roman", serif`;
      x.fillStyle = 'rgba(16,10,4,0.85)'; x.fillText(t, W / 2 + 2, y + 3); // (a sombra do relevo)
      x.fillStyle = '#d2b26c'; x.fillText(t, W / 2, y);
    }
    x.fillStyle = '#8a7244'; x.fillRect(W / 2 - 150, 210, 300, 4); x.fillRect(W / 2 - 150, 392, 300, 4);
    // o zinabre: verde-azulado, mais forte embaixo das letras e escorrendo das bordas
    for (let i = 0; i < 16; i++) { const px = R() * W, py = R() * H * 0.6, w = 30 + R() * 60, h = 120 + R() * 300;
      const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, 'rgba(96,160,132,0.35)'); g.addColorStop(1, 'rgba(96,160,132,0)');
      x.fillStyle = g; x.fillRect(px, py, w, h); }
    for (let i = 0; i < 40; i++) { const px = R() * W, py = R() * H, r = 20 + R() * 70, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(110,172,140,0.45)'); g.addColorStop(1, 'rgba(110,172,140,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }));
}
// a gravação no pedestal: letras fundas, cinza, no mármore
function gravacaoTex() {
  return toTexture(cv(1024, 192, (x, W, H) => {
    x.fillStyle = '#dcd6cb'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '120,110,96'},0.08)`; x.fillRect(R() * W, R() * H, 20 + R() * 60, 1 + R() * 2); }
    x.textAlign = 'center'; x.font = 'bold 64px Georgia, "Times New Roman", serif';
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText('METEORITO DO BENDEGÓ', W / 2 + 2, 86);
    x.fillStyle = '#4e4840'; x.fillText('METEORITO DO BENDEGÓ', W / 2, 84);
    x.font = '42px Georgia, "Times New Roman", serif';
    x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText('BAHIA · 1888', W / 2 + 2, 150);
    x.fillStyle = '#4e4840'; x.fillText('BAHIA · 1888', W / 2, 148);
    for (let i = 0; i < 40; i++) { const px = R() * W, py = R() * H, r = 30 + R() * 80, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(60,50,40,0.18)'); g.addColorStop(1, 'rgba(60,50,40,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }));
}
// as paredes de dentro: o reboco claro do salão, enegrecido pela fumaça em nuvens largas (mais no alto), e o mofo
function dentroTex() {
  return toTexture(cv(512, 1024, (x, W, H) => {
    x.fillStyle = '#d2c6ae'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2400; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,250,240' : '90,80,68'},0.05)`; x.fillRect(R() * W, R() * H, 4 + R() * 18, 4 + R() * 18); }
    for (let i = 0; i < 45; i++) { const px = R() * W, py = R() * H, r = 60 + R() * 220, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(40,36,32,${0.15 + R() * 0.25})`); g.addColorStop(1, 'rgba(40,36,32,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    for (let i = 0; i < 14; i++) { const px = R() * W, py = R() * H, w = 10 + R() * 30, h = 120 + R() * 300;
      const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, 'rgba(50,44,36,0.22)'); g.addColorStop(1, 'rgba(50,44,36,0)'); x.fillStyle = g; x.fillRect(px, py, w, h); }
    for (let i = 0; i < 24; i++) { const px = R() * W, py = R() * H, r = 20 + R() * 80, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(76,90,56,0.3)'); g.addColorStop(1, 'rgba(76,90,56,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }));
}
// o piso: lajes de mármore de 80 cm, encardidas, com as juntas cheias de terra, a fuligem e umas poucas rachaduras
function pisoTex() {
  return toTexture(cv(512, 512, (x, W, H) => {
    const n = 5, s = W / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 178 + R() * 22; x.fillStyle = `rgb(${v + 8},${v + 2},${v - 12})`; x.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 4; k++) { x.strokeStyle = `rgba(130,120,108,${0.1 + R() * 0.15})`; x.lineWidth = 1 + R() * 2; x.beginPath(); let px = i * s + R() * s, py = j * s + R() * s; x.moveTo(px, py); for (let q = 0; q < 5; q++) { px += (R() - 0.5) * 40; py += (R() - 0.3) * 30; x.lineTo(px, py); } x.stroke(); } } // (os veios)
    for (let i = 0; i < 70; i++) { const px = R() * W, py = R() * H, r = 25 + R() * 110, g = x.createRadialGradient(px, py, 0, px, py, r);
      const c = R() < 0.6 ? '96,80,58' : '40,36,30'; g.addColorStop(0, `rgba(${c},${0.18 + R() * 0.3})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    x.strokeStyle = 'rgba(70,60,46,0.7)'; x.lineWidth = 2; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, H); x.stroke(); x.beginPath(); x.moveTo(0, i * s); x.lineTo(W, i * s); x.stroke(); }
    for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(50,42,34,0.45)'; x.lineWidth = 1.2; x.beginPath(); let px = R() * W, py = R() * H; x.moveTo(px, py); for (let q = 0; q < 4; q++) { px += (R() - 0.5) * 50; py += (R() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); } // (as rachaduras)
  }));
}
// o mármore claro (do pedestal e da escadaria de dentro): branco-acinzentado, com os veios e a sujeira nas juntas
function marmoreTex() {
  return toTexture(cv(512, 512, (x, W, H) => {
    x.fillStyle = '#d9d3c7'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '140,132,120'},0.07)`; x.fillRect(R() * W, R() * H, 6 + R() * 30, 3 + R() * 10); }
    x.lineCap = 'round';
    for (let i = 0; i < 14; i++) { x.strokeStyle = `rgba(120,114,104,${0.12 + R() * 0.3})`; x.lineWidth = 0.8 + R() * 2.2; x.beginPath(); let px = R() * W, py = R() * H; x.moveTo(px, py);
      for (let q = 0; q < 8; q++) { px += 20 + R() * 50; py += (R() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 60; i++) { const px = R() * W, py = R() * H, r = 20 + R() * 110, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(${R() < 0.5 ? '70,62,52' : '40,38,34'},${0.05 + R() * 0.09})`); g.addColorStop(1, 'rgba(70,62,52,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }));
}
// o granito cinza-claro do Rio, em lajes lisas (os degraus de fora): o salpicado preto e branco
function granitoTex() {
  return toTexture(cv(512, 512, (x, W, H) => {
    x.fillStyle = '#b4afa6'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { const d = R(); x.fillStyle = d < 0.4 ? 'rgba(50,46,42,0.55)' : d < 0.8 ? 'rgba(235,232,226,0.5)' : 'rgba(150,120,100,0.4)'; const s = 1 + R() * 3; x.fillRect(R() * W, R() * H, s, s); }
    for (let i = 0; i < 20; i++) { const px = R() * W, py = R() * H, r = 30 + R() * 90, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(60,64,50,0.18)'); g.addColorStop(1, 'rgba(60,64,50,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    x.fillStyle = 'rgba(40,36,32,0.6)'; x.fillRect(0, 0, W, 3); x.fillRect(0, 0, 3, H); // (a junta entre as lajes)
  }));
}
// a madeira queimada: o carvão rachado em quadradinhos (o "couro de jacaré"), escuro, com as bordas mais claras
export function carvaoTex() {
  return toTexture(cv(256, 256, (x, W, H) => {
    x.fillStyle = '#0e0b09'; x.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 14 + R() * 8) { let px = -R() * 20; const h = 12 + R() * 8;
      while (px < W) { const w = 14 + R() * 26, v = 38 + R() * 26; x.fillStyle = `rgb(${v},${v * 0.86 | 0},${v * 0.74 | 0})`; x.fillRect(px + 1.5, y + 1.5, w - 3, h - 3);
        x.fillStyle = 'rgba(120,100,84,0.25)'; x.fillRect(px + 1.5, y + 1.5, w - 3, 2); px += w; } }
  }));
}

// o entulho: caliça cinza-clara (o reboco esfarelado), cacos de tijolo, pedaços de pedra e a terra que a chuva trouxe
function entulhoTex() {
  return toTexture(cv(256, 256, (x, W, H) => {
    x.fillStyle = '#857f76'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) { const d = R(), c = d < 0.45 ? '#a8a092' : d < 0.62 ? '#8e5a44' : d < 0.8 ? '#6c665e' : d < 0.92 ? '#b0a894' : '#2c2622'; x.fillStyle = c; const s = 2 + R() * 9; x.fillRect(R() * W, R() * H, s, s * (0.5 + R())); }
    for (let i = 0; i < 14; i++) { const px = R() * W, py = R() * H, r = 20 + R() * 50, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(90,76,56,0.35)'); g.addColorStop(1, 'rgba(90,76,56,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }));
}

// ---------------- o Bendegó ----------------
// uma massa achatada em forma de sela, com as covinhas da casca e o alto liso e claro de tanta mão
function bendegoGeo() {
  const g = new THREE.SphereGeometry(1, 96, 56), p = g.attributes.position, n = new THREE.Vector3(), Rn = mulberry32(1784);
  const covas = Array.from({ length: 75 }, () => { const th = Rn() * Math.PI * 2, ph = Math.acos(Rn() * 2 - 1);
    return { d: new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)), r: 0.06 + Rn() ** 2 * 0.3, k: 0.02 + Rn() * 0.07 }; });
  const col = new Float32Array(p.count * 3);
  const SX = 1.075, SY = 0.3, SZ = 0.75;
  let minY = Infinity;
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i).normalize();
    let rad = 1 + (fbm(n.x * 2.2 + 3.1, n.z * 2.2 + n.y * 1.6 + 5.3, 4) - 0.5) * 0.5 + (fbm(n.x * 8 + 1, n.z * 8 + n.y * 6, 2) - 0.5) * 0.09;
    let cova = 0;
    for (const c of covas) { const a = Math.acos(Math.min(1, n.dot(c.d))); if (a < c.r) { const t = 1 - (a / c.r) ** 2; cova += c.k * t * t; } }
    rad -= cova;
    let x = n.x * rad * SX, y = n.y * rad * SY, z = n.z * rad * SZ;
    x *= 1 + 0.12 * Math.sign(x) * (n.z > 0 ? 0.6 : -0.2); // (um lado mais comprido, a forma meio torta)
    y += 0.15 * ((x / SX) ** 2 - (z / SZ) ** 2) + 0.05 * Math.sin(x * 2.3 + 1); // (a sela: as pontas levantadas, os lados caídos)
    if (y < -0.14) y = -0.14 + (y + 0.14) * 0.2; // (a barriga achatada, assentada no pedestal)
    p.setXYZ(i, x, y, z); minY = Math.min(minY, y);
    const gasto = Math.max(0, n.y - 0.6) * 1.6 * Math.max(0, 1 - cova * 10), ferr = Math.min(1, cova * 10);
    const b = 0.085 + (fbm(n.x * 6, n.z * 6 + n.y * 3, 2) - 0.5) * 0.05;
    col[i * 3] = b + ferr * 0.1 + gasto * 0.2; col[i * 3 + 1] = b - 0.008 + ferr * 0.035 + gasto * 0.19; col[i * 3 + 2] = b - 0.02 + gasto * 0.18; // (o ferro escuro, a ferrugem no fundo das covas, o alto gasto)
  }
  g.translate(0, -minY, 0);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// ---------------- uma parede com vãos e o alto irregular ----------------
// ao longo de um eixo (u), de a0 a a1, na posição fixa (q); vaos: [{c, w, y0, y1}]; topo(u): a altura onde ela quebrou
export function muro(f, mat, eixo, q, a0, a1, t, vaos, topo, base = 0) {
  const cortes = new Set([a0, a1]); for (const v of vaos) { cortes.add(v.c - v.w / 2); cortes.add(v.c + v.w / 2); }
  for (let u = a0 + 2.2; u < a1 - 0.5; u += 1.6 + R() * 1.4) cortes.add(u);
  const us = [...cortes].filter((u) => u >= a0 && u <= a1).sort((a, b) => a - b);
  for (let i = 0; i < us.length - 1; i++) {
    const u0 = us[i], u1 = us[i + 1], m = (u0 + u1) / 2, l = u1 - u0; if (l < 0.02) continue;
    const top = topo(m); let y = base;
    const furos = vaos.filter((v) => Math.abs(m - v.c) < v.w / 2).sort((a, b) => a.y0 - b.y0);
    for (const v of [...furos, { y0: top, y1: top }]) {
      const y1 = Math.min(v.y0, top);
      if (y1 - y > 0.02) { if (eixo === 'x') f.box(mat, l, y1 - y, t, m, y, q, { noGround: true }); else f.box(mat, t, y1 - y, l, q, y, m, { noGround: true }); }
      y = Math.max(y, v.y1); if (y >= top) break;
    }
    // a colisão: só a parte de baixo (onde se anda), menos os vãos que descem até o piso
    if (!furos.some((v) => v.y0 <= SAG.Y0 + 0.05)) { if (eixo === 'x') f.solid(m, q, l, t, -0.5, 6); else f.solid(q, m, t, l, -0.5, 6); }
  }
}

export function buildSaguao(scene, tex, palacio) {
  const P = tex.pbr, M0 = palacio.M, B = palacio.B, f = frame(B, 0, PY, 0, Math.PI), Y = PAL.y;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
  const M = {
    dentro: std({ map: dentroTex(), normalMap: pbrSet(P.white_plaster_rough_01, [1.5, 3]).normalMap, color: 0xc8bfae }),
    piso: std({ map: pisoTex(), roughness: 0.75, color: 0xf6e2c6 }),
    marmore: std({ map: marmoreTex(), normalMap: pbrSet(P.white_plaster_rough_01, 1).normalMap, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.42 }),
    degrau: std({ map: granitoTex(), roughness: 0.75 }),
    entulho: std({ map: entulhoTex(), normalMap: pbrSet(P.dry_ground_rocks, 1).normalMap, roughness: 1 }),
    tijolo: std({ color: 0x8a5a44, roughness: 0.95 }),
    bronze: std({ map: placaTex(), metalness: 0.55, roughness: 0.55 }),
    bronzeEsc: std({ color: 0x3e4a38, metalness: 0.5, roughness: 0.6 }),
    gravacao: std({ map: gravacaoTex(), roughness: 0.45 }),
  };
  M.dentro.userData.uv = { s: 6, sv: 12, y0: PY }; M.piso.userData.uv = { s: 4 }; M.marmore.userData.uv = { s: 2 }; M.degrau.userData.uv = { s: 1.2 };
  M0.carvao.map = carvaoTex(); M0.carvao.color.set(0xffffff); M0.carvao.userData.uv = { s: 0.7 }; M0.carvao.needsUpdate = true; // (o carvão de verdade, também nas vigas do telhado) M.entulho.userData.uv = { s: 1.2 };
  const { X, Z0, Z1, Y0 } = SAG;

  // ---- a escadaria de fora: três degraus de granito, largos, diante das três portas ----
  const ZF = PAL.centro.frente;
  [[15.2, 0.6, 0.45], [15.7, 0.4, 0.9], [16.2, 0.2, 1.35]].forEach(([w, h, d]) => { f.box(M.degrau, w, h, d, 0, 0, ZF + d / 2, { noGround: true }); f.solid(0, ZF + d / 2, w, d, -0.5, h, true); });
  for (const s of [-1, 1]) f.box(M.degrau, 0.5, 0.75, 1.4, s * 8.2, 0, ZF + 0.7, { noGround: true }); // (as duas pontas da escadaria, um tico mais altas)
  // a soleira da porta do meio (por onde se entra)
  f.solid(0, (ZF - PAL.T) / 2, 2.6, ZF + PAL.T, -0.5, Y0, true);

  // ---- a placa de bronze, no pano de parede à direita da porta do meio ----
  { const px = 2.4, py = Y0 + 1.35, w = 1.06, h = 0.74;
    f.box(M.bronzeEsc, w + 0.06, h + 0.06, 0.04, px, py - 0.03, ZF + 0.02, { noGround: true, uv: false });
    f.geo(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), M.bronze, px, py, ZF + 0.045, { uv: false });
    for (const [dx, dy] of [[-0.48, 0.05], [0.48, 0.05], [-0.48, h - 0.05], [0.48, h - 0.05]]) f.box(M.bronzeEsc, 0.04, 0.04, 0.03, px + dx, py + dy - 0.02, ZF + 0.05, { noGround: true, uv: false }); // (os parafusos)
    palacio.placa = { x: -px, z: -(ZF + 0.05), y: PY + py + h / 2 }; }

  // ---- o piso do saguão ----
  f.box(M.piso, 2 * X, Y0, Z1 - Z0, 0, 0, -(Z0 + Z1) / 2, { noGround: true });
  f.solid(0, -(Z0 + Z1) / 2, 2 * X, Z1 - Z0, -0.5, Y0, true);

  // ---- as paredes de dentro, quebradas no alto (os dois andares de cima caíram) ----
  const quebra = (lo, hi) => (u) => lo + (hi - lo) * fbm(u * 0.35 + lo, hi * 0.1, 2) + rr(-0.4, 0.4);
  // o forro da fachada, por dentro, com os vãos das portas e janelas (os mesmos da fachada)
  { const vz = [-9.6, -4.8, 0, 4.8, 9.6], v = [];
    vz.forEach((c, i) => { if (i >= 1 && i <= 3) v.push({ c, w: 2.6, y0: 0, y1: Y0 + 4.5 + 1.3 }); else v.push({ c, w: 1.9, y0: 1.2, y1: 1.2 + 4.2 + 0.95 });
      v.push({ c, w: 1.5, y0: Y.n1 + 0.15, y1: Y.n1 + 3.65 }); v.push({ c, w: 1.3, y0: Y.n2 + 0.9, y1: Y.n2 + 3.3 }); });
    muro(f, M.dentro, 'x', -Z0 - 0.03, -X, X, 0.06, v.map((q) => ({ ...q, y0: Math.max(q.y0, Y0) })), () => Y.cimalha, Y0); }
  // as paredes dos lados: a porta para as salas de cada ala (escuras) e, no andar nobre, as portas que davam no nada
  for (const s of [-1, 1]) {
    const v = [{ c: -4.2, w: 2.2, y0: Y0, y1: Y0 + 3.9 }, { c: -4.2, w: 1.8, y0: Y.n1 + 0.15, y1: Y.n1 + 3.4 }, { c: -11, w: 1.8, y0: Y.n1 + 0.15, y1: Y.n1 + 3.4 }];
    muro(f, M.dentro, 'z', s * (X + 0.25), -Z1 - 0.8, -Z0, 0.5, v, quebra(18.9, 19.4)); // (do outro lado, as alas ainda têm telhado: a parede vai até em cima)
    if (s < 0) for (const q of v) if (q.y0 <= Y0) f.solid(s * (X + 0.45), q.c, 0.2, q.w, -0.5, 5); // (a ala da esquerda não se visita: a porta é só o escuro; a da direita leva às salas)
  }
  // a parede do fundo (a do pátio): as janelas do andar nobre e do segundo, por onde se veem as árvores do pátio
  { const v = []; for (const c of [-6.5, 0, 6.5]) { v.push({ c, w: 1.6, y0: Y.n1 + 0.4, y1: Y.n1 + 3.6 }); v.push({ c, w: 1.3, y0: Y.n2 + 0.9, y1: Y.n2 + 3.3 }); }
    muro(f, M.dentro, 'x', -Z1 - 0.4, -X - 0.5, X + 0.5, 0.8, v, quebra(15, 18.4)); }

  // ---- os tocos das vigas queimadas: onde estavam os pisos do andar nobre e do segundo andar ----
  for (const yv of [Y.n1 - 0.35]) for (const [zq, dir] of [[-Z0 - 0.06, -1], [-Z1, 1]]) {
    for (let x = -X + 0.6; x < X - 0.4; x += 0.9) { if (R() < 0.35) continue;
      if (dir < 0 && [-9.6, -4.8, 0, 4.8, 9.6].some((c) => Math.abs(x - c) < 1.1)) continue; // (não na frente das janelas)
      const l = rr(0.25, 1.1); f.box(M0.carvao, 0.2, 0.28, l, x + rr(-0.1, 0.1), yv + rr(-0.05, 0.05), zq + dir * l / 2, { noGround: true, rx: dir * rr(0, 0.12) }); }
  }

  // ---- a escadaria de dentro, de mármore: o lance do meio até o patamar e os dois lances dos lados, que subiam ao
  // andar nobre (o da esquerda ainda sobe um pedaço e acaba no ar; o da direita caiu quase todo) ----
  const E = { rise: 0.15, tread: 0.27, n: 18, z0: -8.4, w: 4 };
  const topoPat = Y0 + E.n * E.rise, zPat = E.z0 - E.n * E.tread; // (o patamar)
  for (let i = 0; i < E.n; i++) { const top = Y0 + E.rise * (i + 1), zc = E.z0 - E.tread * (i + 0.5);
    f.box(M.marmore, E.w, top - Y0, E.tread + 0.02, 0, Y0, zc, { noGround: true }); f.box(M.marmore, E.w + 0.04, 0.04, 0.06, 0, top - 0.04, zc + E.tread / 2, { noGround: true }); // (o focinho do degrau)
    f.solid(0, zc, E.w, E.tread, -0.5, top, true); }
  f.box(M.marmore, 2 * X, topoPat - Y0, zPat + Z1, 0, Y0, (zPat - Z1) / 2, { noGround: true });
  f.solid(0, (zPat - Z1) / 2, 2 * X, zPat + Z1, -0.5, topoPat, true);
  const L = { rise: 0.17, tread: 0.25, n: 22, x: X - 1.38, w: 2.7 };
  const lances = [{ s: -1, ate: 15 }, { s: 1, ate: 4 }];
  for (const { s, ate } of lances) for (let j = 0; j < L.n; j++) {
    const top = topoPat + L.rise * (j + 1), zc = zPat + L.tread * (j + 0.5);
    if (j > ate) break;
    const quebrado = j >= ate - 1, w = quebrado ? L.w * (j === ate ? 0.45 : 0.75) : L.w, xc = s * L.x + (quebrado ? s * (L.w - w) / 2 : 0);
    f.box(M.marmore, w, top - Y0, L.tread + 0.02, xc, Y0, zc, { noGround: true });
    if (!quebrado) f.box(M.marmore, w + 0.04, 0.04, 0.06, xc, top - 0.04, zc + L.tread / 2, { noGround: true });
    f.solid(xc, zc, w, L.tread, -0.5, top, true);
  }
  // os balaústres: dos dois lados do lance do meio, na beira do patamar e no lado de dentro dos lances dos lados
  const bal = (x0, z0, y0, x1, z1, y1, passo = 0.3, falha = 0.08) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / passo));
    for (let k = 0; k <= n; k++) { const t = k / n; if (R() < falha) continue; f.geo(BALAUSTRE, M.marmore, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.12, z0 + (z1 - z0) * t, { s: 1.3, uv: false }); }
    const ang = Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)), ry = Math.atan2(x1 - x0, z1 - z0);
    f.box(M.marmore, 0.24, 0.12, l + 0.2, (x0 + x1) / 2, (y0 + y1) / 2 + 0.12 + 0.91, (z0 + z1) / 2, { noGround: true, ry, rx: -ang * Math.cos(ry) || 0 }); // (o corrimão)
    f.box(M.marmore, 0.3, 0.14, l + 0.1, (x0 + x1) / 2, (y0 + y1) / 2 - 0.02, (z0 + z1) / 2, { noGround: true, ry, rx: -ang * Math.cos(ry) || 0 }); // (a base)
  };
  for (const s of [-1, 1]) {
    bal(s * (E.w / 2 + 0.12), E.z0 - 0.1, Y0 + E.rise, s * (E.w / 2 + 0.12), zPat + 0.15, topoPat);
    f.solid(s * (E.w / 2 + 0.12), (E.z0 + zPat) / 2, 0.3, E.z0 - zPat, -0.5, topoPat + 1.1);
    bal(s * (E.w / 2 + 0.3), zPat + 0.15, topoPat, s * (L.x - L.w / 2 - 0.15), zPat + 0.15, topoPat); // (a beira do patamar)
    f.solid(s * ((E.w / 2 + L.x - L.w / 2) / 2), zPat + 0.15, L.x - L.w / 2 - E.w / 2, 0.3, -0.5, topoPat + 1.1);
  }
  { const s = -1, j1 = 13; bal(s * (L.x - L.w / 2 - 0.12), zPat + 0.2, topoPat + L.rise, s * (L.x - L.w / 2 - 0.12), zPat + L.tread * j1, topoPat + L.rise * j1, 0.3, 0.15);
    f.solid(s * (L.x - L.w / 2 - 0.12), zPat + L.tread * j1 / 2, 0.3, L.tread * j1, -0.5, topoPat + L.rise * j1 + 1.1); }

  // ---- o Bendegó, no pedestal de mármore claro ----
  const bx = SAG.bendego.x, bz = SAG.bendego.z;
  f.box(M.marmore, 2.75, 0.14, 2.05, bx, Y0, bz, { noGround: true });
  f.box(M.marmore, 2.5, 0.42, 1.8, bx, Y0 + 0.14, bz, { noGround: true });
  f.box(M.marmore, 2.66, 0.09, 1.96, bx, Y0 + 0.56, bz, { noGround: true });
  f.geo(new THREE.PlaneGeometry(1.7, 0.32).translate(0, 0.16, 0), M.gravacao, bx, Y0 + 0.19, bz + 0.905, { uv: false });
  f.solid(bx, bz, 2.75, 2.05, -0.5, Y0 + 1.6);
  const topoPed = PY + Y0 + 0.65;
  const met = new THREE.Mesh(bendegoGeo(), std({ vertexColors: true, metalness: 0.35, roughness: 0.6, normalMap: pbrSet(P.rock_boulder_dry, 2.5).normalMap, normalScale: new THREE.Vector2(0.9, 0.9) }));
  met.position.set(-bx, topoPed - 0.01, -bz); met.rotation.y = Math.PI + 0.12; met.castShadow = met.receiveShadow = true;
  scene.add(met);
  palacio.bendego = { x: -bx, z: -bz, y: topoPed };

  // ---- o que caiu: o entulho junto das paredes, as vigas queimadas no chão e encostadas, os pedaços de reboco ----
  const monte = (x, z, rx, rz, h) => {
    const g = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + (R() - 0.5) * 0.35 * (p.getY(i) < 0.05 ? 0.3 : 1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
    g.computeVertexNormals();
    f.geo(g, M.entulho, x, Y0 - 0.05, z, { sx: rx, sy: h, sz: rz });
    for (let k = 0; k < Math.round(rx * rz * 3); k++) { const a = R() * 6.28, d = Math.sqrt(R()) * 0.85, px = x + Math.cos(a) * d * rx, pz = z + Math.sin(a) * d * rz, top = Y0 - 0.05 + h * Math.sqrt(Math.max(0, 1 - d * d));
      const m = R() < 0.35 ? M.tijolo : R() < 0.5 ? M0.friso : M.dentro; f.box(m, rr(0.15, 0.5), rr(0.08, 0.2), rr(0.12, 0.35), px, top - 0.08, pz, { noGround: true, ry: R() * 3, rx: rr(-0.3, 0.3) }); }
    const [wx, wz] = f.W(x, z); addCircle(wx, wz, Math.min(rx, rz) * 0.85, PY - 1, PY + Y0 + h - 0.1);
  };
  monte(-X + 1.3, -2.1, 1.6, 1.3, 1.1); monte(X - 1.2, -2.4, 1.4, 1.5, 0.9); monte(-X + 1.0, -6.6, 1.2, 1.6, 0.7);
  monte(L.x, zPat + L.tread * 8.5, 1.5, 2.6, 1.5); monte(L.x - 0.6, zPat + L.tread * 15, 1.3, 1.6, 0.8); // (o lance da direita, caído)
  for (let k = 0; k < 5; k++) { const j = 6 + k * 2.4, zc = zPat + L.tread * j; f.box(M.marmore, rr(0.9, 1.6), 0.17, 0.3, L.x + rr(-0.6, 0.6), Y0 + 0.9 + rr(0, 0.5) - k * 0.12, zc, { noGround: true, ry: rr(-0.5, 0.5), rx: rr(-0.4, 0.4), rz: rr(-0.3, 0.3) }); } // (degraus soltos em cima do monte)
  // as vigas no chão (a maioria ao comprido, do jeito que caíram)
  const viga = (x, z, l, ry, alto = 0) => f.box(M0.carvao, 0.24, 0.3, l, x, Y0 + alto, z, { noGround: true, ry, rx: alto ? -Math.asin(Math.min(0.9, alto * 2 / l)) : 0 });
  viga(-8.3, -4.6, 5.5, 0.12); viga(4.6, -8.2, 6.2, -0.6); viga(6.8, -2.9, 4.2, 1.2); viga(-6.4, -10.6, 4.8, 0.15);
  // uma encostada na parede da esquerda: o pé no chão, a ponta no toco da viga do andar nobre
  { const x0 = -X + 3.2, y1 = Y.n1 - 0.6, z = -8.2, dx = X - 0.3 - 3.2, l = Math.hypot(dx, y1 - Y0), a = Math.atan2(y1 - Y0, dx);
    f.box(M0.carvao, 0.24, l, 0.3, (x0 - X + 0.3) / 2 - 0.0, Y0 + (y1 - Y0) / 2 - l / 2, z, { noGround: true, rz: Math.PI / 2 - a }); }
  // pedaços de reboco e de cornija espalhados, e as folhas secas
  for (let i = 0; i < 70; i++) { const x = rr(-X + 0.5, X - 0.5), z = rr(-Z1 + 0.6, -Z0 - 0.4);
    if (Math.abs(x - bx) < 1.8 && Math.abs(z - bz) < 1.5) continue; if (Math.abs(x) < E.w / 2 + 0.4 && z < E.z0 + 0.3) continue; if (z < zPat + 0.2) continue;
    f.box(R() < 0.4 ? M.dentro : R() < 0.6 ? M0.friso : M.tijolo, rr(0.08, 0.45), rr(0.03, 0.1), rr(0.08, 0.35), x, Y0, z, { noGround: true, ry: R() * 3 }); }
  f.box(M0.friso, 1.6, 0.35, 0.6, 3.8, Y0, -11.2, { noGround: true, ry: 0.4 }); f.box(M0.friso, 1.1, 0.3, 0.5, -3.9, Y0, -3.0, { noGround: true, ry: -0.8 }); // (dois blocos da cornija de dentro)

  // ---- o mato que entrou: tufos de capim nas juntas do piso e no entulho, e uma árvore nova num canto ----
  for (let i = 0; i < 260; i++) { const x = rr(-X + 0.3, X - 0.3), z = rr(-Z1 + 0.3, -Z0 - 0.3), junto = Math.min(X - Math.abs(x), z + Z1, -Z0 - z);
    if (junto > 2.5 && R() < 0.7) continue; if (Math.abs(x - bx) < 1.6 && Math.abs(z - bz) < 1.3) continue; if (Math.abs(x) < E.w / 2 + 0.2 && z < E.z0 && z > zPat) continue;
    let y = Y0; if (z < zPat) y = topoPat; else if (Math.abs(Math.abs(x) - L.x) < L.w / 2 && z < zPat + L.tread * 16) continue;
    const [wx, wz] = f.W(x, z); palacio.capim.push({ x: wx, y: PY + y - 0.04, z: wz, s: rr(0.35, 0.7), sy: rr(0.3, 0.75), ry: R() * 6 }); }
  { const [x, z] = f.W(5.2, -10.8); palacio.arvores.push({ x, z, y: PY + Y0 + 0.4, s: 0.42 }); }
  palacio.saguao = { X, Z0, Z1, Y0, M };
  return { M, topoPat, met };
}
