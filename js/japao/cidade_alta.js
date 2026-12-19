// O Japão no gráfico alto: o mesmo padrão de Mênfis, Roma e Atenas, com os materiais da vila ao pé do Fuji.
//  - madeira de cedro: o veio corre sempre ao comprido da peça (cada viga e cada tábua mede a si mesma); tábuas nas
//    paredes e nos pisos, peça inteiriça nos pilares, tábua queimada (yakisugi) nas portas pesadas, laca nos torii;
//  - parede de barro com palha (taipa) nas casas de palha, cal (shikkui) sobre barro nas lojas, no templo e nos armazéns;
//  - telha, palha e casca de cipreste com beirada, forro, cumeeira e espigões (telhados_alto.js);
//  - shōji, fusuma, tatame e grade koshi do tamanho certo: cada folha cabe inteira no vão; à noite só o papel acende;
//  - o chão: terra batida na rua, relva, folhas secas na mata, seixos no riacho.
// Tudo entra trocando os materiais da cidade (buildings.js) e o desenho do terreno; nos outros níveis nada disto é
// baixado. As superfícies saem de um gerador em Python (_arquivos/japao/geradores).
import { dressMarket } from './mercado_alto.js';
import * as THREE from 'three';
import { ver } from '../comum/util.js';
import { bakedMaterial } from '../comum/camadas.js';
import { plasterWall, measureWall } from '../comum/paredes.js';
import { loadJapanPlants } from './plantas_alto.js';
import { STREET, STREAM, BAMBOO, BAMBOO_PATH, INARI, TRAIL, TAMEIKE, SHRINE, TEMPLE, polyDist } from './terrain.js';

