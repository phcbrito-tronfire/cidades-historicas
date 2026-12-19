// Plantas do pé do Fuji no gráfico alto: cedro (sugi), abeto, pinheiro-vermelho (akamatsu), faia e carvalho, bordo (momiji),
// cerejeira, bambu, susuki, o bambu rasteiro da mata (sasa), os cedros gigantes do santuário e as plantas de jardim: o
// pinheiro podado em nuvens (niwaki), as bolas de azaleia e a cerca viva. O tronco é um tubo com a casca em volta; a copa,
// muitos cartões com ramos desenhados (assets/japao_alto/plantas/folhas.webp, gerador folhas_jp.py), cada um com a luz do lado
// da copa em que está. As estações trocam o desenho da copa (flor, folha, galho nu) e a cor. De longe (mais de 300 m) cada
// árvore vira uma foto dela mesma em dois planos cruzados (longe.webp, gerador longe.mjs). As peças vêm de Roma e de Atenas.
// Nos outros níveis seguem as árvores simples de natureza.js.
import { WIND } from '../comum/vento.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, ver } from '../comum/util.js';
import { limb, paint, card, leafMaterial } from '../roma/plantas_alto.js';
import { bole, pad, core } from '../atenas/plantas_alto.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const cell = (i, j) => [i / 4, 1 - (j + 1) / 3, 1 / 4, 1 / 3]; // canto e tamanho de cada desenho no atlas de 4 x 3 (linha 0 em cima)
export const KIND = { sugi: cell(0, 0), momi: cell(1, 0), matsu: cell(2, 0), folhosa: cell(3, 0), momiji: cell(0, 1), flor: cell(1, 1), nus: cell(2, 1), bambu: cell(3, 1), susuki: cell(0, 2), cerca: cell(1, 2), sasa: cell(2, 2), arroz: cell(3, 2) };
const ANY = [0, 0, 1 / 4, 1 / 3]; // as folhosas usam o primeiro canto: o material desloca a textura para o desenho da estação
const rng = (seed) => { const R = mulberry32(seed); return [R, (a, b) => a + R() * (b - a)]; };
const tint = (g, f) => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const [r, gr, b] = f(p.getX(i), p.getY(i), p.getZ(i)); c.setXYZ(i, c.getX(i) * r, c.getY(i) * gr, c.getZ(i) * b); } return g; };

