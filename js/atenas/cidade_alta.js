// Atenas no gráfico alto: o padrão de Mênfis e de Roma, com a pedra e o chão da Ática.
//  - mármore do Pentélico em fiadas iguais (as paredes dos templos), colunas de tambores, degraus e arquitraves em blocos
//    inteiros: cada peça mede a si mesma, para a junta nunca cair no meio de um degrau;
//  - poros (o calcário amarelado do Pireu) nos alicerces, pedra poligonal no pé das casas e das muralhas, adobe por cima;
//  - telhas de mármore nos templos e de barro nas casas, forro de caixotões, tríglifos e cornijas pintados, com relevo;
//  - o chão: terra batida clara com cascalho na cidade, a rocha aflorando na Acrópole, capim seco só fora dos muros.
// Tudo entra trocando os materiais da cidade (buildings.js) e o desenho do terreno; nos outros níveis nada disto é
// baixado. As superfícies saem de um gerador em Python (_arquivos/atenas/geradores).
import * as THREE from 'three';
import { ver } from '../comum/util.js';
import { bakedMaterial } from '../comum/camadas.js';
import { plasterWall, measureWall, roofAttrs } from '../comum/paredes.js';
import { openingMaterial } from '../roma/aberturas.js';
import { loadGreekPlants } from './plantas_alto.js';
import { dressMarket } from './mercado_alto.js';
import { STREETS } from './ruas.js';