const loader = new THREE.TextureLoader();
const load = (f, srgb = false) => loader.loadAsync(ver('assets/' + f)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
const pair = (d, c = 'cor') => Promise.all([load(d + '/' + c + '.jpg', true), load(d + '/nor.jpg')]).then(([a, n]) => ({ d: a, n }));

const NAMES = ['tabuas', 'viga', 'yaki', 'laca', 'taipa', 'cal', 'namako', 'kawara', 'hongawara', 'beiral', 'beiralt', 'cumeeira', 'palha', 'palhacorte', 'palhadentro', 'hiwada', 'forro', 'ishigaki', 'granito', 'lava', 'basalto', 'terra', 'cascalho', 'relva', 'mata', 'tatame', 'fusuma', 'shoji', 'koshi', 'bambu', 'cerca'];
export async function loadJapan() {
  const A = {}, own = Promise.all(NAMES.map(async (n) => { A[n] = await pair('japao_alto/' + n); }));
  const plants = loadJapanPlants();
  [A.grain, A.plaster, A.wallN, A.wallM, A.luz] = await Promise.all([pair('roma_alto/grao'), pair('roma_alto/reboco', 'diff'), load('roma_alto/parede/normal.jpg'), load('roma_alto/parede/mascara.jpg'), load('japao_alto/shoji/luz.jpg', true)]);
  await own; A.plants = await plants; A.brick = A.taipa; A.paint = A.cal; return A;
}

// ---- cada peça mede a si mesma, em metros
const put = (g, U) => g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
const rand = (x, y, z) => Math.abs(Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453) % 1;
const centre = (g) => { g.computeBoundingBox(); const b = g.boundingBox; return [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2, b]; };
// os três eixos da caixa, já girada, com o tamanho e o começo em cada um (as faces vêm aos pares: ±x, ±y, ±z)
function boxAxes(g) {
  const P = g.attributes.position, N = g.attributes.normal;
  return [0, 12, 24].map((f) => { const x = N.getX(f), y = N.getY(f), z = N.getZ(f); let lo = 1e9, hi = -1e9; for (let i = 0; i < 36; i++) { const q = P.getX(i) * x + P.getY(i) * y + P.getZ(i) * z; if (q < lo) lo = q; if (q > hi) hi = q; } return { x, y, z, lo, len: hi - lo }; });
}
const dot = (P, i, a) => P.getX(i) * a.x + P.getY(i) * a.y + P.getZ(i) * a.z;
// madeira: o veio (v) acompanha o comprimento; nas paredes de tábua, em pé
function grain(g) {
  const P = g.attributes.position, n = P.count; if (n !== 36) return lathe(g);
  const ax = boxAxes(g), s = [...ax].sort((p, q) => q.len - p.len), wall = s[1].len > 0.55 && s[2].len < 0.4 && Math.abs(s[2].y) < 0.6, up = ax.find((a) => Math.abs(a.y) > 0.9), along = wall && up ? up : s[0];
  const [cx, cy, cz] = centre(g), ou = rand(cx, cy, cz) * 7, ov = rand(cz, cx, cy) * 7, U = new Float32Array(72);
  for (let i = 0; i < 36; i++) { const nf = ax[Math.floor(i / 12)], v = nf === along ? s.find((a) => a !== nf) : along, u = ax.find((a) => a !== nf && a !== v); U[i * 2] = dot(P, i, u) - u.lo + ou; U[i * 2 + 1] = dot(P, i, v) - v.lo + ov; }
  put(g, U);
}
// redondo em pé (colunas, potes): a volta vira um número inteiro de repetições; deitado ou torto: pelo eixo de cada face
const lathes = (around) => (g) => {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count; if (n === 36) return flat(g);
  const [cx, , cz, b] = centre(g), w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y;
  if (Math.abs(w - d) > 0.12 * Math.max(w, d) || h < w * 0.6) return planar(g);
  const R = (w + d) / 4, rep = Math.max(1, Math.round((2 * Math.PI * R) / around)), off = rand(cx, b.min.y, cz) * around, U = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 3) {
    const A = [0, 1, 2].map((j) => Math.atan2(P.getZ(i + j) - cz, P.getX(i + j) - cx) / (2 * Math.PI)), m = Math.max(...A), cap = Math.abs(N.getY(i) + N.getY(i + 1) + N.getY(i + 2)) > 2.6;
    for (let j = 0; j < 3; j++) { const k = i + j; let a = A[j]; if (m - a > 0.5) a += 1; U[k * 2] = cap ? P.getX(k) : -a * rep * around + off; U[k * 2 + 1] = cap ? P.getZ(k) : P.getY(k) - b.min.y + off; }
  }
  put(g, U);
};
const lathe = lathes(0.6);
function planar(g) { // por triângulo, pelo eixo dominante (pedras, formas soltas)
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 3) {
    const a = Math.abs(N.getX(i) + N.getX(i + 1) + N.getX(i + 2)), b = Math.abs(N.getY(i) + N.getY(i + 1) + N.getY(i + 2)), c = Math.abs(N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2));
    for (let j = i; j < i + 3; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j); if (b >= a && b >= c) { U[j * 2] = x; U[j * 2 + 1] = z; } else if (a >= c) { U[j * 2] = z; U[j * 2 + 1] = y; } else { U[j * 2] = x; U[j * 2 + 1] = y; } }
  }
  put(g, U);
}
function flat(g) { // caixa: metros ao longo de cada face, seja qual for o giro do prédio
  const P = g.attributes.position; if (P.count !== 36) return planar(g);
  const ax = boxAxes(g), up = [...ax].sort((p, q) => Math.abs(q.y) - Math.abs(p.y))[0], hz = ax.filter((a) => a !== up), [cx, cy, cz] = centre(g), o = rand(cx, cy, cz) * 5, U = new Float32Array(72);
  for (let i = 0; i < 36; i++) { const nf = ax[Math.floor(i / 12)], u = nf === up ? hz[0] : hz.find((a) => a !== nf), v = nf === up ? hz[1] : up; U[i * 2] = dot(P, i, u) - u.lo + o; U[i * 2 + 1] = dot(P, i, v) - v.lo + (nf === up ? o : 0); }
  put(g, U);
}
// folhas inteiras: n folhas ao longo do vão e a altura toda da peça (reps: quantas folhas há numa volta da imagem)
const leaves = (leaf, reps, low = 0) => (g) => {
  const P = g.attributes.position; if (P.count !== 36) return planar(g);
  const ax = boxAxes(g), up = [...ax].sort((p, q) => Math.abs(q.y) - Math.abs(p.y))[0], L = ax.filter((a) => a !== up).sort((p, q) => q.len - p.len), n = Math.max(1, Math.round(L[0].len / leaf)), U = new Float32Array(72);
  for (let i = 0; i < 36; i++) { const nf = ax[Math.floor(i / 12)]; let u = 0.004, v = (dot(P, i, up) * Math.sign(up.y || 1) - (up.y < 0 ? -(up.lo + up.len) : up.lo)) / up.len; if (nf !== up && nf !== L[0]) u = ((dot(P, i, L[0]) - L[0].lo) / L[0].len) * n / reps; if (up.len < low) v = 0.3 + v * up.len / 2.4; U[i * 2] = u; U[i * 2 + 1] = v; }
  put(g, U);
};
function mats(g) { // tatames: esteiras inteiras (1,80 × 0,90) na medida da sala
  const P = g.attributes.position; if (P.count !== 36) return planar(g);
  const ax = boxAxes(g), up = [...ax].sort((p, q) => Math.abs(q.y) - Math.abs(p.y))[0], [a, b] = ax.filter((q) => q !== up), ra = Math.max(1, Math.round(a.len / 1.8)), rb = Math.max(1, Math.round(b.len / 1.8)), U = new Float32Array(72);
  for (let i = 0; i < 36; i++) { U[i * 2] = (dot(P, i, a) - a.lo) / a.len * ra; U[i * 2 + 1] = (dot(P, i, b) - b.lo) / b.len * rb; }
  put(g, U);
}
const wallM2 = measureWall(36, () => 2.2); // (a casa japonesa tem soco de pedra: o barro não aparece no pé da parede)