// cedro: fuste reto e alto, copa estreita de touceiras que pendem nas pontas. giant: os da alameda, com a base larga
function sugi(seed, { H = 23.5, rad = 2.7, r0 = 0.42, from = 0.3, clumps = 30, num = 9, size = 2.1, giant = false } = {}) {
  const [R, rr] = rng(seed), W = [], F = [], lean = rr(-0.25, 0.25);
  W.push(giant ? bole([v3(0, -0.6, 0), v3(0, H * 0.06, 0), v3(lean * 0.4, H * 0.4, 0), v3(lean, H * 0.93, 0)], r0, 0.10, { n: 16, m: 18, ridge: 0.10, twist: 0.25, flare: 0.65, seed, rep: 5 })
    : bole([v3(0, -0.5, 0), v3(0, H * 0.1, 0), v3(lean * 0.4, H * 0.45, 0), v3(lean, H * 0.96, 0)], r0, 0.04, { n: 10, m: 9, ridge: 0.06, twist: 0.2, flare: 0.45, seed, rep: 2 }));
  if (giant) for (let i = 0; i < 6; i++) { const a = i * 1.047 + rr(-0.25, 0.25), q = r0 * 1.25; W.push(limb([v3(Math.cos(a) * q * 2.1, -0.5, Math.sin(a) * q * 2.1), v3(Math.cos(a) * q * 1.25, 0.12, Math.sin(a) * q * 1.25), v3(Math.cos(a) * q * 0.75, 1.5, Math.sin(a) * q * 0.75)], r0 * 0.28, r0 * 0.20, 4, 6, i)); } // as raízes
  const prof = (t) => rad * (0.07 + 0.93 * Math.pow(clamp(1 - t), 0.80)) * Math.min(1, 0.62 + t * 3.2); // em ponta no alto, cheia embaixo
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + rr(0, 1), y = H * (from - 0.16 + i * 0.022); W.push(limb([v3(0, y, 0), v3(Math.cos(a) * rad * 0.3, y - 0.1, Math.sin(a) * rad * 0.3)], 0.05, 0.012, 1, 4, i)); } // galhos secos embaixo da copa
  { const g = new THREE.CylinderGeometry(1, 1, 1, 9, 9, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i) + 0.5), a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)) < 1e-3 ? 0 : prof(t) * (0.42 - 0.22 * t + 0.07 * Math.sin(a * 3 + t * 21)) * Math.min(1, 0.12 + t * 5); p.setXYZ(i, lean * t + Math.cos(a) * k, H * (from + 0.07 + t * (0.85 - from)), Math.sin(a) * k); } g.computeVertexNormals(); W.push(paint(g, 0.15, 0.40, 0.14)); } // o miolo escuro
  for (let i = 0; i < clumps; i++) {
    const t = Math.pow((i + 0.3) / clumps, 1.05), a = i * 2.39996 + rr(-0.3, 0.3), q = prof(t), y = H * (from + t * (0.97 - from)), o = v3(lean * t + Math.cos(a) * q * 0.52, y, Math.sin(a) * q * 0.52), mid = v3(lean * t, y - 0.9, 0), s = size * (1.12 - 0.62 * t), tom = rr(0.80, 1.14);
    for (let k = 0; k < num; k++) {
      const b = a + (k / (num - 1) - 0.5) * 2.3 + rr(-0.2, 0.2), out = v3(Math.cos(b), 0, Math.sin(b)), dn = k % 3, e = v3(o.x + out.x * q * rr(0.02, 0.30), o.y + [0.55, 0.05, -0.5][dn] * s * 0.6 + rr(-0.2, 0.2), o.z + out.z * q * rr(0.02, 0.30));
      F.push(card(KIND.sugi, e, v3(out.x, [0.95, 0.30, -0.35][dn] + rr(-0.15, 0.2), out.z), v3(rr(-0.8, 0.8), rr(0.1, 1), rr(-0.8, 0.8)), s * rr(0.85, 1.15), s * rr(0.9, 1.2), mid, (x, yy, z) => clamp(0.34 + 0.72 * (Math.hypot(x - lean * t, z) / (q + 0.15)) * (0.72 + 0.28 * (yy > y ? 1 : 0)), 0.3, 1.12) * tom, 0.85));
    }
  }
  for (let i = 0; i < 4; i++) F.push(card(KIND.sugi, v3(lean, H * 0.945 - 0.3, 0), v3(rr(-0.12, 0.12), 1, rr(-0.12, 0.12)), v3(Math.cos(i * 0.8), 0, Math.sin(i * 0.8)), size * 0.55, size * 0.95, v3(lean, H * 0.9, 0), 1)); // a ponta
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

// abeto do alto: andares de galhos chatos, o de cima mais curto
function fir(seed, { H = 12.8, rad = 2.5, tiers = 12 } = {}) {
  const [, rr] = rng(seed), W = [bole([v3(0, -0.4, 0), v3(0, H * 0.3, 0), v3(rr(-0.1, 0.1), H * 0.97, 0)], 0.27, 0.03, { n: 8, m: 8, ridge: 0.05, twist: 0.1, flare: 0.4, seed, rep: 1 })], F = [];
  tint(W[0], () => [0.95, 1.02, 1.05]);
  { const g = new THREE.ConeGeometry(rad * 0.40, H * 0.74, 8, 4, true); g.translate(0, H * 0.56, 0); W.push(paint(g, 0.14, 0.36, 0.17)); }
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = H * (0.17 + 0.78 * Math.pow(t, 0.92)), l = rad * (1.02 - 0.93 * t) * rr(0.9, 1.08) + 0.16, n = Math.round(8 - 3 * t), a0 = i * 1.1, mid = v3(0, y - l * 0.8 - 0.3, 0);
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * 2 * PI + rr(-0.18, 0.18), out = v3(Math.cos(a), 0, Math.sin(a)), o = v3(out.x * l * 0.10, y, out.z * l * 0.10), L = l * rr(0.92, 1.12), sh = (x, yy, z) => clamp(0.42 + 0.66 * Math.hypot(x, z) / (l + 0.1), 0.4, 1.1) * (0.86 + 0.2 * t);
      F.push(card(KIND.momi, o, v3(out.x, 0.16 - 0.34 * (1 - t), out.z), v3(out.x * 0.2, 1, out.z * 0.2), L * 1.05, L, mid, sh, 1.2), card(KIND.momi, v3(o.x, y - 0.03, o.z), v3(out.x, 0.02 - 0.5 * (1 - t), out.z), v3(-out.z + rr(-0.3, 0.3), 0.35, out.x + rr(-0.3, 0.3)), L * 0.8, L * 0.96, mid, (x, yy, z) => sh(x, yy, z) * 0.84, 1.2));
    }
  }
  for (let i = 0; i < 3; i++) F.push(card(KIND.momi, v3(0, H * 0.88, 0), v3(0, 1, 0), v3(Math.cos(i * 1.05), 0, Math.sin(i * 1.05)), 0.7, H * 0.13, v3(0, H * 0.8, 0), 1.05));
  return { wood: mergeGeometries(W), leaves: mergeGeometries(F) };
}

