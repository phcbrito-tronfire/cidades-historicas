// O Paço de São Cristóvão (o Museu Nacional), por fora, muito tempo depois do grande apagão: a fachada de pé, o
// amarelo desbotado e manchado de chuva, a hera subindo, vidros nenhum, a cobertura caída em partes e árvores
// crescendo lá dentro, por cima da linha do telhado. Feito em código a partir das fotos da fachada:
// - o corpo central avançado, de cinco vãos, com o frontão largo e baixo e três arcos de entrada embaixo;
// - as duas alas de sete vãos, de três andares: janelas do térreo com cornija, portas-janelas do andar nobre com
//   frontões curvos e a sacada corrida de ferro, janelas menores no segundo andar;
// - os pavilhões das pontas, de três vãos, mais altos, com as janelas do térreo em arco;
// - as pilastras e as faixas claras, a cornija grande e a platibanda de balaústres com urnas.
// Quadro local: x ao longo da fachada, z para fora (o parque), y para cima a partir da esplanada (PY).
import * as THREE from 'three';
import { Batcher, mat4 } from '../comum/batcher.js';
import { addBox } from '../comum/collision.js';
import { frame } from '../ouropreto/kit.js';
import { pbrSet, toTexture } from '../ouropreto/textures.js';
import { mulberry32, fbm } from '../comum/util.js';
import { PY } from './terreno.js';

const R = mulberry32(1818); // (1818: o ano em que D. João VI criou o Museu Real)
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };

// ---------------- as medidas ----------------
export const PAL = {
  T: 0.9, // a grossura da parede da fachada
  centro: { x: 12, frente: 1.6, vaos: 5 },
  ala: { x0: 12, x1: 37.2, frente: 0, vaos: 7 },
  pav: { x0: 37.2, x1: 52, frente: 1.0, vaos: 3 },
  fundo: 96, // de frente a fundo (o palácio é um quadrilátero em volta de um pátio)
  ala_prof: 16, // a profundidade de cada corpo em volta do pátio
  y: { base: 0.9, n1: 6.6, n2: 13.5, cimalha: 18.3, topo: 19.6, pavTopo: 21.6 },
};