const own = ({ d, n }) => ({ d: d.clone(), n: n.clone() });
const dims = (w, h, d) => [w, h, d].sort((p, q) => q - p);

// o que olha para cima, na sombra, recebe só o azul do céu: sem isto a telha e a laje ficavam azul-piscina
const WARM = `{ float up = smoothstep( 0.25, 0.9, dot( normal, viewMatrix[ 1 ].xyz ) ); reflectedLight.indirectDiffuse *= mix( vec3( 1.0 ), vec3( 1.32, 1.02, 0.72 ), up ); reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), vec3( 0.72, 0.56, 0.40 ), up ); }`;
function warmTop(m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { prev.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', WARM + '\n#include <aomap_fragment>'); };
  m.customProgramCacheKey = () => key + 'topo'; return m;
}

export function dressJapan(M, A) {
  Object.defineProperty(M, 'fine', { value: true }); // (quem constrói sabe que é o gráfico alto)
  const bake = (t, w, h, o = {}) => warmTop(bakedMaterial(own(t), [1 / w, 1 / h], [1, 1], A.grain, { grain: 0.3, rough: 0.9, ...o }));
  const set = (k, m, attrs, tint, name = k) => { m.userData = { attrs }; m.name = name; if (tint) Array.isArray(tint) ? m.color.setRGB(...tint) : m.color.set(tint); M[k] = m; return m; };
  // ---- madeira. pick: peça fina é um pau só (viga); peça larga é feita de tábuas
  const beam = (k, tint, o) => set(k, bake(A.viga, 0.6, 2.4, { relief: 1, ...o }), grain, tint), board = (k, tint, o) => set(k, bake(A.tabuas, 1.92, 2.88, { relief: 1, ...o }), grain, tint);
  const thin = (lim, slim, wide) => (w, h, d) => (dims(w, h, d)[1] < lim ? slim : wide);
  board('wood', [0.92, 0.86, 0.80]); beam('timber', [0.90, 0.84, 0.78]); M.wood.userData.pick = thin(0.24, M.timber, M.wood);
  beam('darkWood', [0.56, 0.48, 0.42]); board('darkBoards', [0.56, 0.48, 0.42]); M.darkWood.userData.pick = thin(0.62, M.darkWood, M.darkBoards);
  set('blackWood', bake(A.yaki, 1.92, 1.92, { relief: 1, rough: 0.8 }), grain, [1.15, 1.08, 1.0]); beam('blackBeam', [0.20, 0.165, 0.145], { rough: 0.55, gloss: 0.15 }); M.blackWood.userData.pick = thin(0.62, M.blackBeam, M.blackWood);
  board('cedar', [1.22, 1.06, 0.86]); beam('cedarBeam', [1.22, 1.06, 0.86]); M.cedar.userData.pick = thin(0.24, M.cedarBeam, M.cedar);
  set('vermilion', bake(A.laca, 1.2, 2.4, { relief: 0.9, rough: 0.6, gloss: 0.2 }), grain, [1.0, 0.94, 0.92]); set('vermilionDark', bake(A.laca, 1.2, 2.4, { relief: 0.9, rough: 0.65, gloss: 0.1 }), grain, [0.55, 0.42, 0.42]);
  set('bamboo', bake(A.bambu, 0.28, 1.12, { relief: 0.8, rough: 0.5 }), lathes(0.28), [1.25, 1.0, 0.62]);
  set('pole', bake(A.viga, 0.6, 2.4, { rough: 0.55 }), null, [0.98, 0.82, 0.56]); // (bambu velho da cumeeira)
  // ---- paredes
  M.plaster = plasterWall(A, { tint: [1.0, 0.965, 0.90], wear: -0.6, clean: true, keep: 0.34, wash: 0.75 }); M.plaster.userData.attrs = wallM2; M.plaster.name = 'plaster';
  set('mud', bake(A.taipa, 2, 2, { relief: 1.1 }), flat, [1.06, 1.0, 0.92]);
  set('namako', bake(A.namako, 1.2, 1.2, { relief: 1, rough: 0.7, gloss: 0.1 }), flat);
  set('koshi', bake(A.koshi, 1, 1, { relief: 1, grain: 0 }), leaves(0.58, 4, 0.8), [0.95, 0.88, 0.80]); M.koshi.map.anisotropy = M.koshi.normalMap.anisotropy = 16;
  set('fusuma', bake(A.fusuma, 1, 1, { relief: 0.8, grain: 0 }), leaves(0.9, 1));
  set('tatami', bake(A.tatame, 1, 1, { relief: 0.9, grain: 0 }), mats, [1.0, 0.98, 0.92]);
  { const m = set('shoji', bake(A.shoji, 1, 1, { relief: 0.9, grain: 0 }), leaves(0.9, 2)); m.emissiveMap = A.luz; m.emissive.set(0xffb060); m.emissiveIntensity = 0; M.window = m; } // (o céu acende os shōji à noite: só o papel, a grade fica escura)
  // ---- pedra e chão
  const hewn = set('hewn', bake(A.granito, 1.6, 1.6, { relief: 1, rough: 0.92 }), flat, [0.80, 0.80, 0.78]);
  set('stone', bake(A.ishigaki, 4, 4, { relief: 1.1 }), flat); M.stone.userData.pick = (w, h, d) => (h < 0.46 || Math.min(w, d) < 0.45 ? hewn : M.stone);
  set('stoneLight', bake(A.granito, 1.6, 1.6, { relief: 1 }), flat, [0.98, 0.97, 0.93]);
  set('boulder', bake(A.granito, 1.6, 1.6, { relief: 1.3 }), planar, [0.62, 0.62, 0.58]);
  set('lava', bake(A.lava, 3, 3, { relief: 1.2 }), planar, [0.98, 1.12, 1.16]);
  set('crag', bake(A.basalto, 3, 3, { relief: 1.3 }), planar, [1.0, 0.98, 0.96]); // (rocha inteira, sem junta: o paredão da cachoeira e as pedras soltas)
  set('earthFloor', bake(A.terra, 6, 6, { relief: 1 }), flat, [0.86, 0.84, 0.82]);
  set('gravel', bake(A.cascalho, 2.4, 2.4, { relief: 1.1 }), flat, [1.05, 1.04, 1.0]);
  set('hedge', bake(A.cerca, 1.2, 1.2, { relief: 1.2, grain: 0.1 }), planar, [0.78, 0.80, 0.78]); set('moss', bake(A.relva, 3, 3, { relief: 1 }), flat, [0.95, 1.0, 0.85]); M.leafCard = A.plants.cardM; M.plants = A.plants; // cerca viva, chá e bolas podadas; capim das taipas
  set('straw', bake(A.palha, 1.5, 1.5, { relief: 0.8 }), flat, [1.5, 1.25, 0.82]);
  // ---- telhados (a uv vem pronta da água do telhado, em metros)
  const roofs = (k, t, w, h, tint, o) => set(k, bake(t, w, h, { relief: 1, ...o }), null, tint);
  roofs('thatch', A.palha, 3, 3, [1.04, 0.98, 0.90]); roofs('thatchCut', A.palhacorte, 3, 1, [1, 0.97, 0.92]); roofs('thatchIn', A.palhadentro, 1.8, 1.8, [0.85, 0.8, 0.75]);
  roofs('kawara', A.kawara, 3.18, 3.29, [0.94, 0.95, 0.97], { rough: 0.66, gloss: 0.15 }); roofs('hongawara', A.hongawara, 2.4, 2.5, [0.90, 0.91, 0.93], { rough: 0.66, gloss: 0.15 });
  roofs('eave', A.beiral, 3.18, 1); roofs('eaveT', A.beiralt, 2.4, 1); roofs('cap', A.cumeeira, 2.4, 1, [0.92, 0.93, 0.95], { rough: 0.7 }); roofs('rafters', A.forro, 1.2, 2.4, [0.95, 0.92, 0.88]);
  roofs('bark', A.hiwada, 2.4, 2.4, [1.02, 0.98, 0.94]); roofs('barkCap', A.hiwada, 2.4, 2.4, [0.78, 0.74, 0.70]);
  roofs('gableBoards', A.tabuas, 1.92, 2.88, [0.60, 0.52, 0.45]); roofs('gableRed', A.laca, 1.2, 2.4, [0.9, 0.86, 0.86], { rough: 0.65 });
  roofs('hafu', A.viga, 0.6, 2.4, [0.50, 0.43, 0.38]); roofs('hafuBlack', A.viga, 0.6, 2.4, [0.18, 0.15, 0.135], { rough: 0.5, gloss: 0.15 }); roofs('tileClay', A.granito, 1.6, 1.6, [0.34, 0.35, 0.37], { rough: 0.62 });
  M.thatch.userData.roof = { under: M.thatchIn, rim: M.thatchCut, rimH: 0.75, round: 0.2, inset: 0.35, cut: 0.70, ridge: 'gushi', cap: M.barkCap, pole: M.pole, cross: M.darkWood, gable: M.gableBoards };
  const tile = { under: M.rafters, ridge: 'telha', cap: M.cap, mark: M.tileClay, hafu: M.hafu, gable: M.plaster };
  M.kawara.userData.roof = { ...tile, rim: M.eave, verge: M.cap, ridgeH: 0.36 };
  M.hongawara.userData.roof = { ...tile, rim: M.eaveT, verge: M.cap, ridgeH: 0.72, bend: true, hafuH: 0.36, gegyo: M.hafu };
  M.bark.userData.roof = { under: M.rafters, rim: M.bark, round: 0.1, inset: 0.45, ridge: 'caixa', cross: M.blackWood, gold: M.gold, hafu: M.hafuBlack, hafuH: 0.34, gegyo: M.hafuBlack, gegyoS: 0.8, gable: M.gableRed };
  // ---- metais e panos
  M.gold.color.set(0xd9a24a); M.gold.roughness = 0.36; M.bronze.color.set(0x5a5038); M.iron.roughness = 0.62;
  M.paper.color.set(0xf0eadc);
  M.basin = new THREE.MeshStandardMaterial({ color: 0x26302c, roughness: 0.06, metalness: 0.1 }); M.basin.name = 'basin'; // (água parada e escura das bacias de pedra)
  dressMarket(M); // (a mercadoria das lojas e as cortinas)
  Object.defineProperty(M, 'lamps', { get: () => [[M.lantern, 0.15, 1.15], [M.toroGlow, 0.1, 1.6], [M.goods.lamp, 0.06, 0.45]].filter((q) => q[0]) }); // (o papel que acende por dentro à noite: material, de dia, de noite)
  M.snowy = [M.thatch, M.kawara, M.hongawara, M.bark, M.barkCap, M.cap, M.tileClay, M.hedge, M.leafCard]; // (onde a neve pousa no inverno)
  return M;
}

// peças finas e largas do mesmo material comum viram materiais diferentes (pau inteiro × tábuas, pedra lavrada × muro)
export function fineBatcher(B) {
  const box = B.box; B.box = function (mat, w, h, d, ...r) { return box.call(this, mat.userData.pick ? mat.userData.pick(w, h, d) : mat, w, h, d, ...r); };
}

// Caminhos e riacho: a distância de cada ponto do chão ao eixo do caminho mais próximo, a meia largura dele e a
// distância ao leito do riacho. O terreno lê isto ponto a ponto: a beira da rua não fica mais em dentes de serra.
const MAP = { x: -720, z: -780, w: 1440, h: 1120, n: 1024 };
function pathMap() {
  const { x: X0, z: Z0, w, h, n } = MAP, D = new Float32Array(n * n * 4); for (let i = 0; i < n * n; i++) { D[i * 4] = 60; D[i * 4 + 1] = 3; D[i * 4 + 2] = 60; D[i * 4 + 3] = 1; }
  const line = (pts, R, f) => { for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - X0) / w * n)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + R - X0) / w * n)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - Z0) / h * n)), j1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + R - Z0) / h * n));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + 0.5) / n * w - ax, z = Z0 + (j + 0.5) / n * h - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / L2)); f((j * n + i) * 4, Math.hypot(x - dx * t, z - dz * t)); } } };
  const road = (pts, hw) => line(pts, hw + 12, (k, d) => { if (d - hw < D[k] - D[k + 1]) { D[k] = d; D[k + 1] = hw; } });
  road([[STREET.x, STREET.z0 + 4], [STREET.x, SHRINE.z - SHRINE.d / 2 + 2]], STREET.hw); road(BAMBOO_PATH, 1.5); road(INARI, 1.5); road(TRAIL.slice(0, 3), 1.9);
  line(STREAM, 30, (k, d) => { if (d < D[k + 2]) D[k + 2] = d; });
  const H = new Uint16Array(n * n * 4); for (let i = 0; i < H.length; i++) H[i] = THREE.DataUtils.toHalfFloat(D[i]);
  const t = new THREE.DataTexture(H, n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; void polyDist; return t;
}