const PINE_BARK = (H) => (x, y) => { const t = clamp((y / H - 0.12) / 0.45); return [1.0 + 0.62 * t, 0.94 - 0.10 * t, 0.90 - 0.38 * t]; }; // a casca do akamatsu: cinza no pé, alaranjada em cima
// pinheiro-vermelho: tronco torto e nu, copa em nuvens chatas no alto
function matsu(seed, { H = 12.4, rad = 3.1, pads = 10, num = 20 } = {}) {
  const [R, rr] = rng(seed), W = [], F = [], la = rr(0, 6.28), k = rr(0.7, 1.5), X = Math.cos(la) * k, Z = Math.sin(la) * k, at = (t) => v3(X * t * t * 1.3 + 0.28 * Math.sin(t * 5.5 + seed), t * H * 0.92, Z * t * t * 1.3 + 0.28 * Math.cos(t * 4.4 + seed));
  W.push(bole([v3(at(0).x, -0.4, at(0).z), at(0.2), at(0.4), at(0.6), at(0.8), at(1)], 0.29, 0.07, { n: 13, m: 9, ridge: 0.06, twist: 0.3, flare: 0.45, seed, rep: 2 }));
  const o = { flat: 0.42, droop: 0.05, top: H, base: H * 0.5, low: 0.48, under: 1.55 };
  for (let i = 0; i < pads; i++) {
    const t = 0.52 + 0.47 * (i / (pads - 1)), a = la + i * 2.39996 + rr(-0.3, 0.3), l = i === pads - 1 ? 0 : rad * (1.35 - t * 0.72) * rr(0.62, 1), b = at(t), e = v3(b.x + Math.cos(a) * l, b.y + l * 0.16 + 0.35, b.z + Math.sin(a) * l), r = rad * rr(0.36, 0.48) * (1.12 - t * 0.28);
    if (l) W.push(limb([b, b.clone().lerp(e, 0.5).add(v3(rr(-0.15, 0.15), -0.16, rr(-0.15, 0.15))), e], 0.085, 0.028, 4, 5, i)); core(W, v3(e.x, e.y - 0.05, e.z), r * 0.52, 0.30, [0.20, 0.42, 0.16]);
    pad(F, R, KIND.matsu, e, r, num, 1.12, v3(b.x, b.y - 0.5, b.z), o);
  }
  return { wood: tint(mergeGeometries(W), PINE_BARK(H)), leaves: mergeGeometries(F) };
}

