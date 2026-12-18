// Roma no gráfico alto: o padrão de Mênfis (cor e relevo calculados fora do jogo, foto só no grão de perto).
//  - travertino do Coliseu e dos arcos: silhares de 60 cm de altura, juntas finas, furinhos deitados, escorridos de chuva;
//  - mármore dos templos: silhares lisos, junta quase invisível, veios;
//  - tijolo: opus latericium, o tijolo fino e comprido de argamassa grossa (Mercados de Trajano, Cúria, insulae);
//  - ruas: basalto poligonal (os basoli das vias); praças (Fórum, entorno do Coliseu, Fórum Boário): lajes de travertino.
// Tudo entra trocando os materiais da cidade (buildings.js) e o calçamento do terreno; nos outros níveis nada disto é
// baixado. As superfícies saem de um gerador em Python (_arquivos/roma/geradores).
import * as THREE from 'three';
import { ver } from '../comum/util.js';
import { bakedMaterial, layerMaterial } from '../comum/camadas.js';
import { board } from '../comum/inscricoes.js';
import { boxes } from '../comum/collision.js';
import { loadPlants } from './plantas_alto.js';
import { dressMarket } from './mercado_alto.js';
import { openingMaterial, shutterMaterials } from './aberturas.js';

const DIR = 'assets/roma_alto/', loader = new THREE.TextureLoader();
const load = (f, srgb = false) => loader.loadAsync(ver(DIR + f)).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });
const pair = (n) => Promise.all([load(n + '/cor.jpg', true), load(n + '/nor.jpg')]).then(([d, n2]) => ({ d, n: n2 }));

const photo = (n) => Promise.all([load(n + '/diff.jpg', true), load(n + '/nor.jpg')]).then(([d, n2]) => ({ d, n: n2 }));

export async function loadRome() {
  const [[trav, marble, brick, basalt, slabs, grain, tile], plants] = await Promise.all([Promise.all(['travertino', 'marmore', 'tijolo', 'basalto', 'lajes', 'grao', 'telha'].map(pair)), loadPlants()]);
  const [paint, plaster, wallN, wallM] = await Promise.all([photo('tinta'), photo('reboco'), load('parede/normal.jpg'), load('parede/mascara.jpg')]);
  return { trav, marble, brick, basalt, slabs, grain, tile, plants, paint, plaster, wallN, wallM };
}

// A parede rebocada mede a si mesma: metros ao longo da parede e altura desde o pé (para o tijolo aparecer embaixo e a
// máscara de 20 x 20 m cair sempre na mesma escala); paredes redondas (cúpulas, tambores) medem pelo arco.
function wallAttrs(g) {
  g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, base = bb.min.y;
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, round = n > 24;
  const U = new Float32Array(n * 2), Mt = new Float32Array(n * 2), T = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    if (Math.abs(ny) > 0.7) { Mt[i * 2] = x; Mt[i * 2 + 1] = z; U[i * 2] = x / 20; U[i * 2 + 1] = z / 20; T[i * 3] = 1; continue; }
    const l = Math.hypot(nx, nz) || 1, tx = nz / l, tz = -nx / l;
    const u = round ? Math.atan2(z - cz, x - cx) * Math.hypot(x - cx, z - cz) : x * tx + z * tz, h = y - base;
    Mt[i * 2] = u; Mt[i * 2 + 1] = h; U[i * 2] = u / 20; U[i * 2 + 1] = h / 20; T[i * 3] = tx; T[i * 3 + 2] = tz;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('metros', new THREE.BufferAttribute(Mt, 2)); g.setAttribute('tanU', new THREE.BufferAttribute(T, 3));
}