const loader = new THREE.TextureLoader();
const load = (f, srgb = false) => loader.loadAsync(ver('assets/' + f)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
const pair = (d, c = 'cor') => Promise.all([load(d + '/' + c + '.jpg', true), load(d + '/nor.jpg')]).then(([a, n]) => ({ d: a, n }));

export async function loadAthens() {
  const names = ['pentelico', 'fuste', 'poros', 'poligonal', 'lajes', 'terra', 'telha', 'telham', 'rocha', 'triglifo', 'caixotao', 'moldura'], A = {};
  const plants = loadGreekPlants(), own = Promise.all(names.map(async (n) => { A[n] = await pair('atenas_alto/' + n); }));
  [A.grain, A.paint, A.plaster, A.brick, A.wallN, A.wallM] = await Promise.all([pair('roma_alto/grao'), pair('roma_alto/tinta', 'diff'), pair('roma_alto/reboco', 'diff'), pair('piloto/tijolo', 'diff'), load('roma_alto/parede/normal.jpg'), load('roma_alto/parede/mascara.jpg')]);
  const art = Promise.all([['friso', true], ['friso_n'], ['metopas', true], ['metopas_n'], ['quadros', true], ['vasos', true]].map(async ([n, srgb]) => { A[n] = await load(`atenas_alto/${n}.jpg`, srgb); }));
  A.plants = await plants; await own; await art; return A;
}

// ---- cada peça de pedra mede a si mesma, em metros
const put = (g, U) => g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
// caixa: fiadas inteiras na altura da peça (course = altura da fiada); degraus e arquitraves compridos: um bloco só de altura
function blockAttrs(course, floor = 2) {
  return (g) => {
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2);
    if (n !== 36) { planar(g); return; } // (o que não é caixa: pelo eixo de cada face)
    g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y, long = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z);
    const k = long > 8 && h < 1.7 ? 1 : Math.max(1, Math.round(h / course)), s = h < course * 0.62 ? 1 : h / (k * course);
    const ax = N.getX(0), az = N.getZ(0); // a direção do comprimento da caixa
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), nz = N.getZ(i), l = Math.hypot(nx, nz);
      if (Math.abs(N.getY(i)) > 0.7) { const u = x * ax + z * az, v = z * ax - x * az; U[i * 2] = u / floor * 1.6; U[i * 2 + 1] = v / floor; continue; }
      const tx = nz / l, tz = -nx / l; U[i * 2] = (x * tx + z * tz) / s; U[i * 2 + 1] = (y - b.min.y) / s + (h < course * 0.62 ? 0.12 : 0);
    }
    put(g, U);
  };
}
function planar(g) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2);
  for (let i = 0; i < n; i += 3) { // (por triângulo, para a face não rasgar)
    const a = Math.abs(N.getX(i) + N.getX(i + 1) + N.getX(i + 2)), b = Math.abs(N.getY(i) + N.getY(i + 1) + N.getY(i + 2)), c = Math.abs(N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2));
    for (let j = i; j < i + 3; j++) { const x = P.getX(j), y = P.getY(j), z = P.getZ(j); if (b >= a && b >= c) { U[j * 2] = x; U[j * 2 + 1] = z; } else if (a >= c) { U[j * 2] = z; U[j * 2 + 1] = y; } else { U[j * 2] = x; U[j * 2 + 1] = y; } }
  }
  put(g, U);
}
// fuste e capitel: a volta da coluna vira um número inteiro de voltas da imagem (around metros), para não haver emenda
// (o fuste dórico traz ainda em que ponto da canelura está cada canto: o sulco e a aresta viva saem no desenho, ponto a
// ponto, em vez dos quatro cantos por sulco da malha)
const box52 = blockAttrs(0.522), DORIC = 4800;
function drumAttrs(around) {
  return (g) => {
    const P = g.attributes.position, N = g.attributes.normal, n = P.count, F = new Float32Array(n).fill(-1);
    g.setAttribute('sulco', new THREE.BufferAttribute(F, 1)); if (n === 36) return box52(g);
    g.computeBoundingBox(); const b = g.boundingBox, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, R = (b.max.x - b.min.x) / 2, U = new Float32Array(n * 2);
    const rep = Math.max(1, Math.round((2 * Math.PI * R) / around)), off = Math.abs(Math.sin(cx * 12.99 + cz * 78.2)) * around;
    for (let i = 0; i < n; i += 3) {
      const A = [0, 1, 2].map((j) => Math.atan2(P.getZ(i + j) - cz, P.getX(i + j) - cx) / (2 * Math.PI)), m = Math.max(...A);
      for (let j = 0; j < 3; j++) { const k = i + j; let a = A[j]; if (m - a > 0.5) a += 1;
        if (Math.abs(N.getY(k)) > 0.9) { U[k * 2] = P.getX(k); U[k * 2 + 1] = P.getZ(k); } else { U[k * 2] = a * rep * around + off; U[k * 2 + 1] = P.getY(k) - b.min.y; }
        if (n === DORIC) { F[k] = 40 + a * 20; const x = P.getX(k) - cx, z = P.getZ(k) - cz, l = Math.hypot(x, z) * 1.0007; N.setXYZ(k, x / l, 0.035, z / l); } }
    }
    put(g, U);
  };
}
// parede rebocada: os pedaços baixos (em cima das portas) não têm o adobe à mostra embaixo
const wallM2 = measureWall(36, (h) => (h < 1.9 ? 2.2 : 0));
// o que olha para cima, na sombra, recebe só o azul do céu: sem isto o degrau de mármore ficava azul-piscina
const TOP = `{ float up = smoothstep( 0.55, 0.95, dot( normal, viewMatrix[ 1 ].xyz ) ); vec3 q = mix( vec3( 1.0 ), vec3( 1.30, 1.00, 0.70 ), up ); reflectedLight.indirectDiffuse *= q; reflectedLight.indirectSpecular *= mix( vec3( 1.0 ), vec3( 0.8, 0.62, 0.44 ), up ); }`;
function warmTop(m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { prev.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', TOP + '\n#include <aomap_fragment>'); };
  m.customProgramCacheKey = () => key + 'topo'; return m;
}
const FLUTE = `if ( vSulco > 0.0 ) { float fx = fract( vSulco + 0.5 ) - 0.5, fw = fwidth( vSulco ); if ( fw > 0.5 ) fw = 0.0; float fk = 1.0 - smoothstep( 0.16, 0.42, fw );
vec3 fT = normalize( cross( normal, viewMatrix[ 1 ].xyz ) ); normal = normalize( normal - fT * fx * 1.9 * fk ); fluteAO = 1.0 - fk * 0.42 * ( 1.0 - 4.0 * fx * fx ) - ( 1.0 - fk ) * 0.26; }
#include <lights_physical_fragment>`;
function fluted(m) { // caneluras: cada sulco é um arco de círculo entre duas arestas vivas
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { prev.call(this, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sulco;\nvarying float vSulco;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSulco = sulco;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSulco;\nfloat fluteAO = 1.0;').replace('#include <lights_physical_fragment>', FLUTE)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fluteAO; reflectedLight.indirectSpecular *= fluteAO;\n#include <aomap_fragment>'); };
  m.customProgramCacheKey = () => key + 'sulcos'; return m;
}
const own = ({ d, n }) => ({ d: d.clone(), n: n.clone() });
const srgb = (c) => new THREE.Color(c);

export function dressAthens(M, A) {
  Object.defineProperty(M, 'fine', { value: true }); // (quem constrói sabe que é o gráfico alto)
  const set = (k, m, attrs, tint) => { if (m.customProgramCacheKey().startsWith('pronta')) warmTop(m); m.userData = { attrs }; if (tint) Array.isArray(tint) ? m.color.setRGB(...tint) : m.color.set(tint); M[k] = m; return m; };
  const pent = (o = {}) => bakedMaterial(own(A.pentelico), [1 / 7.32, 1 / 3.132], [1, 1], A.grain, { relief: 0.9, grain: 0.3, rough: 0.62, gloss: 0.12, ...o });
  const poros = (o = {}) => bakedMaterial(own(A.poros), [1 / 7.8, 1 / 2.94], [1, 1], A.grain, { relief: 1.0, grain: 0.5, ...o });
  const poly = (m) => bakedMaterial(own(A.poligonal), [1 / m, 1 / m], [1, 1], A.grain, { relief: 1.1, grain: 0.5 });
  const wall = (o) => { const m = plasterWall(A, o); m.userData.attrs = wallM2; return m; };
  set('marble', pent(), box52); set('marbleWall', pent(), box52, 0xf8f2e8); set('metope', pent(), planar, 0xf4ecdf);
  set('colMarble', bakedMaterial(own(A.fuste), [1 / 4.0, 1 / 3.48], [1, 1], A.grain, { relief: 0.7, grain: 0.3, rough: 0.62, gloss: 0.12 }), drumAttrs(4.0)); fluted(M.colMarble);
  set('poros', poros(), blockAttrs(0.49));
  set('socle', poly(4), planar); set('wallStone', poly(6), planar, 0xf6f0e4); // (o pé das casas e o das muralhas)
  set('slabs', bakedMaterial(own(A.lajes), [1 / 9, 1 / 9], [1, 1], A.grain, { relief: 0.8, grain: 0.3, rough: 0.5, gloss: 0.15 }), planar);
  set('quay', bakedMaterial(own(A.lajes), [1 / 9, 1 / 9], [1, 1], A.grain, { relief: 1.4, grain: 0.9, rough: 0.95 }), planar, [0.72, 0.68, 0.6]);
  set('rock', bakedMaterial(own(A.rocha), [1 / 8, 1 / 8], [1, 1], A.grain, { relief: 1.1, grain: 0.8 }), planar);
  set('roofTiles', bakedMaterial(own(A.telham), [1 / 4.14, 1 / 3.7], [1, 1], A.grain, { relief: 1.1, grain: 0.3, rough: 0.6 }), roofAttrs);
  set('tiles', bakedMaterial(own(A.telha), [1 / 3.68, 1 / 3.72], [1, 1], A.grain, { relief: 1.1, grain: 0.5 }), roofAttrs, 0xf6e6d8);
  set('ceiling', bakedMaterial(own(A.caixotao), [1 / 2.4, 1 / 2.4], [1, 1], A.grain, { relief: 1, grain: 0.2, rough: 0.85 }), planar);
  // o que é pintado: uma peça por volta da imagem (o desenho do tríglifo, a cornija) ou a cor por cima do mármore
  const piece = (t) => bakedMaterial(own(t), [1, 1], [1, 1], A.grain, { relief: 1, grain: 0.2, rough: 0.75 });
  M.triglyph = piece(A.triglifo); M.molding = piece(A.moldura);
  for (const [k, c] of [['paintRed', 0xb4412c], ['paintBlue', 0x31529c], ['pediment', 0x42659f]]) { const m = set(k, pent({ rough: 0.8, gloss: 0 }), planar); m.color.copy(srgb(c)).multiplyScalar(1.25); }
  M.wood.color.setRGB(0.80, 0.74, 0.66); M.darkWood.color.setRGB(0.50, 0.45, 0.39);
  M.gold.color.set(0xd9a24a); M.gold.roughness = 0.38;
  // friso das Panateneias, métopas e quadros: feitos com os perfis das próprias pessoas do jogo (gerador atenas_relevos.py)
  const crop = (t, n, i, m = 1, j = 0) => { const c = t.clone(); c.repeat.set(1 / n, 1 / m); c.offset.set(i / n, j / m); c.needsUpdate = true; return c; }; // um pedaço da imagem
  const carved = (map, normalMap) => new THREE.MeshStandardMaterial({ map, normalMap, normalScale: new THREE.Vector2(1.25, 1.25), roughness: 0.66 });
  M.metopeR = [0, 1, 2, 3].map((i) => carved(crop(A.metopas, 4, i), crop(A.metopas_n, 4, i))); M.frieze = [1, 0].map((j) => carved(crop(A.friso, 1, 0, 2, j), crop(A.friso_n, 1, 0, 2, j)));
  const boards = [[0, 1], [1, 1], [0, 0], [1, 0]].map(([i, j]) => new THREE.MeshStandardMaterial({ map: crop(A.quadros, 2, i, 2, j), roughness: 0.8 }));
  M.painting = (B, i, w, h, x, y, z) => B.box(boards[i % 4], w, h, 0.07, x, y, z, { uv: false });
  dressMarket(M, { pots: A.vasos });
  // reboco das casas: cal, creme, ocre e um rosado de barro, sobre adobe; as stoas, com a barra vermelha embaixo
  M.plaster = wall({ tint: [1.04, 1.0, 0.93], wear: -0.30, keep: 0.25, wash: 0.5 });
  M.plasterCream = wall({ tint: [0.98, 0.88, 0.70], wear: -0.26, keep: 0.22, wash: 0.5 });
  M.plasterOchre = wall({ tint: [0.92, 0.70, 0.44], wear: -0.22, keep: 0.2, wash: 0.45 });
  M.plasterRose = wall({ tint: [0.92, 0.68, 0.54], wear: -0.22, keep: 0.2, wash: 0.45 });
  M.stoaWall = wall({ tint: [1.0, 0.95, 0.86], wear: -0.5, clean: true, keep: 0.36, dado: [0.52, 0.17, 0.13] });
  // muralhas: adobe com a capa de barro gasta
  M.mudbrick = wall({ tint: [0.80, 0.62, 0.42], wear: 0.12, fall: 0.16 });
  // chão de terra dos túmulos e da orquestra
  set('earth', bakedMaterial(own(A.terra), [1 / 6, 1 / 6], [1, 1], A.grain, { relief: 1.1, grain: 0.3 }), planar, [0.82, 0.8, 0.76]);
  M.road.visible = false; // (as ruas são desenhadas no próprio terreno: dressGround)
  // janelinhas: vão de verdade, com grade, cortina ou o quarto escuro; à noite, a luz da lamparina lá dentro
  { const m = M.window = openingMaterial(), prev = m.onBeforeCompile; m.emissive.set(0xff9a3c); m.emissiveIntensity = 0;
    m.onBeforeCompile = function (s, r) { prev.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= ( 0.10 + 5.0 * dot( diffuseColor.rgb, vec3( 0.333 ) ) ) * ( 1.0 - 0.75 * vaoIn );'); };
    m.customProgramCacheKey = () => 'vao-atenas'; }
  // bronze com a pátina do uso: castanho-dourado, mais escuro nas baixas
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#6e573b'; x.fillRect(0, 0, 256, 256); x.filter = 'blur(5px)';
    for (let i = 0; i < 160; i++) { x.globalAlpha = 0.25; x.fillStyle = ['#4a3a28', '#8f7248', '#3c3226', '#55604c'][i % 4]; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 26, 5 + Math.random() * 18, Math.random() * 3, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; M.bronze = new THREE.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.5 }); }
  return M;
}

// As ruas: distância de cada ponto do chão ao eixo da rua mais próxima (metros) e meia largura dela.
// O terreno lê isto e pisa a terra ali: sem fita por cima do chão, a beira se desfaz e não há degrau nem tremido.
const ROADS = { x: -620, z: -440, w: 980, h: 760, n: 1024 };
function roadMap() {
  const { x: X0, z: Z0, w, h, n } = ROADS, D = new Float32Array(n * n * 2), far = 30; for (let i = 0; i < n * n; i++) { D[i * 2] = far; D[i * 2 + 1] = 3; }
  const line = (pts, hw) => { for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), R = hw * 2 + 4;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - X0) / w * n)), i1 = Math.min(n - 1, Math.ceil((Math.max(ax, bx) + R - X0) / w * n)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - Z0) / h * n)), j1 = Math.min(n - 1, Math.ceil((Math.max(az, bz) + R - Z0) / h * n));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = X0 + (i + 0.5) / n * w - ax, z = Z0 + (j + 0.5) / n * h - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / (L * L)));
      const d = Math.hypot(x - dx * t, z - dz * t), k = (j * n + i) * 2; if (d < R && d / hw < D[k] / D[k + 1]) { D[k] = d; D[k + 1] = hw; }
    } } };
  STREETS.forEach((s, i) => line(s, i ? 2.6 : 5)); line([[-250, 4], [-205, 2], [-170, -1], [-140, 0], [-124, 0]], 4.5);
  const H = new Uint16Array(n * n * 2); for (let i = 0; i < H.length; i++) H[i] = THREE.DataUtils.toHalfFloat(D[i]);
  const t = new THREE.DataTexture(H, n, n, THREE.RGFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// O terreno: terra batida na cidade, capim seco fora, rocha na Acrópole e nos penhascos (com relevo nos três eixos)
export function dressGround(mat, A) {
  const prev = mat.onBeforeCompile;
  const U = { tTer: { value: A.terra.d }, tTerN: { value: A.terra.n }, tRoc: { value: A.rocha.d }, tRocN: { value: A.rocha.n }, tRuas: { value: roadMap() } };
  mat.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); Object.assign(s.uniforms, U);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('chão de Atenas: trecho mudou', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    swap('uniform sampler2D tSand,', `uniform sampler2D tTer, tTerN, tRoc, tRocN, tRuas;
vec4 pvN; float rocW = 0.0, ruaW = 0.0;
float chH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float chN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( chH( i ), chH( i + vec2( 1, 0 ) ), f.x ), mix( chH( i + vec2( 0, 1 ) ), chH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
uniform sampler2D tSand,`);
    swap('vec2 P = vWP.xz;', `vec2 P = vWP.xz;
float nA1 = chN( P * 0.11 ) * 0.6 + chN( P * 0.43 ) * 0.4, nA2 = chN( P * 0.045 + 9.0 ) * 0.65 + chN( P * 0.19 ) * 0.35, nA3 = chN( P * 1.7 ) * 0.6 + chN( P * 5.3 ) * 0.4;
float cid = 1.0 - smoothstep( 0.94, 1.08, length( ( P - vec2( -115.0, -77.0 ) ) / vec2( 500.0, 400.0 ) ) ), acro = ( 1.0 - smoothstep( 0.98, 1.08, length( P / vec2( 124.0, 57.0 ) ) ) ) * smoothstep( 44.0, 50.0, vWP.y );
{ float capim = smoothstep( 0.56, 0.74, nA2 + ( nA3 - 0.5 ) * 0.3 ) * 0.85; float t1 = w.z * cid * ( 1.0 - capim ); w.z -= t1; w.y += t1; // dentro dos muros o chão é terra pisada
  float t2 = w.z * smoothstep( 0.58, 0.80, nA1 * 0.6 + nA3 * 0.5 ) * 0.65; w.z -= t2; w.y += t2; }
vec2 rq = texture2D( tRuas, ( P - vec2( ${ROADS.x}.0, ${ROADS.z}.0 ) ) / vec2( ${ROADS.w}.0, ${ROADS.h}.0 ) ).rg; float sulco = 0.0;
{ float e = rq.x / rq.y; ruaW = 1.0 - smoothstep( 0.72, 1.12, e + ( nA1 - 0.5 ) * 0.7 + ( nA3 - 0.5 ) * 0.25 ); float o = w.x; w = mix( w, vec4( o, 1.0 - o, 0.0, 0.0 ), ruaW );
  if ( rq.y > 4.0 ) { float px = rq.x + ( nA1 - 0.5 ) * 0.9; sulco = max( exp( - pow( ( px - 0.85 ) / 0.13, 2.0 ) ), 0.7 * exp( - pow( ( px - 2.35 ) / 0.15, 2.0 ) ) ) * smoothstep( 0.25, 0.6, nA2 ) * ruaW; } } // marcas das rodas
vec2 P2 = vec2( P.x * 0.36 - P.y * 0.24, P.x * 0.24 + P.y * 0.36 ) / 6.0; float k2t = 0.30 + 0.4 * smoothstep( 0.35, 0.65, nA1 );
vec3 ter = mix( texture2D( tTer, P / 6.0 ).rgb, texture2D( tTer, P2 ).rgb, k2t ); vec4 terN = mix( texture2D( tTerN, P / 6.0 ), texture2D( tTerN, P2 ), k2t * 0.6 );`);
    swap('vec3 cG = tri(tGround, P / 4.5).rgb; cG = mix(cG, vec3(dot(cG, vec3(0.333))), 0.35) * vec3(1.12, 1.09, 1.02);', 'vec3 cG = ter * vec3( 0.80, 0.80, 0.79 ) * ( 0.84 + 0.34 * nA1 ) * mix( vec3( 1.0 ), vec3( 0.90, 0.82, 0.72 ), smoothstep( 0.45, 0.75, nA2 ) * 0.6 ); cG = mix( cG, mix( ter, vec3( 0.60, 0.50, 0.36 ), 0.45 ) * ( 0.96 + 0.16 * nA3 ), ruaW * 0.75 ) * ( 1.0 - 0.30 * sulco );');
    swap('vec3 cGr = tri(tGrass, P / 5.0).rgb * vec3(0.84, 1.04, 0.62);', `vec3 gr0 = tri( tGrass, P / 5.0 ).rgb; float gL2 = dot( gr0, vec3( 0.3, 0.59, 0.11 ) ), seco = smoothstep( 0.30, 0.66, nA2 * 0.7 + nA3 * 0.3 );
vec3 cGr = mix( gr0, vec3( gL2 ), 0.8 ) * mix( vec3( 2.06, 1.67, 1.22 ), vec3( 2.36, 1.94, 1.40 ), seco ) * ( 0.80 + 0.42 * nA3 );`);
    swap('vec3 cT = tri(tTrail, P / 5.0).rgb;', `vec4 rocN = texture2D( tRocN, P / 8.0 ); rocW = smoothstep( 0.42, 0.58, nA1 * 0.65 + nA3 * 0.2 + ( rocN.b - 0.5 ) * 0.25 + 0.14 * acro );
vec3 cT = mix( ter * vec3( 0.86, 0.87, 0.88 ) * ( 0.85 + 0.3 * nA3 ), mix( texture2D( tRoc, P / 8.0 ).rgb, texture2D( tRoc, P.yx / 19.0 ).rgb, 0.3 ) * vec3( 1.12, 1.10, 1.06 ), rocW ); // rocha aflorando no cascalho
pvN = mix( terN, rocN, w.w * rocW ); pvN.b = mix( pvN.b, 1.0, w.x );`);
    swap('* 1.12;\nvec3 bw', '* 1.12 * mix( 0.60, 1.0, pvN.b );\nbaseC *= mix( vec3( 1.0 ), vec3( 1.36, 0.95, 1.24 ), smoothstep( 0.02, 0.15, vColor.g - vColor.r ) ); // o pasto do terreno comum é verde; no verão da Ática, é palha\nvec3 bw');
    for (const c of ['zy', 'xz', 'xy']) swap(`texture2D(tRock, vWP.${c} / 16.0).rgb`, `mix( texture2D( tRoc, vWP.${c} / 8.0 ).rgb, texture2D( tRoc, vWP.${c}.yx / 27.0 ).rgb, 0.45 )`);
    swap('cR = mix(cR, vec3(dot(cR, vec3(0.333))), 0.7) * vec3(1.16, 1.15, 1.13);', 'cR = mix( cR, vec3( dot( cR, vec3( 0.333 ) ) ), 0.25 ) * vec3( 1.02, 1.01, 1.0 );');
    swap('vec3 mapN = normalize(mix(nG, nS, w.x));', 'vec3 mapN = normalize( mix( vec3( ( pvN.xy * 2.0 - 1.0 ) * 1.15, 1.0 ), nS, w.x ) );');
    swap('normal = normalize(tbn * mapN);', `normal = normalize(tbn * mapN);
if ( rockW > 0.01 ) { vec3 wn = normalize( vWN ); vec2 ta = texture2D( tRocN, vWP.zy / 8.0 ).xy * 2.0 - 1.0, tb = texture2D( tRocN, vWP.xz / 8.0 ).xy * 2.0 - 1.0, tc = texture2D( tRocN, vWP.xy / 8.0 ).xy * 2.0 - 1.0;
vec3 bn = vec3( 0.0, ta.y, ta.x ) * bw.x + vec3( tb.x, 0.0, tb.y ) * bw.y + vec3( tc.x, tc.y, 0.0 ) * bw.z; normal = normalize( mix( normal, ( viewMatrix * vec4( normalize( wn + bn * 1.1 ), 0.0 ) ).xyz, rockW ) ); }`);
    swap('#include <aomap_fragment>', TOP + '\n#include <aomap_fragment>');
  };
  mat.customProgramCacheKey = () => 'chao-atenas-alto'; mat.needsUpdate = true;
}
