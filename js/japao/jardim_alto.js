// O jardim japonês no gráfico alto: a cerca viva (ikegaki), as bolas podadas de azaleia (karikomi), as pedras assentadas com
// um terço enterrado e as fileiras de chá em meia-cana. O corpo é cheio, com a folhagem miúda desenhada (M.hedge), e folhas
// soltas (M.leafCard) quebram o contorno. Tudo entra junto com os prédios (batcher.js): não pesa uma chamada de desenho a mais
// por planta.
import * as THREE from 'three';
import { clipped, hedgeLeaves } from './plantas_alto.js';
import { rockGeo } from './pecas_alto.js';
import { terrainHeight } from './terrain.js';

const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };

export function hedgeFine(f, M, w, h, d, lx, lz, seed = 0) {
  const v = Math.abs(seed) % 3; f.box(M.hedge, w - 0.08, h - 0.05, d - 0.10, lx, 0, lz);
  f.geo(once(`cerca${w}|${h}|${d}|${v}`, () => hedgeLeaves(w, h, d, 11 + v)), M.leafCard, lx, 0, lz, { uv: false });
}
// bola podada de raio s (achatada), com o pé no chão
export function bushFine(B, M, x, z, s, seed = 1, y = terrainHeight(x, z)) {
  const v = Math.abs(seed) % 3, g = once('bola' + v, () => clipped([1.05, 1.2, 0.95][v], [0.78, 0.70, 0.86][v], [1.0, 0.92, 1.08][v], 21 + v, 130)), ry = (x * 5 + z * 3) % 6.28;
  B.geo(g.core, M.hedge, x, y - 0.04, z, { s, ry, uv: false }); B.geo(g.leaves, M.leafCard, x, y - 0.04, z, { s, ry, uv: false });
}
export function rockFine(B, M, x, z, s, seed = 0, y = terrainHeight(x, z)) {
  const q = Math.abs(Math.sin(x * 7.1 + z * 3.3)); B.geo(rockGeo(Math.abs(seed) % 4), M.boulder, x, y + s * 0.12, z, { sx: s * (1.05 + 0.3 * q), sy: s * (0.62 + 0.25 * (1 - q)), sz: s, ry: (x + z * 2) % 6.28, uv: false });
}
// 2 m de fileira de chá: meia-cana baixa e cheia, com os brotos novos em cima
export function teaFine(B, M, x, y, z, k = 0) {
  const body = once('cha', () => { const g = new THREE.CylinderGeometry(1, 1, 2.1, 14, 1, true, 0, Math.PI), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getZ(i); p.setXYZ(i, Math.sign(a) * Math.pow(Math.abs(a), 0.8) * 0.78, p.getY(i), Math.sign(c) * Math.pow(Math.abs(c), 0.85) * 0.76); } g.rotateZ(Math.PI / 2); g.computeVertexNormals(); return g.toNonIndexed(); });
  const v = Math.abs(k) % 3, leaves = once('chafolha' + v, () => { const g = hedgeLeaves(2.1, 0.80, 1.15, 31 + v), p = g.attributes.position; void p; return g; });
  B.geo(body, M.hedge, x, y, z, { uv: false }); B.geo(leaves, M.leafCard, x, y, z, { uv: false });
}