// reboco pintado sobre tijolo: tinta (tingida), reboco sem tinta onde ela gastou e tijolo onde o reboco caiu.
// tint = cor da tinta; wear = quanto a tinta gastou; fall = quanto o reboco caiu; dado = faixa de baixo (até 1,1 m)
function plasterWall(A, { tint, wear = 0, fall = 0, dado = null, clean = false, keep = 0 }) {
  const v = (a) => a.map((c) => c.toFixed(3)).join();
  const m = layerMaterial({ mask: A.wallM, normal: A.wallN, A: A.brick, B: A.paint, C: A.plaster, sA: 2.0, sB: 2.2, sC: 1.9, relief: 1.0, detail: [1, 0.7, 0.9], pre: `
wC = clamp( ( mk.g - 0.5 + ${wear.toFixed(2)} ) * 4.0 + ( nC.z - nB.z ) * 1.2 + 0.5, 0.0, 1.0 );
${fall > 0 ? `wA = max( wA, smoothstep( ${(0.8 - fall).toFixed(2)}, ${(0.86 - fall).toFixed(2)}, mk.g + ( nA.z - 0.5 ) * 0.3 ) );` : ''}
${clean ? 'wA *= smoothstep( 0.70, 0.76, mk.g ); mk.b = mix( mk.b, 1.0, 0.55 );' : ''}
${keep ? `wA *= smoothstep( ${(0.5 + keep).toFixed(2)}, ${(0.58 + keep).toFixed(2)}, mk.g ); mk.b = mix( mk.b, 1.0, 0.3 );` : ''}
wA = max( wA, smoothstep( 0.42, 0.12, vM.y + ( mk.g - 0.5 ) * 0.5 + ( nB.z - 0.5 ) * 0.2 ) );
cB *= vec3( ${v(tint)} );
${dado ? `cB *= mix( vec3( ${v(dado)} ), vec3( 1.0 ), smoothstep( 1.08, 1.14, vM.y ) );` : ''}
cC *= mix( vec3( 1.0 ), vec3( ${v(tint)} ), 0.6 ); // tinta desbotada, não reboco cru
mk.b *= 1.0 - 0.18 * smoothstep( 0.8, 0.0, vM.y );` });
  m.userData = { uv: { s: 1 }, attrs: wallAttrs, noMacro: true };
  return m;
}

// telhado: as telhas descem pela água do telhado, para o lado que for (medidas em metros ao longo da cumeeira e da descida)
function roofAttrs(g) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), l = Math.hypot(nx, nz);
    if (l < 0.03) { U[i * 2] = x; U[i * 2 + 1] = -z; continue; }
    const sx = nx / l, sz = nz / l; U[i * 2] = x * sz - z * sx; U[i * 2 + 1] = Math.abs(ny) > 0.3 ? -(x * sx + z * sz) / Math.abs(ny) : y;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
}

// a mesma imagem com repetição própria (bakedMaterial acerta a repetição na textura)
const own = ({ d, n }) => ({ d: d.clone(), n: n.clone() });