// o que olha para cima, na sombra, recebe só o azul do céu: aquece um pouco (como nas outras cidades)
const TOP = `{ float up = smoothstep( 0.55, 0.95, dot( normal, viewMatrix[ 1 ].xyz ) ); reflectedLight.indirectDiffuse *= mix( vec3( 1.0 ), vec3( 1.10, 1.0, 0.86 ), up ); }`;

// O terreno: terra pisada na rua, relva no vale, folhas secas debaixo das árvores, seixos no riacho e no lago
export function dressGround(mat, A) {
  const prev = mat.onBeforeCompile, U = { tTer: { value: A.terra.d }, tTerN: { value: A.terra.n }, tRel: { value: A.relva.d }, tRelN: { value: A.relva.n }, tMat: { value: A.mata.d }, tMatN: { value: A.mata.n }, tCas: { value: A.cascalho.d }, tCasN: { value: A.cascalho.n }, tLavN: { value: A.basalto.n }, tBas: { value: A.basalto.d }, tVias: { value: pathMap() } };
  mat.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); Object.assign(s.uniforms, U);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('chão do Japão: trecho mudou', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    swap('uniform sampler2D tSand,', `uniform sampler2D tTer, tTerN, tRel, tRelN, tMat, tMatN, tCas, tCasN, tLavN, tBas, tVias;
vec4 pvN = vec4( 0.5, 0.5, 1.0, 1.0 ); float pvK = 1.0, patW = 0.0, musgo = 0.0; vec3 pvR = vec3( 0.0 );
// (cada camada só é lida onde aparece; a derivada vai junto, porque a leitura fica dentro de uma escolha)
vec2 gPx, gPy, gQx, gQy; vec3 gWx, gWy;
vec4 tP( sampler2D t, vec2 p, float s ) { return textureGrad( t, p * s, gPx * s, gPy * s ); }
vec4 tQ( sampler2D t, vec2 p, float s, float o ) { return textureGrad( t, p * s + o, gQx * s, gQy * s ); }
vec4 tri2( sampler2D t, vec2 p, float s ) { return mix( tP( t, p, s ), textureGrad( t, p * s * 0.21 + 0.37, gPx * s * 0.21, gPy * s * 0.21 ), 0.4 ); }
vec4 tX( sampler2D t, vec2 p, vec2 dx, vec2 dy ) { return mix( textureGrad( t, p / 9.0, dx / 9.0, dy / 9.0 ), textureGrad( t, vec2( p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8 ) / 31.0 + 0.4, dx / 31.0, dy / 31.0 ), 0.5 ); } // (duas escalas: a encosta grande não repete)
uniform sampler2D tSand,`);
    swap('vec2 P = vWP.xz;', `vec2 P = vWP.xz; gPx = dFdx( P ); gPy = dFdy( P ); gQx = vec2( gPx.x * 0.36 - gPx.y * 0.24, gPx.x * 0.24 + gPx.y * 0.36 ); gQy = vec2( gPy.x * 0.36 - gPy.y * 0.24, gPy.x * 0.24 + gPy.y * 0.36 ); gWx = dFdx( vWP ); gWy = dFdy( vWP );
float nA1 = vn( P * 0.11 ) * 0.6 + vn( P * 0.43 ) * 0.4, nA2 = vn( P * 0.045 + 9.0 ) * 0.65 + vn( P * 0.19 ) * 0.35, nA3 = vn( P * 1.7 ) * 0.6 + vn( P * 5.3 ) * 0.4;
vec2 mq = ( P - vec2( ${MAP.x}.0, ${MAP.z}.0 ) ) / vec2( ${MAP.w}.0, ${MAP.h}.0 ); vec4 via = vec4( 60.0, 3.0, 60.0, 1.0 ); float ruaW = 0.0, rioW = 0.0;
if ( mq.x > 0.0 && mq.y > 0.0 && mq.x < 1.0 && mq.y < 1.0 ) {
  via = texture2D( tVias, mq ); ruaW = 1.0 - smoothstep( -0.35, 0.75, via.x - via.y + ( nA1 - 0.5 ) * 1.1 + ( nA3 - 0.5 ) * 0.7 );
  float tq = length( ( P - vec2( ${TAMEIKE.x}.0, ${TAMEIKE.z}.0 ) ) / vec2( ${TAMEIKE.a}.0, ${TAMEIKE.b}.0 ) );
  if ( via.z < 16.0 && tq > 1.6 ) { w.z += w.x; rioW = 1.0 - smoothstep( 4.2, 5.8, via.z + ( nA1 - 0.5 ) * 2.4 + ( nA3 - 0.5 ) * 1.4 ); w.x = 0.0; }
  if ( abs( P.x - ${STREET.x}.0 ) < 12.0 && P.y < ${STREET.z1 + 62}.0 ) { w.z += w.y * 0.9; w.y *= 0.1; } // (a rua vem do mapa, não da malha)
  w = mix( w, vec4( 1.0, 0.0, 0.0, 0.0 ), rioW ); w = mix( w, vec4( 0.0, 1.0, 0.0, 0.0 ), ruaW );
}
if ( abs( P.x - ${(STREET.x + STREET.hw + 0.9).toFixed(2)} ) < 0.47 && P.y > ${STREET.z0}.0 && P.y < ${STREET.z1 + 50}.0 ) discard; // (o canal de pedra: a água corre 40 cm abaixo do chão)
{ float pat = max( 1.0 - smoothstep( 25.0, 27.0, length( P - vec2( ${TEMPLE.x}.0, ${TEMPLE.z}.0 ) ) + ( nA1 - 0.5 ) * 3.0 + ( nA3 - 0.5 ) ), ( 1.0 - smoothstep( 3.2, 4.0, abs( P.x - ${SHRINE.x}.0 ) + ( nA3 - 0.5 ) * 0.8 ) ) * smoothstep( -0.6, 1.2, P.y - ${SHRINE.z - SHRINE.d / 2 + 1}.0 + ( nA1 - 0.5 ) * 3.0 + ( nA3 - 0.5 ) * 2.6 ) * step( P.y, ${SHRINE.z + SHRINE.d / 2 - 2}.0 ) ); patW = pat; w = mix( w, vec4( 1.0, 0.0, 0.0, 0.0 ), pat ); } // pátios de cascalho
{ float rec = smoothstep( 6.0, -2.0, max( abs( P.x - ${SHRINE.x}.0 ) - ${SHRINE.w / 2 - 6}.0, abs( P.y - ${SHRINE.z}.0 ) - ${SHRINE.d / 2 - 4}.0 ) + ( nA1 - 0.5 ) * 10.0 ), t3 = w.z * rec * smoothstep( 0.30, 0.62, nA2 * 0.6 + nA3 * 0.4 ); w.z -= t3; w.y += t3; musgo = rec; } // o recinto do santuário: terra batida e musgo, não gramado
{ float t2 = w.z * smoothstep( 0.62, 0.86, nA1 * 0.55 + nA3 * 0.5 ) * 0.45; w.z -= t2; w.y += t2; } // falhas no capim, com a terra à mostra
float bamb = 1.0 - smoothstep( ${BAMBOO.r - 8}.0, ${BAMBOO.r + 3}.0, length( P - vec2( ${BAMBOO.x}.0, ${BAMBOO.z}.0 ) ) + ( nA1 - 0.5 ) * 12.0 );
vec2 P2 = vec2( P.x * 0.36 - P.y * 0.24, P.x * 0.24 + P.y * 0.36 ); float k2t = 0.30 + 0.4 * smoothstep( 0.35, 0.65, nA1 );
float mataW = smoothstep( 0.22, 0.60, max( vForest, bamb ) + ( nA1 - 0.5 ) * 0.35 + ( nA3 - 0.5 ) * 0.3 );
vec3 ter = vec3( 0.0 ), cas = vec3( 0.0 ); vec4 terN = vec4( 0.0 ), relN = terN, matN = terN, casN = terN;
if ( w.y + w.w + w.z * musgo > 0.002 ) { ter = mix( tP( tTer, P, 1.0 / 6.0 ).rgb, tQ( tTer, P2, 1.0 / 6.0, 0.0 ).rgb, k2t ); terN = mix( tP( tTerN, P, 1.0 / 6.0 ), tQ( tTerN, P2, 1.0 / 6.0, 0.0 ), k2t * 0.6 ); }
if ( w.x + w.w > 0.002 ) { cas = tP( tCas, P, 1.0 / 2.4 ).rgb; casN = tP( tCasN, P, 1.0 / 2.4 ); }
if ( w.z > 0.002 ) { if ( mataW < 0.998 ) relN = tP( tRelN, P, 1.0 / 3.0 ); if ( mataW > 0.002 ) matN = tP( tMatN, P, 1.0 / 3.0 ); }`);
    swap('vec3 cGr0 = tri(tGrass, P / 5.0).rgb; float gL = dot(cGr0, vec3(0.3, 0.59, 0.11));', 'vec3 cGr0 = vec3( 0.0 ); if ( length( P - uOasis.xy ) < uOasis.z ) cGr0 = tri2( tGrass, P, 0.2 ).rgb;');
    swap('vec3 cSc = tri(tScoria, P / 7.0).rgb *', 'vec3 cSc = ( hi > 0.002 ? tri2( tScoria, P, 1.0 / 7.0 ).rgb : vec3( 0.0 ) ) *');
    swap('vec3 cR = (texture2D(tRock, vWP.zy / 16.0).rgb * bw.x + texture2D(tRock, vWP.xz / 16.0).rgb * bw.y + texture2D(tRock, vWP.xy / 16.0).rgb * bw.z)', 'vec3 cR = ( vWN.y < 0.585 ? ( tX( tBas, vWP.zy, gWx.zy, gWy.zy ).rgb * bw.x + tX( tBas, vWP.xz, gWx.xz, gWy.xz ).rgb * bw.y + tX( tBas, vWP.xy, gWx.xy, gWy.xy ).rgb * bw.z ) * vec3( 1.35, 1.30, 1.22 ) * ( 0.72 + 0.56 * nA2 ) : vec3( 0.0 ) )');
    swap('vec3 cS = tri(tSand, P / 5.0).rgb * vec3(0.86, 0.86, 0.84);', 'vec3 cS = ( w.x > 0.002 ? mix( cas, tQ( tCas, P2, 1.0 / 2.4, 0.3 ).rgb, 0.25 ) : vec3( 0.0 ) ) * mix( vec3( 0.80, 0.80, 0.78 ), vec3( 1.06, 1.03, 0.98 ), patW ) * ( 0.80 + 0.4 * nA1 );');
    swap('vec3 cG = tri(tGround, P / 4.5).rgb * vec3(0.8, 0.74, 0.64);', 'vec3 cG = ter * vec3( 0.80, 0.78, 0.76 ) * ( 0.82 + 0.36 * nA1 ) * ( 0.94 + 0.12 * nA3 );');
    swap('vec3 cGr = mix(cGr0 * vec3(0.7, 1.05, 0.55), gL * vec3(1.05, 1.75, 0.68), 0.75);', `vec3 rel = w.z > 0.002 && mataW < 0.998 ? mix( tP( tRel, P, 1.0 / 3.0 ).rgb, tQ( tRel, P2, 1.0 / 3.0, 0.0 ).rgb, k2t ) : vec3( 0.0 );
vec3 cGr = rel * ( 0.78 + 0.46 * nA3 ) * mix( vec3( 1.0 ), vec3( 1.22, 1.06, 0.80 ), smoothstep( 0.40, 0.72, nA2 ) ); // (manchas mais secas)
cGr = mix( cGr, mix( ter, vec3( dot( rel, vec3( 0.4 ) ) ) * vec3( 0.72, 0.86, 0.36 ), 0.72 ), musgo * 0.8 );`);
    swap('cGr = mix(cGr, cGr * vec3(0.62, 0.68, 0.5), vForest * 0.6);', 'cGr = mix( cGr, ( w.z > 0.002 && mataW > 0.002 ? mix( tP( tMat, P, 1.0 / 3.0 ).rgb, tQ( tMat, P2, 1.0 / 3.0, 0.0 ).rgb, k2t ) : vec3( 0.0 ) ) * mix( vec3( 1.0 ), vec3( 1.25, 1.12, 0.82 ), bamb ) * ( 0.82 + 0.36 * nA1 ), mataW );\n{ float lg = smoothstep( 70.0, 240.0, length( vViewPosition ) ) * mataW * ( 1.0 - bamb ); cGr = mix( cGr, vec3( 0.072, 0.098, 0.036 ) * ( 0.55 + 0.9 * vn( P * 0.16 ) ) * ( 0.8 + 0.4 * nA2 ) * uGrass / vec3( 0.86, 1.06, 0.72 ), lg * 0.88 ); } // (de longe, a mata é a copa das árvores, não a folha seca do chão)');
    swap('vec3 cT = tri(tTrail, P / 3.0).rgb * vec3(0.62, 0.52, 0.48);', `vec3 cT = mix( cas, ter, 0.4 ) * vec3( 0.66, 0.56, 0.52 );
pvN = casN * w.x + terN * w.y + mix( relN, matN, mataW ) * w.z + mix( casN, terN, 0.4 ) * w.w;`);
    swap('* 1.1;', '* 1.1 * mix( 0.62, 1.0, pvN.b );');
    swap('vec3 col = mix(baseC, cR, rockW);', 'vec3 col = mix( baseC, cR, rockW ); pvK = ( 1.0 - hi * 0.7 ) * ( 1.0 - rockW );\npvR = rockW * vec3( 1.0 );');
    swap('diffuseColor.rgb *= col;', 'pvK *= 1.0 - 0.75 * sn; diffuseColor.rgb *= col;');
    swap('#include <normal_fragment_maps>', `{ vec2 q = ( pvN.xy * 2.0 - 1.0 ) * pvK * 1.1 * smoothstep( 160.0, 30.0, length( vViewPosition ) ); vec3 wn = normalize( vWN + vec3( q.x, 0.0, q.y ) );
if ( pvR.x > 0.01 ) { vec2 ta = textureGrad( tLavN, vWP.zy / 6.0, gWx.zy / 6.0, gWy.zy / 6.0 ).xy * 2.0 - 1.0, tb = textureGrad( tLavN, vWP.xz / 6.0, gWx.xz / 6.0, gWy.xz / 6.0 ).xy * 2.0 - 1.0, tc = textureGrad( tLavN, vWP.xy / 6.0, gWx.xy / 6.0, gWy.xy / 6.0 ).xy * 2.0 - 1.0;
wn = normalize( wn + ( vec3( 0.0, ta.y, ta.x ) * bw.x + vec3( tb.x, 0.0, tb.y ) * bw.y + vec3( tc.x, tc.y, 0.0 ) * bw.z ) * pvR.x ); }
normal = normalize( ( viewMatrix * vec4( wn, 0.0 ) ).xyz ); }`);
    swap('#include <aomap_fragment>', TOP + '\n#include <aomap_fragment>');
  };
  mat.customProgramCacheKey = () => 'chao-japao-alto'; mat.needsUpdate = true;
}