// folhosa de copa cheia (faia, carvalho). Sem miolo: no inverno a copa é só galho
function broad(seed, { H = 10.6, rad = 3.9, pads = 15, num = 22, h = 3.4, size = 1.65, flat = 0.78, r0 = 0.33, wide = 0.72, stems = 1, droop = 0.25, sy = [0.5, 0.64, 0.8], bark = [1, 1, 1], low = 0.5, dark = 0.42 } = {}) {
  const [R, rr] = rng(seed), W = [], F = [], mid = v3(rr(-0.2, 0.2), H * 0.60, rr(-0.2, 0.2)), forks = [];
  for (let s = 0; s < stems; s++) { const a = (s / stems) * 2 * PI + rr(0, 1), q = stems > 1 ? 0.75 : 0.15, f = v3(Math.cos(a) * q, h * rr(0.9, 1.08), Math.sin(a) * q); forks.push(f); W.push(bole([v3(f.x * 0.12, -0.4, f.z * 0.12), v3(f.x * 0.2, h * 0.35, f.z * 0.2), v3(f.x * 0.6 + rr(-0.1, 0.1), h * 0.72, f.z * 0.6), f], r0 * (stems > 1 ? 0.72 : 1), r0 * 0.62, { n: 8, m: 10, ridge: 0.07, twist: 0.3, flare: 0.5, seed: seed + s, rep: 2 })); }
  const o = { flat, droop, top: H, base: H * 0.36, low, under: 1.9 }, ends = [];
  for (let i = 0; i < pads; i++) {
    const a = i * 2.39996 + rr(-0.2, 0.2), ring = i % 3, d = i ? rad * (ring === 2 ? rr(0.26, 0.46) : ring ? rr(wide - 0.16, wide + 0.02) : rr(wide - 0.10, wide + 0.06)) : 0, y = i ? H * (sy[ring] + rr(-0.035, 0.035)) : H * 0.86, c = v3(mid.x + Math.cos(a) * d, y, mid.z + Math.sin(a) * d), r = rad * rr(0.34, 0.44);
    ends.push([c, a]); pad(F, R, ANY, c, r, num, size, mid, o); for (let k = 0; k < 5; k++) F.push(card(ANY, v3(c.x + rr(-0.3, 0.3), c.y - r * 0.2, c.z + rr(-0.3, 0.3)), v3(rr(-1, 1), rr(-0.3, 1), rr(-1, 1)), v3(rr(-1, 1), rr(-0.4, 1), rr(-1, 1)), size * 1.1, size * 1.1, mid, dark)); // os de dentro, no escuro
  }
  ends.forEach(([c, a], i) => { const f = forks[i % forks.length], m = f.clone().lerp(c, 0.5).add(v3(rr(-0.2, 0.2), 0.25, rr(-0.2, 0.2))); W.push(limb([v3(f.x * 0.9, f.y - 0.25 - (i % 4) * 0.12, f.z * 0.9), m, c], i < 5 ? 0.15 : 0.10, 0.03, 5, 5, i)); for (const s of [-0.5, 0.5]) { const g = v3(c.x + Math.cos(a + s * 2) * rad * 0.26, c.y + rr(0.1, 0.5), c.z + Math.sin(a + s * 2) * rad * 0.26); W.push(limb([m, m.clone().lerp(g, 0.6).add(v3(0, 0.1, 0)), g], 0.05, 0.015, 3, 4, i)); } });
  return { wood: tint(mergeGeometries(W), () => bark), leaves: mergeGeometries(F) };
}

// o topo do bambu: raminhos que saem dos nós da metade de cima e pendem (bend: a curva do colmo, de natureza.js)
function bambooTop(bend) {
  const [, rr] = rng(91), F = [];
  for (let i = 0; i < 17; i++) { const t = i / 16, y = 4.9 + 6.0 * Math.pow(t, 0.85), a = i * 2.39996 + rr(-0.3, 0.3), out = v3(Math.cos(a), 0, Math.sin(a)), l = (1.75 - 0.75 * Math.abs(t - 0.35)) * rr(0.85, 1.15); F.push(card(KIND.bambu, v3(bend(y), y, 0), v3(out.x, 0.62 - 0.35 * (1 - t), out.z), v3(rr(-0.7, 0.7), 1, rr(-0.7, 0.7)), l * 1.05, l, v3(bend(y), y - 0.7, 0), (x, yy, z) => clamp(0.55 + 0.4 * Math.hypot(x - bend(y), z), 0.5, 1.12), 0.9)); }
  for (let i = 0; i < 3; i++) F.push(card(KIND.bambu, v3(bend(10.6), 10.5, 0), v3(0.35 + rr(-0.2, 0.2), 1, rr(-0.3, 0.3)), v3(Math.cos(i * 1.05), 0, Math.sin(i * 1.05)), 1.1, 1.35, v3(bend(10), 9.6, 0), 1.08));
  return mergeGeometries(F);
}

const fan = (kind, n, w, h, seed, spread = 0.2) => { const [, rr] = rng(seed), F = []; for (let i = 0; i < n; i++) { const a = (i / n) * PI + rr(0, 0.3); F.push(card(kind, v3(rr(-0.05, 0.05), -0.04, rr(-0.05, 0.05)), v3(rr(-spread, spread), 1, rr(-spread, spread)), v3(Math.sin(a), 0, Math.cos(a)), w, h, v3(0, -h * 0.8, 0), (x, y) => clamp(0.5 + 0.75 * y / h, 0.5, 1.12))); } return mergeGeometries(F); };
function sasaGeo(seed) { const [, rr] = rng(seed), F = []; for (let i = 0; i < 9; i++) { const a = i * 2.39996, t = i / 9, s = rr(0.75, 1.05); F.push(card(KIND.sasa, v3(Math.cos(a) * t * 0.5, -0.05, Math.sin(a) * t * 0.5), v3(Math.cos(a) * (0.2 + t * 0.7), 1, Math.sin(a) * (0.2 + t * 0.7)), v3(rr(-1, 1), rr(0, 0.7), rr(-1, 1)), s, s * 0.92, v3(0, -0.4, 0), (x, y) => clamp(0.42 + y * 0.85, 0.42, 1.1))); } return mergeGeometries(F); }