export function dressRome(M, A) {
  const set = (k, m, tint) => { const old = M[k]; m.userData = { ...old.userData, uv: { s: 1 } }; if (tint) m.color.set(tint); M[k] = m; return m; };
  // travertino (4,8 x 2,4 m por volta): o Coliseu, os arcos, os pódios; travertine2 é a outra fiada, um pouco mais escura
  set('travertine', bakedMaterial(own(A.trav), [1 / 4.8, 1 / 2.4], [1, 1], A.grain, { relief: 1.1, grain: 0.8 }));
  set('travertine2', bakedMaterial(own(A.trav), [1 / 4.8, 1 / 2.4], [1, 1], A.grain, { relief: 1.1, grain: 0.8 }), 0xe8dfcf);
  set('facade', bakedMaterial(own(A.trav), [1 / 4.8, 1 / 2.4], [1, 1], A.grain, { relief: 0.9, grain: 0.7 }), 0xfaf3e6);
  // mármore: paredes, pisos, degraus e cornijas dos templos
  set('marble', bakedMaterial(own(A.marble), [1 / 6, 1 / 3], [1, 1], A.grain, { relief: 0.8, grain: 0.35, rough: 0.55, gloss: 0.15 }));
  set('marbleWall', bakedMaterial(own(A.marble), [1 / 6, 1 / 3], [1, 1], A.grain, { relief: 0.8, grain: 0.35, rough: 0.6, gloss: 0.1 }), 0xf6efe4);
  // tijolo romano (2 x 2 m por volta); o amarelado é de outra olaria
  set('brick', bakedMaterial(own(A.brick), [1 / 2, 1 / 2], [1, 1], A.grain, { relief: 1.0, grain: 0.6 }));
  set('brickY', bakedMaterial(own(A.brick), [1 / 2, 1 / 2], [1, 1], A.grain, { relief: 1.0, grain: 0.6 })); M.brickY.color.setRGB(0.92, 1.12, 1.12);
  // vias: basalto (6 x 6 m por volta), com o mesmo recuo de profundidade que evita o piscar com o terreno
  const road = set('road', bakedMaterial(own(A.basalt), [1 / 6, 1 / 6], [1, 1], A.grain, { relief: 1.2, grain: 0.5, rough: 0.9, gloss: 0.1 }), 0xf0e8dc);
  road.polygonOffset = true; road.polygonOffsetFactor = -2;
  // piso de mármore das praças (Fórum de Trajano): lajes grandes, rachadas, mais brancas que o travertino
  M.marbleFloor = bakedMaterial(own(A.slabs), [1 / 12, 1 / 12], [1, 1], A.grain, { relief: 0.8, grain: 0.4, rough: 0.7, gloss: 0.1 }); M.marbleFloor.color.setRGB(1.2, 1.2, 1.24); M.marbleFloor.userData = { uv: { s: 1 } };
  // telhas chatas com meias-canas por cima das emendas (3,84 x 4 m por volta)
  set('tiles', bakedMaterial(own(A.tile), [1 / 3.84, 1 / 4], [1, 1], A.grain, { relief: 1.1, grain: 0.5 }), 0xf2e2d4); M.tiles.userData = { attrs: roofAttrs };
  // portas, lojas e janelas: vãos de verdade (aberturas.js); venezianas de ripas e tábuas
  M.black = M.dark; M.dark = openingMaterial(); { const s = shutterMaterials(); M.shutter = s.slats; M.boards = s.boards; }
  // madeira clara, barro de torno, lona dos toldos e a mercadoria das barracas (mercado_alto.js)
  dressMarket(M);
  // folhagem
  M.plants = A.plants; M.plant = A.plants.potM;
  // reboco pintado: ocre, vermelho pompeiano, branco de cal (a Cúria e as cúpulas) e o reboco velho que já caiu muito
  M.plasterOchre = plasterWall(A, { tint: [0.98, 0.74, 0.44], wear: -0.15, keep: 0.1, dado: [0.62, 0.42, 0.36] });
  M.plasterRed = plasterWall(A, { tint: [0.72, 0.30, 0.21], wear: -0.15, keep: 0.1, dado: [0.62, 0.62, 0.62] });
  M.plaster = plasterWall(A, { tint: [1.08, 1.05, 1.0], wear: -0.15, clean: true });
  // a Cúria: o reboco da fachada imitava blocos de mármore (estuque riscado), sobre o tijolo
  M.curia = bakedMaterial(own(A.marble), [1 / 6, 1 / 3], [1, 1], A.grain, { relief: 0.7, grain: 0.5, rough: 0.85 }); M.curia.color.set(0xf2e6d2); M.curia.userData = { uv: { s: 1 } };
  M.brickPl = plasterWall(A, { tint: [0.95, 0.88, 0.78], wear: 0.1, fall: 0.1 });
  // as inscrições dos arcos, em letras de bronze no mármore (no lugar do retângulo preto)
  const plaque = (lines) => { const t = new THREE.CanvasTexture(board({ w: 2048, h: 440, bg: '#e9e2d4', grain: '#b4ab98', lines, font: '"Times New Roman", Georgia, serif', size: 84, ink: '#4f3a1e', gap: 1.22, top: 66 })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0 }); };
  M.inscr = {
    arcoTito: plaque(['SENATVS', 'POPVLVSQVE · ROMANVS', 'DIVO · TITO · DIVI · VESPASIANI · F', 'VESPASIANO · AVGVSTO']),
    arcoTrajano: plaque(['SENATVS · POPVLVSQVE · ROMANVS', 'IMP · CAESARI · DIVI · NERVAE · F · NERVAE', 'TRAIANO · AVG · GERM · DACICO · PONTIF', 'MAXIMO · TRIB · POT · XVII · IMP · VI · COS · VI · P · P']),
  };
  // a porta de bronze da Cúria: duas folhas de almofadas com cravos
  { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const p = c.getContext('2d');
    p.fillStyle = '#6b4a26'; p.fillRect(0, 0, 512, 1024);
    for (const x0 of [0, 256]) for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) {
      const x = x0 + 22 + i * 110, y = 30 + j * 196; p.fillStyle = '#4a3218'; p.fillRect(x, y, 100, 176); p.fillStyle = '#86602f'; p.fillRect(x + 8, y + 8, 84, 160);
      p.fillStyle = '#a07a3c'; for (const [a, b] of [[x - 6, y - 6], [x + 104, y - 6], [x - 6, y + 180], [x + 104, y + 180]]) { p.beginPath(); p.arc(a, b, 6, 0, 7); p.fill(); }
    }
    p.fillStyle = '#2a1c0e'; p.fillRect(253, 0, 6, 1024);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    M.curiaDoor = new THREE.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.45 }); }
  return M;
}