// ---------------- as texturas desenhadas ----------------
// o reboco amarelo de muito tempo sem ninguém: escorridos escuros debaixo da cornija e das janelas, a umidade
// subindo do chão, manchas de mofo e o reboco caído em placas (aparece o tijolo e a argamassa cinza).
// A textura cobre 8 m de largura e 22 m de altura (v = 0 no chão da esplanada).
function rebocoTex() {
  return toTexture(cv(512, 1024, (x, W, H) => {
    x.fillStyle = '#ece0c0'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) { const v = R(); x.fillStyle = v < 0.5 ? 'rgba(255,248,220,0.07)' : 'rgba(120,96,50,0.06)'; x.fillRect(R() * W, R() * H, 2 + R() * 10, 2 + R() * 10); }
    // manchas de mofo, verde-escuro e cinza
    for (let i = 0; i < 40; i++) { const cx = R() * W, cy = R() * H, r = 10 + R() * 60, g = x.createRadialGradient(cx, cy, 1, cx, cy, r); const c = R() < 0.5 ? '70,72,50' : '60,56,48'; g.addColorStop(0, `rgba(${c},0.22)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    // a umidade que sobe do chão (os primeiros 1,5 m): mais escuro, esverdeado
    { const g = x.createLinearGradient(0, H, 0, H - H * 0.075); g.addColorStop(0, 'rgba(58,62,40,0.55)'); g.addColorStop(1, 'rgba(58,62,40,0)'); x.fillStyle = g; x.fillRect(0, H - H * 0.075, W, H * 0.075); }
    // escorridos: a água da chuva descendo das cornijas e dos peitoris
    for (const y0 of [H - (18.3 / 22) * H, H - (13.4 / 22) * H, H - (6.5 / 22) * H]) for (let i = 0; i < 46; i++) {
      const sx = R() * W, len = 30 + R() * 200, w = 1 + R() * 5, g = x.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, `rgba(48,44,34,${0.18 + R() * 0.25})`); g.addColorStop(1, 'rgba(48,44,34,0)'); x.fillStyle = g; x.fillRect(sx, y0, w, len);
    }
    // placas de reboco caídas: o tijolo e a argamassa por baixo
    for (let i = 0; i < 0; i++) { // (desligado: as placas de tijolo pareciam adesivos repetidos)
      const cx = R() * W, cy = H * (0.3 + R() * 0.6), rw = 10 + R() * 26, rh = 8 + R() * 18;
      x.save(); x.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, rr = 0.7 + R() * 0.4; x.lineTo(cx + Math.cos(a) * rw * rr, cy + Math.sin(a) * rh * rr); } x.closePath();
      x.fillStyle = '#8a8274'; x.fill(); x.clip();
      for (let by = cy - rh; by < cy + rh; by += 7) for (let bx = cx - rw + ((by / 7) % 2) * 8; bx < cx + rw; bx += 16) { x.fillStyle = `rgb(${118 + R() * 24},${88 + R() * 16},${72 + R() * 12})`; x.fillRect(bx, by, 14, 5); }
      x.restore(); x.strokeStyle = 'rgba(60,50,36,0.45)'; x.lineWidth = 1.5; x.stroke();
    }
  }), { repeat: [1, 1] });
}
// a cantaria e o estuque claro das molduras, encardidos
function frisoTex() {
  return toTexture(cv(256, 256, (x, W, H) => {
    x.fillStyle = '#ece6d6'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${R() < 0.6 ? '90,84,70' : '255,255,250'},${0.04 + R() * 0.06})`; x.fillRect(R() * W, R() * H, 1 + R() * 6, 1 + R() * 6); }
    for (let i = 0; i < 14; i++) { const sx = R() * W, len = 40 + R() * 160, g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(50,48,40,0.3)'); g.addColorStop(1, 'rgba(50,48,40,0)'); x.fillStyle = g; x.fillRect(sx, 0, 2 + R() * 4, len); }
  }));
}
// a porta de duas folhas almofadadas, verde (a cor das portas do palácio), descascada
function portaTex() {
  return toTexture(cv(128, 256, (x, W, H) => {
    x.fillStyle = '#3e5a46'; x.fillRect(0, 0, W, H);
    for (const fx of [0, W / 2]) for (let r = 0; r < 4; r++) { const px = fx + 9, py = 10 + r * (H - 20) / 4, pw = W / 2 - 18, ph = (H - 20) / 4 - 8;
      x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(px, py, pw, ph); x.fillStyle = '#466450'; x.fillRect(px + 4, py + 4, pw - 8, ph - 8); }
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '120,100,76' : '30,28,22'},${0.3 + R() * 0.4})`; x.fillRect(R() * W, R() * H, 2 + R() * 9, 2 + R() * 14); } // (a tinta descascada: a madeira por baixo)
    x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(W / 2 - 1.5, 0, 3, H);
  }));
}
// a hera: ramos com folhas em coração, mais cheios em cima (pendem da cornija) ou embaixo (sobem do chão)
function heraTex(sobe) {
  const rnd = mulberry32(sobe ? 77 : 78);
  const c = cv(256, 512, (x, W, H) => {
    const greens = ['#2f4a22', '#3a5a28', '#466a2e', '#27401c', '#527634'];
    for (let s = 0; s < 34; s++) {
      let px = 20 + rnd() * 216, py = sobe ? H : 0; const len = (0.3 + rnd() * 0.7) * H;
      for (let k = 0; k < len; k += 6) {
        px += (rnd() - 0.5) * 5; py += sobe ? -6 : 6;
        x.strokeStyle = '#4a3a26'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - 0.5) * 3, py + (sobe ? 6 : -6)); x.stroke();
        if (rnd() < 0.75) for (const sd of [-1, 1]) { const L = 7 + rnd() * 7; x.fillStyle = greens[Math.floor(rnd() * greens.length)]; x.save(); x.translate(px + sd * L * 0.5, py); x.rotate(rnd() * 6);
          x.beginPath(); x.moveTo(0, -L / 2); x.bezierCurveTo(L / 2, -L, L, 0, 0, L / 2); x.bezierCurveTo(-L, 0, -L / 2, -L, 0, -L / 2); x.fill(); x.restore(); }
      }
    }
  });
  const t = toTexture(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

function materials(tex) {
  const P = tex.pbr, std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, ...o });
  const M = {};
  const reb = rebocoTex();
  M.reboco = std({ map: reb, normalMap: pbrSet(P.white_plaster_rough_01, [2.6, 7]).normalMap, color: 0xd9bf88, roughness: 0.95 });
  M.reboco.userData.uv = { s: 8, sv: 22, y0: PY };
  M.friso = std({ map: frisoTex(), normalMap: pbrSet(P.pedra_clara, 1).normalMap, color: 0xe2dccb });
  M.friso.userData.uv = { s: 3, sv: 3 };
  M.granito = std({ ...pbrSet(P.rock_wall_08, 1), color: 0xc8c2b6 }); M.granito.userData.uv = { s: 2.5 }; // (o embasamento de granito cinza do Rio)
  M.escuro = std({ color: 0x0d0a08, roughness: 1 }); M.escuro.userData.noMacro = true; // (os salões queimados lá dentro)
  M.ferro = std({ color: 0x2c221c, metalness: 0.45, roughness: 0.7 });
  M.porta = std({ map: portaTex(), roughness: 0.85 });
  M.telha = std({ map: P.clay_roof_tiles_02.map, normalMap: P.clay_roof_tiles_02.normalMap, color: 0x7a6a5c, roughness: 0.95 }); // (a telha escurecida, com limo)
  M.carvao = std({ color: 0x1e1814, roughness: 1 }); M.carvao.userData.uv = { s: 1 }; // (as vigas queimadas da cobertura)
  M.hera = [heraTex(false), heraTex(true)].map((map) => { const m = std({ map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 }); m.userData.noBack = true; return m; });
  return M;
}

// ---------------- peças torneadas ----------------
const lathe = (pts, seg = 8) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const BALAUSTRE = lathe([[0.001, 0], [0.085, 0], [0.085, 0.06], [0.06, 0.09], [0.05, 0.16], [0.085, 0.32], [0.088, 0.4], [0.052, 0.54], [0.045, 0.6], [0.075, 0.64], [0.075, 0.7], [0.001, 0.7]], 6);
const URNA = lathe([[0.001, 0], [0.24, 0], [0.24, 0.08], [0.12, 0.16], [0.1, 0.28], [0.28, 0.5], [0.34, 0.7], [0.3, 0.86], [0.36, 0.9], [0.36, 0.96], [0.12, 1.0], [0.09, 1.12], [0.12, 1.2], [0.001, 1.32]], 10);
const URNA_P = [[0.001, 0], [0.24, 0], [0.24, 0.08], [0.12, 0.16], [0.1, 0.28], [0.28, 0.5], [0.34, 0.7], [0.3, 0.86], [0.36, 0.9], [0.36, 0.96], [0.12, 1.0], [0.09, 1.12], [0.12, 1.2], [0.001, 1.32]];
export { URNA, URNA_P, BALAUSTRE };

// tímpano de arco: o retângulo w × w/2 com o meio-círculo vazado (fecha a parede em volta do arco)
function timpano(w) {
  const r = w / 2, s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(-r, r + 0.02); s.lineTo(r, r + 0.02); s.lineTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, false);
  return s;
}
// a moldura em arco (o arquivolta): um anel de meio-círculo
function anel(r, larg) {
  const s = new THREE.Shape(); s.absarc(0, 0, r + larg, 0, Math.PI, false); s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(r + larg, 0);
  return s;
}
// frontão curvo (segmento de arco) e triangular, para coroar as janelas
function frontaoCurvo(w, h) { const R0 = (w * w / 4 + h * h) / (2 * h), a = Math.asin(w / 2 / R0), s = new THREE.Shape(); s.moveTo(-w / 2, 0); for (let i = 0; i <= 12; i++) { const t = -a + (2 * a * i) / 12; s.lineTo(Math.sin(t) * R0, h - R0 + Math.cos(t) * R0); } s.lineTo(w / 2, 0); return s; }
function frontaoTri(w, h) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, h); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s; }
const ext = (shape, d) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 14 });

const JANELAS = [];
const CAIU = [[-11.4, 30]]; // (o trecho do corpo da frente, em x local, onde o telhado e os andares de cima caíram: o saguão e as duas primeiras salas da ala direita)
export const SALAS = { x0: 11.4, x1: 51.1, caiu: 30 }; // (as salas do museu, em salas.js: da parede do saguão até o fim do pavilhão) // (todas as janelas: o mato nasce em algumas)
// ---------------- uma fachada (um trecho reto) ----------------
// f: o quadro; L: a largura; p: o quanto ela avança (z da face); vaos: os centros; kind: 'ala' | 'pav' | 'centro' | 'lado'
function fachada(B, M, f, { L, p = 0, vaos, kind, topo }) {
  const T = PAL.T, Y = PAL.y, back = -T, d = p - back, zc = (p + back) / 2;
  const hTopo = topo, e = { centro: 0.006, ala: 0, pav: 0.012, lado: 0.018 }[kind]; // (e: cada trecho com as faixas um tico mais alto ou mais baixo que o vizinho: onde as pontas se cruzam, as faces não brigam)
  // as aberturas de cada andar: [centro, largura, altura, peitoril]
  const arco = kind === 'pav' || kind === 'centro';
  const terreo = vaos.map((c, i) => (kind === 'centro' && i >= 1 && i <= 3 ? [c, 2.6, 4.5, 0.6, 'porta'] : arco ? [c, 1.9, 4.2, 1.2, 'arco'] : [c, 1.5, 3.0, 1.7, 'reta']));
  const nobre = vaos.map((c) => [c, kind === 'lado' ? 1.4 : 1.5, kind === 'lado' ? 2.8 : 3.5, kind === 'lado' ? 0.9 : 0.15]);
  const segundo = vaos.map((c) => [c, 1.3, kind === 'pav' ? 2.9 : 2.4, 0.9]);
  // a parede, por faixas de andar, com os vãos abertos (os vãos em arco abrem até o alto do arco: o tímpano fecha os cantos)
  const banda = (y0, h, gaps) => {
    const seg = (a0, a1, yb, yh) => { if (a1 - a0 < 0.02 || yh - yb < 0.02) return; f.box(M.reboco, a1 - a0, yh - yb, d, (a0 + a1) / 2, yb, zc, { noGround: true }); };
    let a = -L / 2;
    for (const [c, w, h2, sill, tipo] of gaps) {
      const top = tipo === 'arco' || tipo === 'porta' ? sill + h2 + w / 2 : sill + h2;
      seg(a, c - w / 2, y0, y0 + h); if (sill > 0) seg(c - w / 2, c + w / 2, y0, y0 + sill); if (top < h) seg(c - w / 2, c + w / 2, y0 + top, y0 + h); a = c + w / 2;
      if (tipo === 'arco' || tipo === 'porta') { f.geo(ext(timpano(w), d), M.reboco, c, y0 + sill + h2, back, { uv: undefined }); }
    }
    seg(a, L / 2, y0, y0 + h);
  };
  banda(0, Y.n1, terreo); banda(Y.n1, Y.n2 - Y.n1, nobre); banda(Y.n2, Y.cimalha - Y.n2, segundo);
  // o fundo escuro dos vãos (os salões queimados); onde o andar de cima caiu, a janela do segundo andar mostra o céu
  for (const [y0, gs] of [[0, terreo], [Y.n1, nobre], [Y.n2, segundo]]) for (const [c, w, h2, sill, tipo] of gs) {
    const top = tipo === 'arco' || tipo === 'porta' ? h2 + w / 2 : h2;
    if (tipo !== 'porta') { const [wx, wz] = f.W(c, p - 0.1); JANELAS.push({ x: wx, y: f.y + y0 + sill, z: wz, w, h: top, ry: f.ry, ceu: y0 === Y.n2 && f.ceu && f.ceu(c) }); }
    if (y0 === Y.n2 && f.ceu && f.ceu(c)) continue;
    if (tipo !== 'porta' && kind !== 'centro' && !(f.aberto && f.aberto(c, y0))) f.box(M.escuro, w + 0.02, top, 0.05, c, y0 + sill, back - 0.03, { noGround: true }); // (atrás do centro fica o saguão: pelas janelas se vê ele)
  }
  // o embasamento de granito e as faixas claras entre os andares (com o retorno nas pontas)
  f.box(M.granito, L + 0.12, Y.base + e, d + 0.12, 0, -0.4, zc + 0.06);
  f.box(M.friso, L + 0.1, 0.5, d + 0.28, 0, Y.n1 - 0.25 + e, zc + 0.14, { noGround: true });
  f.box(M.friso, L + 0.1, 0.32, d + 0.2, 0, Y.n2 - 0.4 + e, zc + 0.1, { noGround: true });
  // a cornija grande: arquitrave clara, friso amarelo, a cimalha saliente
  f.box(M.friso, L + 0.1, 0.45, d + 0.14, 0, Y.cimalha + e, zc + 0.07, { noGround: true });
  f.box(M.reboco, L, hTopo - Y.cimalha - 0.85, d, 0, Y.cimalha + 0.45, zc, { noGround: true });
  f.box(M.friso, L + 0.5, 0.18, d + 0.7, 0, hTopo - 0.4 + e, zc + 0.35, { noGround: true });
  f.box(M.friso, L + 0.9, 0.22 - e, d + 1.1, 0, hTopo - 0.22 + e, zc + 0.55, { noGround: true });
  // pilastras: entre os vãos, do andar nobre à cornija (no térreo, os cunhais das pontas em blocos alternados)
  const bays = vaos.length, passo = bays > 1 ? vaos[1] - vaos[0] : L;
  const pil = []; for (let i = 0; i <= bays; i++) pil.push(i === 0 ? -L / 2 + 0.35 : i === bays ? L / 2 - 0.35 : (vaos[i - 1] + vaos[i]) / 2);
  for (const x of pil) {
    const w = kind === 'centro' ? 0.8 : 0.6;
    f.box(M.friso, w, Y.cimalha - Y.n1 - 0.25, 0.14, x, Y.n1 + 0.25, p + 0.07, { noGround: true });
    f.box(M.friso, w + 0.16, 0.3, 0.24, x, Y.cimalha - 0.3, p + 0.1, { noGround: true }); // (o capitel, simples)
  }
  for (const x of [-L / 2 + 0.4, L / 2 - 0.4]) for (let y = Y.base; y < Y.n1 - 0.4; y += 0.62) f.box(M.friso, ((y / 0.62) | 0) % 2 ? 0.8 : 1.1, 0.54, 0.12, x + (x < 0 ? 0.1 : -0.1), y, p + 0.05, { noGround: true });
  // ---- as esquadrias ----
  terreo.forEach(([c, w, h2, sill, tipo], i) => {
    if (tipo === 'reta') { molduraJ(f, M, c, sill, w, h2, p); f.box(M.friso, w + 0.7, 0.18, 0.34, c, sill + h2 + 0.18, p + 0.12, { noGround: true }); }
    else { // arco: as ombreiras retas e o arquivolta, com a pedra de fecho
      f.box(M.friso, 0.2, h2, 0.1, c - w / 2 - 0.1, sill, p + 0.04, { noGround: true }); f.box(M.friso, 0.2, h2, 0.1, c + w / 2 + 0.1, sill, p + 0.04, { noGround: true });
      f.geo(ext(anel(w / 2, 0.22), 0.12), M.friso, c, sill + h2, p - 0.06);
      f.box(M.friso, 0.34, 0.55, 0.2, c, sill + h2 + w / 2 - 0.12, p + 0.02, { noGround: true });
      if (tipo === 'arco') f.box(M.friso, w + 0.4, 0.12, 0.26, c, sill - 0.12, p + 0.08, { noGround: true });
      if (tipo === 'porta') porta(f, M, c, sill, w, h2, p, i === 2);
    }
  });
  nobre.forEach(([c, w, h2, sill], i) => {
    const y0 = Y.n1 + sill; molduraJ(f, M, c, y0, w, h2, p);
    if (kind !== 'lado') { // o frontão de cada porta-janela: curvo e triangular alternados (no centro, todos curvos)
      const curvo = kind === 'centro' || i % 2 === 0;
      f.box(M.friso, w + 0.8, 0.16, 0.36, c, y0 + h2 + 0.16, p + 0.12, { noGround: true });
      f.geo(ext(curvo ? frontaoCurvo(w + 0.8, 0.55) : frontaoTri(w + 0.8, 0.6), 0.34), M.friso, c, y0 + h2 + 0.32, p - 0.06);
      // a folha verde que restou numa ou noutra porta-janela, aberta para fora e torta
      if (R() < 0.22) f.box(M.porta, w / 2, h2 - 0.1, 0.05, c - w / 2 - w / 4 + 0.05, y0 + 0.05, p + 0.1, { noGround: true, ry: 0.35 + R() * 0.6 });
    }
  });
  segundo.forEach(([c, w, h2, sill]) => { molduraJ(f, M, c, Y.n2 + sill, w, h2, p); f.box(M.friso, w + 0.5, 0.14, 0.28, c, Y.n2 + sill + h2 + 0.14, p + 0.1, { noGround: true }); });
  // a sacada corrida do andar nobre: a laje de pedra sobre consolos e o gradil de ferro (nas alas e no centro)
  if (kind !== 'lado') {
    const prof = 0.75, y = Y.n1 + 0.15, zg = p + prof - 0.04;
    f.box(M.friso, L - 0.2, 0.16, prof, 0, y - 0.16, p + prof / 2, { noGround: true });
    for (const c of vaos) for (const s of [-1, 1]) f.box(M.friso, 0.18, 0.32, prof - 0.1, c + s * 0.9, y - 0.48, p + prof / 2 - 0.05, { noGround: true }); // (os consolos)
    f.box(M.ferro, L - 0.3, 0.05, 0.05, 0, y + 1.0, zg, { noGround: true }); f.box(M.ferro, L - 0.3, 0.04, 0.04, 0, y + 0.1, zg, { noGround: true });
    for (let x = -L / 2 + 0.3; x < L / 2 - 0.2; x += 0.14) if (R() > 0.04) f.box(M.ferro, 0.022, 0.92, 0.022, x, y + 0.1, zg, { noGround: true });
    for (let x = -L / 2 + 0.4; x < L / 2 - 0.3; x += passo / 2) f.box(M.ferro, 0.05, 1.0, 0.05, x, y, zg, { noGround: true }); // (os montantes mais grossos)
  }
}
// moldura de janela: ombreiras, verga e o peitoril
function molduraJ(f, M, cx, y0, w, h, zf) {
  const l = 0.2; f.box(M.friso, l, h + 0.2, 0.1, cx - w / 2 - l / 2, y0, zf + 0.04, { noGround: true }); f.box(M.friso, l, h + 0.2, 0.1, cx + w / 2 + l / 2, y0, zf + 0.04, { noGround: true });
  f.box(M.friso, w + l * 2, 0.2, 0.12, cx, y0 + h, zf + 0.05, { noGround: true });
  f.box(M.friso, w + l * 2 + 0.16, 0.1, 0.24, cx, y0 - 0.1, zf + 0.08, { noGround: true });
}
// a porta em arco do centro: duas folhas verdes no vão reto e a bandeira em leque (de ferro) no arco; a do meio
// ficou aberta, as folhas encostadas no vão da parede (a escadaria de fora e o saguão estão em saguao.js)
function porta(f, M, c, sill, w, h, p, aberta) {
  const z = p - PAL.T + 0.3;
  if (!aberta) f.box(M.porta, w, h, 0.08, c, sill, z, { noGround: true });
  else for (const s of [-1, 1]) { const a = 1.32 + (s > 0 ? 0.1 : 0), hx = c + s * (w / 2 - 0.04), dx = -s * Math.cos(a) * (w / 4), dz = -Math.sin(a) * (w / 4);
    f.box(M.porta, w / 2 - 0.02, h - 0.04, 0.08, hx + dx, sill + 0.02, z + dz, { noGround: true, ry: s < 0 ? a : Math.PI - a }); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; f.box(M.ferro, 0.035, w / 2 - 0.05, 0.035, c + Math.cos(a) * (w / 4), sill + h + Math.sin(a) * (w / 4) - (w / 4 - 0.02), z + 0.05, { noGround: true, rz: a - Math.PI / 2 }); }
  f.box(M.ferro, w, 0.05, 0.05, c, sill + h - 0.02, z + 0.05, { noGround: true });
}
// a platibanda: pedestal, balaústres, corrimão; pedestais com urna sobre as pilastras (faltam algumas, caídas)
function platibanda(B, M, f, { L, p, y, pedestais, falhas }) {
  const zb = p - 0.3, h0 = 0.28, hb = 0.7, hc = 0.16, list = [], caidos = [];
  f.box(M.friso, L, h0, 0.5, 0, y, zb, { noGround: true });
  const ped = (x) => pedestais.some((q) => Math.abs(q - x) < 0.45);
  for (let x = -L / 2 + 0.3; x < L / 2 - 0.2; x += 0.3) { if (ped(x)) continue; if (R() < falhas) { caidos.push(x); continue; } list.push(x); }
  for (const x of list) f.geo(BALAUSTRE, M.friso, x, y + h0, zb, { uv: false });
  // o corrimão (quebrado onde caíram vários balaústres juntos)
  let a = -L / 2; const fim = (b) => { if (b - a > 0.2) f.box(M.friso, b - a, hc, 0.42, (a + b) / 2, y + h0 + hb, zb, { noGround: true }); };
  for (let i = 0; i < caidos.length; i++) if (caidos[i + 1] !== undefined && caidos[i + 1] - caidos[i] < 0.35) { fim(caidos[i] - 0.15); a = caidos[i + 1] + 0.15; i++; }
  fim(L / 2);
  const urnas = [];
  for (const x of pedestais) { f.box(M.friso, 0.7, h0 + hb + hc + 0.06, 0.64, x, y, zb, { noGround: true }); if (R() < 0.82) urnas.push(x); }
  for (const x of urnas) f.geo(URNA, M.friso, x, y + h0 + hb + hc + 0.06, zb, { s: 0.85, uv: false });
  return { caidos: caidos.length };
}

// ---------------- o telhado, com as partes que caíram ----------------
// um corpo de telhado de quatro águas atrás da platibanda; onde caiu, sobra o madeirame queimado à vista
function telhado(f, M, x0, x1, z0, z1, y, buracos, vazio = () => false) {
  const W = x1 - x0, D = z1 - z0, H = Math.min(4.2, D * 0.28), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const n = Math.max(1, Math.round(W / 6)), pw = W / n;
  for (let i = 0; i < n; i++) {
    const px = x0 + pw * (i + 0.5), cai = buracos(px); if (vazio(px)) continue; // (sobre o saguão não sobrou nem o madeirame)
    for (const lado of [1, -1]) {
      const ang = Math.atan2(H, D / 2), len = Math.hypot(H, D / 2);
      if (!cai) f.box(M.telha, pw + 0.02, 0.18, len, px, y + H / 2 - 0.09, cz + lado * D / 4, { noGround: true, rx: lado * ang, uv: { s: 3.6 } });
      else for (let k = 0; k < pw; k += 1.2) if (R() < 0.65) f.box(M.carvao, 0.18, 0.22, len * (0.4 + R() * 0.6), px - pw / 2 + 0.3 + k, y + H / 2 - 0.2, cz + lado * D / 4, { noGround: true, rx: lado * ang + (R() - 0.5) * 0.15 });
    }
  }
  void cx;
}

// a hera num trecho de fachada (no quadro dele): n panos, pendendo da cornija ou subindo do chão
function heraEm(f, M, L, topo, n) {
  for (let k = 0; k < n; k++) { const sobe = R() < 0.55, w = 2 + R() * 3.5, h = sobe ? 4 + R() * 9 : 3 + R() * 7, lx = (R() - 0.5) * (L - w);
    f.geo(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), M.hera[sobe ? 1 : 0], lx, sobe ? 0 : topo - h - 0.3, 0.2 + R() * 0.04, { uv: false }); }
}
// ---------------- o palácio inteiro ----------------
export function buildPalacio(scene, tex) {
  const M = materials(tex), B = new Batcher();
  const Y = PAL.y;
  const W0 = (lx, lz) => [-lx, -lz]; // (o quadro do palácio: girado 180°, a frente olhando para -z no mundo)
  const sub = (lx, lz, lry = 0) => { const [x, z] = W0(lx, lz); const f = frame(B, x, PY, z, Math.PI + lry); if (!lry && Math.abs(lz) < 0.01) { f.ceu = (c) => CAIU.some(([a, b]) => lx + c > a + 0.5 && lx + c < b - 0.5); f.aberto = (c, y0) => { const x = lx + c; return x > SALAS.x0 && x < SALAS.x1 + 0.5 && (y0 < Y.n1 - 0.1 || (x < SALAS.caiu && y0 < Y.n2 - 0.1)); }; } return f; }; // (aberto: as janelas das salas, por onde se vê dentro)
  const vaosDe = (L, n) => Array.from({ length: n }, (_, i) => -L / 2 + (L / n) * (i + 0.5));
  const runs = [];
  // a frente: pavilhão, ala, centro, ala, pavilhão
  const C = PAL.centro, A = PAL.ala, P = PAL.pav;
  runs.push({ cx: 0, L: C.x * 2, p: C.frente, n: C.vaos, kind: 'centro', topo: Y.topo });
  for (const s of [-1, 1]) {
    runs.push({ cx: s * (A.x0 + A.x1) / 2, L: A.x1 - A.x0, p: A.frente, n: A.vaos, kind: 'ala', topo: Y.topo });
    runs.push({ cx: s * (P.x0 + P.x1) / 2, L: P.x1 - P.x0, p: P.frente, n: P.vaos, kind: 'pav', topo: Y.pavTopo });
  }
  const tops = [];
  for (const r of runs) {
    const f = sub(r.cx, 0), vaos = vaosDe(r.L, r.n);
    fachada(B, M, f, { L: r.L, p: r.p, vaos, kind: r.kind, topo: r.topo });
    const ped = r.kind === 'ala' ? [-r.L / 2 + 0.4, ...vaos.slice(0, -1).map((v, i) => (v + vaos[i + 1]) / 2), r.L / 2 - 0.4] : [-r.L / 2 + 0.4, r.L / 2 - 0.4];
    if (r.kind !== 'centro') { const o = platibanda(B, M, f, { L: r.L, p: r.p, y: r.topo, pedestais: ped, falhas: r.kind === 'pav' ? 0.05 : 0.08 }); tops.push(o); }
    // a colisão: a parede inteira do trecho
    if (r.kind === 'centro') for (const s of [-1, 1]) addBox(s * (r.L / 2 + 1.3) / 2, -(r.p - PAL.T) / 2, r.L / 2 - 1.3, r.p + PAL.T, PY - 2, PY + r.topo); // (a porta do meio, aberta: a passagem para o saguão)
    else addBox(-r.cx, -(r.p - PAL.T) / 2, r.L, r.p + PAL.T, PY - 2, PY + r.topo);
  }
  // o frontão do centro: largo e baixo, sobre os cinco vãos, com o tímpano liso e a moldura em volta
  { const f = sub(0, 0), w = C.x * 2 + 0.6, h = 3.6, zf = C.frente;
    f.geo(ext(frontaoTri(w - 0.6, h - 0.5), PAL.T + C.frente), M.reboco, 0, Y.topo, -PAL.T);
    const lado = Math.hypot(w / 2, h), ang = Math.atan2(h, w / 2);
    for (const s of [-1, 1]) f.box(M.friso, lado + 0.4, 0.45, 0.9, s * w / 4, Y.topo + h / 2 - 0.25, zf - 0.1, { noGround: true, rz: -s * ang });
    f.box(M.friso, w + 0.4, 0.4, 0.9, 0, Y.topo - 0.05, zf - 0.1, { noGround: true });
    // o pedestal no vértice e os dois nas pontas: as urnas maiores
    for (const [x, y] of [[0, Y.topo + h - 0.1], [-w / 2 + 0.2, Y.topo + 0.3], [w / 2 - 0.2, Y.topo + 0.3]]) { f.box(M.friso, 0.9, 0.7, 0.9, x, y, zf - 0.4, { noGround: true }); f.geo(URNA, M.friso, x, y + 0.7, zf - 0.4, { s: 1.2, uv: false }); }
  }
  // os lados e os fundos do quadrilátero (sem sacada: só as janelas), e o pátio no meio
  const F = PAL.fundo, D = PAL.ala_prof, sideL = F - (P.frente + 0) - 0.0;
  for (const s of [-1, 1]) {
    const L = F - D, cz = -(D + F) / 2; // (do fundo do pavilhão até o canto dos fundos)
    const f = sub(s * P.x1, cz, s * Math.PI / 2);
    const n = Math.round(L / 3.8);
    fachada(B, M, f, { L, p: 0, vaos: vaosDe(L, n), kind: 'lado', topo: Y.topo });
    platibanda(B, M, f, { L, p: 0, y: Y.topo, pedestais: [-L / 2 + 0.4, L / 2 - 0.4], falhas: 0.1 });
    heraEm(f, M, L, Y.topo, 6);
    // o retorno do pavilhão (a ponta do corpo da frente, vista de lado)
    const zr0 = P.frente - PAL.T, Lr = zr0 + D, fr = sub(s * P.x1, (zr0 - D) / 2, s * Math.PI / 2); // (começa atrás da parede da frente do pavilhão, que já faz a quina)
    if (s > 0) fr.aberto = (c, y0) => y0 < Y.n1 - 0.1; // (as janelas do térreo da ponta: a sala da ampulheta)
    fachada(B, M, fr, { L: Lr, p: 0, vaos: vaosDe(Lr, 3), kind: 'lado', topo: Y.pavTopo });
    addBox(-s * (P.x1 - PAL.T / 2), (D + F) / 2, PAL.T, L, PY - 2, PY + Y.topo);
    addBox(-s * (P.x1 - PAL.T / 2), (D - zr0) / 2, PAL.T, Lr, PY - 2, PY + Y.pavTopo);
  }
  void sideL;
  { const f = sub(0, -F, Math.PI), L = P.x1 * 2; fachada(B, M, f, { L, p: 0, vaos: vaosDe(L, 25), kind: 'lado', topo: Y.topo }); platibanda(B, M, f, { L, p: 0, y: Y.topo, pedestais: [-L / 2 + 0.4, L / 2 - 0.4], falhas: 0.12 });
    heraEm(f, M, L, Y.topo, 8);
    addBox(0, F - PAL.T / 2, L, PAL.T, PY - 2, PY + Y.topo); }
  // o miolo escuro de cada corpo (os salões por trás das janelas) e a laje no alto de cada um
  const fM = sub(0, 0);
  const SAG = 11.4; // (o saguão, de -11,4 a 11,4 em x local: as paredes dele estão em saguao.js)
  { const xs = [-P.x1 + 0.9, ...CAIU.flat(), P.x1 - 0.9].sort((a, b) => a - b); // (de trecho em trecho: inteiro onde há telhado; só até o andar nobre onde tudo caiu)
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], cai = CAIU.some(([u, v]) => a >= u - 0.01 && b <= v + 0.01); if (a >= -SAG - 0.01 && b <= SALAS.caiu + 0.01) continue; const sala = a >= SALAS.caiu - 0.01; fM.box(M.escuro, b - a, (cai ? Y.n2 - 0.4 : Y.topo - 0.3) - (sala ? Y.n1 + 0.1 : 0), D - 1, (a + b) / 2, sala ? Y.n1 + 0.2 : 0.1, -PAL.T - (D - 1) / 2 - 0.02, { noGround: true }); } }
  for (const s of [-1, 1]) fM.box(M.escuro, D - 1, Y.topo - 0.3, F - 2 * D, s * (P.x1 - PAL.T - (D - 1) / 2 - 0.02), 0.1, -D - (F - 2 * D) / 2, { noGround: true });
  fM.box(M.escuro, P.x1 * 2 - 1.8, Y.topo - 0.3, D - 1.8, 0, 0.1, -F + PAL.T + (D - 1.8) / 2 + 0.02, { noGround: true });
  // o telhado: os corpos da frente, dos lados e dos fundos; caído no meio da ala esquerda, num pedaço do centro e nos fundos
  const caiu = (x) => CAIU.some(([a, b]) => x > a && x < b);
  telhado(fM, M, -P.x1 + 1, P.x1 - 1, -D + 0.5, -PAL.T - 0.2, Y.topo - 0.6, caiu, (x) => x > -SAG - 1 && x < SALAS.caiu + 1);
  // as árvores que nasceram nos salões sem telhado e no pátio: crescem por cima da linha do telhado
  const arvores = [[22, -23, 1.35], [17, -26, 1.1], [-1, -22, 1.25], [-10, -40, 1.6], [16, -55, 1.5], [-30, -62, 1.35], [30, -30, 1.45], [4, -28, 1.3], [-24, -26, 1.4], [8, -70, 1.3], [-6, -88, 1.2], [28, -48, 1.2]].map(([lx, lz, s]) => { const [x, z] = W0(lx, lz); return { x, z, y: PY, s }; });
  // a hera: pendendo da cornija em uns trechos, subindo do chão em outros
  const heras = [];
  for (const r of runs) for (let k = 0; k < (r.kind === 'centro' ? 2 : 3); k++) {
    const sobe = R() < 0.5, w = r.kind === 'centro' ? 2 + R() : 2 + R() * 3, h = sobe ? 4 + R() * 7 : 3 + R() * 6, lx = r.kind === 'centro' ? (k ? 1 : -1) * (9.3 + R() * 0.6) : r.cx + (R() - 0.5) * (r.L - w); // (no centro, só nas pontas: as portas e a placa ficam à vista)
    heras.push({ lx, z: r.p + 0.2 + R() * 0.05, w, h, y: sobe ? 0 : r.topo - h - 0.3, sobe });
  }
  for (const h of heras) { const f = sub(h.lx, 0); f.geo(new THREE.PlaneGeometry(h.w, h.h).translate(0, h.h / 2, 0), M.hera[h.sobe ? 1 : 0], 0, h.y, h.z, { uv: false }); }
  // o mato que nasceu nos vãos: pende do peitoril de algumas janelas (mais onde o andar de cima caiu e a chuva entra)
  for (const j of JANELAS) { if (j.y < PY + 1 || R() > (j.ceu ? 0.7 : 0.1)) continue; const w = j.w * (0.8 + R() * 0.5), h = 1.4 + R() * 2.4, f = frame(B, j.x, 0, j.z, j.ry);
    f.geo(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), M.hera[0], (R() - 0.5) * 0.3, j.y + 0.25 - h, 0.32, { uv: false }); } /* (rente à beira do peitoril, que sai 0,30) */
  // os balaústres e pedaços de cornija caídos na esplanada, junto da fachada, já no meio do mato
  const fG = sub(0, 0);
  for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * 100, z = 2.5 + R() * 4; if (Math.abs(x) < 14) continue; if (R() < 0.6) fG.geo(BALAUSTRE, M.friso, x, 0.09, z, { rx: Math.PI / 2, ry: R() * 6, uv: false }); else fG.box(M.friso, 0.6 + R() * 0.9, 0.3, 0.5, x, -0.05, z, { ry: R() * 3 }); }
  return { M, B, arvores, capim: [], janelas: JANELAS, frente: -C.frente, sub, W0 }; // (o B é construído em main.js, depois do saguão)
}
void mat4; void fbm;