// pinheiro de jardim (niwaki): tronco baixo em S, galhos deitados e uma nuvem de agulha bem podada em cada ponta
function niwaki(seed, { H = 3.5, rad = 1.35 } = {}) {
  const [R, rr] = rng(seed), W = [], F = [], at = (t) => v3(0.42 * Math.sin(t * 4.6 + seed) * (0.3 + t), t * H * 0.9, 0.30 * Math.sin(t * 3.7 + seed * 2) * (0.3 + t));
  W.push(bole([v3(at(0).x, -0.3, at(0).z), at(0.2), at(0.4), at(0.6), at(0.8), at(1)], 0.15, 0.05, { n: 14, m: 10, ridge: 0.13, twist: 0.8, flare: 0.8, seed, rep: 1 }));
  const n = 8; for (let i = 0; i < n; i++) {
    const t = 0.34 + 0.66 * (i / (n - 1)), last = i === n - 1, b = at(t), a = i * 2.5 + rr(-0.3, 0.3), l = last ? 0 : rad * (1.2 - 0.75 * t) * rr(0.85, 1.1), e = v3(b.x + Math.cos(a) * l, b.y + (last ? 0.1 : 0.05), b.z + Math.sin(a) * l), r = (last ? 0.52 : 0.62 - 0.2 * t) * rr(0.9, 1.1);
    if (!last) W.push(limb([b, b.clone().lerp(e, 0.5).add(v3(rr(-0.06, 0.06), -0.10, rr(-0.06, 0.06))), e], 0.05, 0.022, 4, 6, i));
    { const g = new THREE.SphereGeometry(1, 10, 6); g.scale(r * 0.80, r * 0.34, r * 0.80); g.translate(e.x, e.y + r * 0.12, e.z); W.push(paint(g, 0.16, 0.42, 0.14)); }
    for (let k = 0; k < 46; k++) { const y = 1 - 1.25 * (k + 0.5) / 46, q = Math.sqrt(Math.max(0, 1 - y * y)), c = k * 2.39996, d = v3(Math.cos(c) * q, y, Math.sin(c) * q), s = rr(0.32, 0.46); F.push(card(KIND.matsu, v3(e.x + d.x * r * 0.72, e.y + r * 0.10 + d.y * r * 0.26, e.z + d.z * r * 0.72), v3(d.x * 0.55 + rr(-0.2, 0.2), 0.85 + d.y * 0.4, d.z * 0.55 + rr(-0.2, 0.2)), v3(rr(-1, 1), rr(-0.2, 1), rr(-1, 1)), s, s, v3(e.x, e.y - r * 0.5, e.z), clamp(0.62 + 0.55 * y, 0.45, 1.12), 1.3)); }
  }
  return { wood: tint(mergeGeometries(W), (x, y, z) => [1.15, 0.94, 0.80]), leaves: mergeGeometries(F) };
}