// Onde o chão da cidade é calçado: perto dos prédios (as ruas entre eles) e onde o terreno já manda (praças, rampa do
// Capitólio). O resto do vale é terra batida e capim. Guarda numa imagem de 3 em 3 m a distância até o prédio mais próximo.
const RUA = { x: -780, z: -430, n: 384, s: 3 };
export function streetMask(A, paved) {
  const { x: X0, z: Z0, n, s } = RUA, D = new Float32Array(n * n).fill(99), px = A.streets.image.data;
  for (const b of boxes) { if (b.top - b.bottom < 2.8) continue; const i0 = Math.max(0, Math.floor((b.minX - X0) / s)), i1 = Math.min(n - 1, Math.floor((b.maxX - X0) / s)), j0 = Math.max(0, Math.floor((b.minZ - Z0) / s)), j1 = Math.min(n - 1, Math.floor((b.maxZ - Z0) / s)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) D[j * n + i] = 0; }
  const step = (i, j, di, dj, c) => { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < n && b < n) { const v = D[b * n + a] + c; if (v < D[j * n + i]) D[j * n + i] = v; } };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { step(i, j, -1, 0, s); step(i, j, 0, -1, s); step(i, j, -1, -1, s * 1.41); step(i, j, 1, -1, s * 1.41); }
  for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) { step(i, j, 1, 0, s); step(i, j, 0, 1, s); step(i, j, 1, 1, s * 1.41); step(i, j, -1, 1, s * 1.41); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) px[j * n + i] = 255 * Math.max(Math.min(1, Math.max(0, (11 - D[j * n + i]) / 7)), paved(X0 + (i + 0.5) * s, Z0 + (j + 0.5) * s));
  A.streets.needsUpdate = true;
}

// Calçamento do terreno: basalto nas ruas, lajes de travertino nas praças (Fórum, entorno do Coliseu, Fórum Boário)
export function dressPaving(mat, A, { FORUM, COL, FB }) {
  const prev = mat.onBeforeCompile;
  { const t = A.streets = new THREE.DataTexture(new Uint8Array(RUA.n * RUA.n), RUA.n, RUA.n, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; }
  const U = {
    tBas: { value: A.basalt.d }, tBasN: { value: A.basalt.n }, tLaj: { value: A.slabs.d }, tLajN: { value: A.slabs.n }, tRua: { value: A.streets },
    uForum: { value: new THREE.Vector4(FORUM.x, FORUM.z, FORUM.hw + 2, FORUM.hd + 2) }, uCol: { value: new THREE.Vector2(COL.A + 34, COL.B + 34) },
    uFB: { value: new THREE.Vector4(FB.x0, FB.x1, FB.z0, FB.z1) },
  };
  mat.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); Object.assign(s.uniforms, U);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('calçamento: trecho mudou', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    swap('uniform sampler2D tSand,', `uniform sampler2D tBas, tBasN, tLaj, tLajN, tRua; uniform vec4 uForum, uFB; uniform vec2 uCol;
vec4 pvN;
float chH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float chN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( chH( i ), chH( i + vec2( 1, 0 ) ), f.x ), mix( chH( i + vec2( 0, 1 ) ), chH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
float plaza( vec2 p ) {
  vec2 f = abs( p - uForum.xy ) - uForum.zw; float a = 1.0 - smoothstep( -1.0, 1.0, max( f.x, f.y ) );
  float b = 1.0 - smoothstep( 0.97, 1.03, length( p / uCol ) );
  vec2 g = max( vec2( uFB.x - p.x, p.x - uFB.y ), vec2( uFB.z - p.y, p.y - uFB.w ) ); float c = 1.0 - smoothstep( -1.0, 1.0, max( max( g.x, g.y ), 0.0 ) * 2.0 - 1.0 );
  return max( a, max( b, c ) );
}
uniform sampler2D tSand,`);
    swap('vec2 P = vWP.xz;', `vec2 P = vWP.xz;
float nA1 = chN( P * 0.11 ) * 0.6 + chN( P * 0.43 ) * 0.4, nA2 = chN( P * 0.045 + 9.0 ) * 0.65 + chN( P * 0.19 ) * 0.35, nA3 = chN( P * 1.7 ) * 0.6 + chN( P * 5.3 ) * 0.4;
float rua = smoothstep( 0.36, 0.64, texture2D( tRua, ( P - vec2( ${RUA.x}.0, ${RUA.z}.0 ) ) / ${RUA.n * RUA.s}.0 ).r + ( nA1 - 0.5 ) * 0.3 + ( nA3 - 0.5 ) * 0.22 );
{ float solto = w.w * ( 1.0 - rua ), capim = smoothstep( 0.40, 0.62, nA2 + ( nA3 - 0.5 ) * 0.25 ); w.w -= solto; w.z += solto * capim; w.y += solto * ( 1.0 - capim );
  float g2 = w.z * smoothstep( 0.62, 0.80, nA1 * 0.6 + nA3 * 0.5 ) * 0.6; w.z -= g2; w.y += g2; } // falhas de terra no meio do capim`);
    swap('vec3 cG = tri(tGround, P / 4.5).rgb * vec3(1.12, 1.0, 0.84);', 'vec3 cG0 = tri(tGround, P / 4.5).rgb, cG = mix( cG0, vec3( dot( cG0, vec3( 0.3, 0.59, 0.11 ) ) ), 0.42 ) * vec3( 1.34, 1.22, 1.02 ) * ( 0.80 + 0.40 * nA1 );');
    swap('vec3 cGr = mix(cGr0 * vec3(0.78, 1.08, 0.6), gL * vec3(1.25, 1.9, 0.72), 0.75); // grama verde de verdade (Roma, primavera)', `float seco = smoothstep( 0.32, 0.72, nA2 * 0.7 + nA3 * 0.3 );
vec3 cGr = mix( cGr0, vec3( gL ), 0.45 ) * mix( vec3( 1.42, 1.72, 0.74 ), vec3( 2.25, 1.98, 1.20 ), seco ) * ( 0.78 + 0.44 * nA3 ); // capim do Mediterrâneo: verde-oliva, com manchas de palha`);
    swap('vec3 cT = tri(tTrail, P / 3.2).rgb * vec3(0.92, 0.9, 0.86); // calçamento de pedra', `float plz = plaza( P );
pvN = mix( texture2D( tBasN, P / 6.0 ), texture2D( tLajN, P / 12.0 ), plz );
vec3 cT = mix( mix( texture2D( tBas, P / 6.0 ).rgb * vec3( 1.46, 1.32, 1.12 ), vec3( 0.21, 0.17, 0.115 ), 0.30 * smoothstep( 0.45, 0.75, nA1 ) ), texture2D( tLaj, P / 12.0 ).rgb * vec3( 0.86, 0.80, 0.70 ), plz ) * mix( 0.55, 1.0, pvN.b ); // basalto nas ruas, lajes nas praças`);
    swap('vec3 mapN = normalize(mix(nG, nS, w.x));', 'vec3 mapN = normalize(mix(nG, nS, w.x));\nmapN = normalize( mix( mapN, vec3( ( pvN.xy * 2.0 - 1.0 ) * 1.1, 1.0 ), w.w ) );');
  };
  mat.customProgramCacheKey = () => 'chao-roma-alto'; mat.needsUpdate = true;
}