// bola podada de azaleia ou tsuge (pé em y = 0): o miolo com a folhagem desenhada e as folhas soltas em volta. Sem cor por vértice
export function clipped(rx, ry, rz, seed, n = 60) {
  const [, rr] = rng(seed), core = new THREE.SphereGeometry(1, 18, 10), p = core.attributes.position, u = core.attributes.uv; core.scale(rx * 0.95, ry * 0.95, rz * 0.95); core.translate(0, ry * 0.72, 0);
  for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * Math.round((rx + rz) * 2.6), u.getY(i) * Math.max(1, Math.round(ry * 2.6)));
  const F = []; for (let i = 0; i < n; i++) { const y = 1 - 1.6 * (i + 0.5) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = v3(Math.cos(a) * q, y, Math.sin(a) * q), s = rr(0.20, 0.30); F.push(card(KIND.cerca, v3(d.x * rx * 0.90, ry * 0.72 + d.y * ry * 0.90, d.z * rz * 0.90), v3(d.x + rr(-0.6, 0.6), d.y + 0.3, d.z + rr(-0.6, 0.6)), v3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), s, s, v3(0, ry * 0.4, 0), 1)); }
  const leaves = mergeGeometries(F); leaves.deleteAttribute('color'); return { core: core.toNonIndexed(), leaves: leaves.toNonIndexed() };
}
// as folhas que saem da cerca viva (w x h x d, pé em y = 0): em cima e nos dois lados
export function hedgeLeaves(w, h, d, seed) {
  const [, rr] = rng(seed), F = [], C = v3(0, 0, 0), put = (x, y, z, up) => { const s = rr(0.19, 0.30); C.set(x - up.x, y - up.y - 0.2, z - up.z); F.push(card(KIND.cerca, v3(x, y, z), up.clone().add(v3(rr(-0.6, 0.6), rr(-0.1, 0.5), rr(-0.6, 0.6))), v3(rr(-1, 1), rr(-1, 1), rr(-1, 1)), s, s, C.clone(), 1)); };
  for (let i = 0, n = Math.round(w * 13); i < n; i++) put((i / n - 0.5) * w + rr(-0.05, 0.05), h - 0.08, rr(-0.5, 0.5) * d, v3(0, 1, 0));
  for (const s of [-1, 1]) { for (let i = 0, n = Math.round(w * h * 11); i < n; i++) put(rr(-0.5, 0.5) * w, rr(0.06, 0.98) * h, s * (d / 2 - 0.07), v3(0, 0.15, s)); for (let i = 0, n = Math.round(d * h * 12); i < n; i++) put(s * (w / 2 - 0.07), rr(0.06, 0.98) * h, rr(-0.5, 0.5) * d, v3(s, 0.15, 0)); }
  const g = mergeGeometries(F); g.deleteAttribute('color'); return g.toNonIndexed();
}

// ---- o arroz: a fileira de 3,6 m que se repete, em duas tiras abertas em V; e o feixe pendurado no varal, de ponta-cabeça
export function riceFine(P) {
  const strip = (s) => { const g = new THREE.PlaneGeometry(1, 1, 6, 2), p = g.attributes.position, c = [], n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5; p.setXYZ(i, p.getX(i), y, s * y * 0.20); n.setXYZ(i, 0, 0.86, s * 0.5); const k = 0.42 + 0.68 * y; c.push(k, k, k); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const m = jpLeaf(P.rice, { vertexColors: true, alphaTest: 0.22 }); m.userData.noLod = true;
  // o vento próprio da fileira: ondas que correm pelo campo, só para os lados (o vento comum mexe na medida da peça, e a fileira é uma peça de 36 m esticada: virava risco)
  { const prev = m.onBeforeCompile; m.onBeforeCompile = function (s, r) { prev.call(this, s, r); s.uniforms.uArroz = WIND; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uArroz;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 w = instanceMatrix * vec4( position, 1.0 ); float a = uArroz.z * 1.3 - w.x * 0.16 - w.z * 0.21; transformed.z += position.y * position.y * ( 0.10 * sin( a ) + 0.05 * sin( a * 2.3 + w.x * 0.5 ) + 0.04 ); }'); }; m.customProgramCacheKey = () => 'arroz-japao'; }
  const sheaf = mergeGeometries([0, 1, 2, 3].map((i) => card(KIND.arroz, v3(0, 0.46, 0), v3(Math.cos(i * 1.6) * 0.16, -1, Math.sin(i * 1.6) * 0.16), v3(Math.cos(i * 0.785), 0, Math.sin(i * 0.785)), 0.46, 0.98, v3(0, 0.1, 0), (x, y) => clamp(0.95 + y * 0.4, 0.5, 1.15))));
  return { geo: mergeGeometries([strip(1), strip(-1)]), mat: m, sheaf, sheafM: (() => { const q = jpLeaf(P.map, { vertexColors: true, alphaTest: 0.3 }); q.color.setRGB(1.25, 0.92, 0.42); return q; })(), full: (v) => P.rice.offset.set(0, v ? 0 : 0.5) };
}

// ---- a foto de cada árvore para longe: [coluna, linha, largura, altura] no atlas de 4 x 2 (longe.webp)
export const SHOT = { sugi: [0, 0, 8.4, 25.2], fir: [1, 0, 6.4, 13.6], pine: [2, 0, 10.4, 14.2], broad: [3, 0, 11.2, 12.2], maple: [0, 1, 9.6, 9.4], sakura: [1, 1, 11.6, 8.6], nus: [2, 1, 11.2, 12.2], cheia: [3, 1, 11.6, 8.6] };
// a folha na sombra recebe a luz que atravessa as outras folhas, não só o azul do céu; e quase não espelha o céu
const GREEN = 'reflectedLight.indirectDiffuse *= vec3( 1.22, 1.08, 0.66 ); reflectedLight.directDiffuse *= vec3( 1.04, 1.0, 0.92 );\n#include <aomap_fragment>';
function jpLeaf(map, { flower = false, ...o }) {
  const m = leafMaterial(map, { envMapIntensity: 0.32, roughness: 0.85, ...o }), prev = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) { prev.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', flower ? GREEN.replace('1.22, 1.08, 0.66', '1.14, 1.0, 0.90').replace('1.04, 1.0, 0.92', '1.0, 1.0, 1.0') : GREEN); };
  m.customProgramCacheKey = () => 'folha-japao' + flower; return m;
}
const shotCell = ([i, j]) => [i / 4, 1 - (j + 1) / 2, 1 / 4, 1 / 2];
function shotGeo(k, season) { const [, , w, h] = SHOT[k], c = season ? [0, 0, 1 / 4, 1 / 2] : shotCell(SHOT[k]), C = v3(0, h * 0.35, 0), F = [0, 1].map((i) => card(c, v3(0, -0.3, 0), v3(0, 1, 0), v3(i, 0, 1 - i), w, h, C, 1, 1.4)); const g = mergeGeometries(F); g.deleteAttribute('color'); return g; }

export async function loadJapanPlants(aniso = 8) {
  const L = new THREE.TextureLoader(), load = async (f, srgb) => { const t = await L.loadAsync(ver('assets/' + f)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const bark = async (dir) => { const [map, normalMap] = await Promise.all([load(dir + '/cor.jpg', true), load(dir + '/nor.jpg')]); for (const t of [map, normalMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map, normalMap, vertexColors: true, roughness: 1, metalness: 0 }); m.userData.noLod = true; return m; };
  const [map, far, rice, cedarBark, cherryBark, pineBark, bambooBark] = await Promise.all([load('japao_alto/plantas/folhas.webp', true), load('japao_alto/plantas/longe.webp', true).catch(() => null), load('japao_alto/plantas/arroz.webp', true), bark('japao_alto/cascasugi').then((m) => { m.color.setRGB(0.80, 0.90, 0.92); return m; }), bark('japao_alto/cascacer'), bark('roma_alto/casca'), bark('japao_alto/bambu')]);
  // cada espécie que muda com a estação tem a sua janela na mesma textura (a imagem sobe uma vez só para a placa)
  const view = (t) => { const c = t.clone(); c.version = t.version; return c; }, depthOf = (m) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m, alphaTest: 0.36, side: THREE.DoubleSide });
  const snowy = [], leaf = (t = map, o = {}) => jpLeaf(t, { vertexColors: true, ...o });
  const sp = (t, o) => { const m = leaf(t, o); m.userData.depth = depthOf(t); return m; }, farM = (t, flower = false) => { if (!t) return null; const m = jpLeaf(t, { alphaTest: 0.42, flower }); m.color.setScalar(0.86); if (t === far) snowy.push(m); return m; };
  const ever = depthOf(map), evergreen = (o) => { const m = leaf(map, o); m.userData.depth = ever; snowy.push(m); return m; }; // (snowy: no inverno a neve pousa na copa do que não perde a folha)
  rice.wrapS = THREE.RepeatWrapping; rice.repeat.set(10, 0.5);
  return {
    map, far, rice, bark: { cedar: cedarBark, cherry: cherryBark, pine: pineBark, bamboo: Object.assign(bambooBark, { vertexColors: false, roughness: 0.5 }) },
    snowy, sugiM: evergreen(), firM: evergreen(), pineM: evergreen(), bambooM: evergreen(), sasaM: evergreen(), susukiM: evergreen({ alphaTest: 0.3, roughness: 0.95 }),
    broadM: sp(view(map)), mapleM: sp(view(map)), sakuraM: sp(view(map), { flower: true }), cardM: jpLeaf(map, {}), // cardM: cercas e bolas, juntadas com os prédios
    farM: { ever: farM(far), broad: farM(far && view(far)), maple: farM(far && view(far)), sakura: farM(far && view(far), true) },
    trees: {
      sugi: [sugi(3), sugi(17, { H: 21.5, rad: 2.45, clumps: 27 })], giant: [sugi(41, { H: 30, rad: 4.3, r0: 0.74, from: 0.36, clumps: 42, num: 11, size: 2.7, giant: true }), sugi(59, { H: 28.5, rad: 4.0, r0: 0.70, from: 0.33, clumps: 40, num: 11, size: 2.6, giant: true })],
      fir: [fir(5), fir(23, { H: 11.6, rad: 2.3, tiers: 11 })], pine: [matsu(7), matsu(19, { H: 11.2, rad: 2.8, pads: 9 }), matsu(43, { H: 13.2, rad: 3.3, pads: 11 })],
      broad: [broad(5, { H: 11.4, rad: 3.7, pads: 20, num: 19, h: 3.9, size: 1.5, flat: 0.9, wide: 0.66, sy: [0.47, 0.62, 0.79], bark: [0.95, 1.0, 1.02] }), broad(29, { H: 10.2, rad: 3.9, pads: 19, num: 19, h: 3.3, size: 1.5, flat: 0.9, wide: 0.68, sy: [0.45, 0.60, 0.78], bark: [0.82, 0.80, 0.78] })],
      maple: [broad(11, { H: 7.6, rad: 3.4, h: 1.9, pads: 14, num: 20, size: 1.25, flat: 0.36, r0: 0.21, stems: 3, sy: [0.46, 0.66, 0.84], droop: 0.1, bark: [0.86, 0.90, 0.88] }), broad(37, { H: 8.4, rad: 3.2, h: 2.3, pads: 14, num: 20, size: 1.25, flat: 0.36, r0: 0.23, stems: 2, sy: [0.48, 0.68, 0.85], droop: 0.1, bark: [0.86, 0.90, 0.88] })],
      sakura: [broad(13, { H: 6.8, rad: 4.1, h: 1.9, pads: 16, num: 21, size: 1.3, flat: 0.55, r0: 0.28, stems: 2, sy: [0.52, 0.70, 0.86], droop: 0.3, low: 0.74, dark: 0.66 }), broad(31, { H: 7.4, rad: 3.8, h: 2.2, pads: 15, num: 21, size: 1.3, flat: 0.6, r0: 0.30, stems: 1, sy: [0.50, 0.68, 0.85], droop: 0.3, low: 0.74, dark: 0.66 })],
      niwaki: [niwaki(2), niwaki(5, { H: 3.0, rad: 1.5 })],
    },
    bambooTop, susuki: fan(KIND.susuki, 3, 1.75, 1.75, 6, 0.12), sasa: sasaGeo(8),
    shot: { giant: shotGeo('sugi').scale(1.26, 1.25, 1.26), sugi: shotGeo('sugi'), fir: shotGeo('fir'), pine: shotGeo('pine'), broad: shotGeo('broad', true), maple: shotGeo('maple', true), sakura: shotGeo('sakura', true) },
  };
}

// as estações: o desenho (flor, folha, galho nu) e a cor de cada espécie
const LOOK = {
  primavera: { broad: ['folhosa', 0x8fa964], maple: ['momiji', 0x9ba463], sakura: ['flor', 0xffffff], sugi: 0xffffff, fir: 0xffffff, pine: 0xffffff, susuki: 0xb8bc80 },
  verao: { broad: ['folhosa', 0x769a4a], maple: ['momiji', 0x7c9c4a], sakura: ['folhosa', 0x749848], sugi: 0xf4fbe8, fir: 0xffffff, pine: 0xffffff, susuki: 0x94ae62 },
  outono: { broad: ['folhosa', 0xe0a848], maple: ['momiji', 0xd85a38], sakura: ['folhosa', 0xd07a48], sugi: 0xfff0cc, fir: 0xfff8e8, pine: 0xfffbe8, susuki: 0xeccb98 },
  inverno: { broad: ['nus', 0xffffff], maple: ['nus', 0xfff2ee], sakura: ['nus', 0xe8dcda], sugi: 0xe8d8c4, fir: 0xe4ece8, pine: 0xeef0e4, susuki: 0xd8c4a0 },
};
export function dressSeason(P, sn) {
  const S = LOOK[sn];
  for (const k of ['broad', 'maple', 'sakura']) {
    const [pic, hex] = S[k], m = P[k + 'M'], f = P.farM[k]; m.map.offset.set(KIND[pic][0], KIND[pic][1]); m.color.setHex(hex); if (pic === 'flor') m.color.setRGB(1.22, 1.06, 1.12); // (a flor deixa passar a luz)
    if (f) { const c = shotCell(SHOT[pic === 'nus' ? 'nus' : k === 'sakura' && pic === 'folhosa' ? 'cheia' : k]); f.map.offset.set(c[0], c[1]); f.color.copy(m.color).multiplyScalar(0.86); }
  }
  for (const k of ['sugi', 'fir', 'pine', 'susuki']) P[k + 'M'].color.setHex(S[k]);
}
