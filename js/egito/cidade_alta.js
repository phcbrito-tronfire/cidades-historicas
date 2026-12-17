// Mênfis no gráfico alto: o padrão da avenida das esfinges (avenida.js) levado para a cidade inteira.
//  - templo: cenas e textos escavados na pedra (o relevo vem pronto, calculado a partir dos hieróglifos do jogo), blocos
//    com junta e lasca, e a tinta que sobrou no fundo do entalhe;
//  - casas: tijolo cru onde o reboco caiu, cal gasta e a base comida pela umidade, cada casa num pedaço diferente da foto;
//  - chão da cidade: terra batida com areia e pedrisco, no lugar do barro rachado repetido.
// Tudo entra trocando os materiais da cidade (buildings.js); nos outros níveis nada disto é baixado.
import * as THREE from 'three';
import { ver } from '../comum/util.js';
import { terrainHeight } from './terrain.js';
import { layerMaterial } from './avenida.js';

const DIR = 'assets/piloto/', loader = new THREE.TextureLoader();
const load = (f, srgb = false, rep = true) => loader.loadAsync(ver(DIR + f)).then((t) => { if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

export async function loadCity() {
  const pair = (n) => Promise.all([load(n + '/cor.jpg', true), load(n + '/nor.jpg')]).then(([d, n2]) => ({ d, n: n2 }));
  const [temple, ashlar, floor, obelisk, granite, column, wallN, wallM] = await Promise.all([...['templo', 'cantaria', 'piso', 'obelisco', 'granito', 'coluna'].map(pair), load('bairro/normal.jpg'), load('bairro/mascara.jpg')]);
  for (const t of [wallN, wallM]) t.wrapT = THREE.ClampToEdgeWrapping;
  return { temple, ashlar, floor, obelisk, granite, column, wallN, wallM };
}

// Superfície com a cor e o relevo prontos (w x h metros por volta) e, de perto, o grão da foto da pedra por cima
function bakedMaterial({ d, n }, [w, h], [mu, mv], stone, { grain = 1, rough = 0.95, relief = 1, gloss = 0 } = {}) {
  d.repeat.set(w, h); n.repeat.set(w, h); // (w, h: voltas por unidade de uv; mu, mv: metros por unidade de uv)
  const m = new THREE.MeshStandardMaterial({ map: d, normalMap: n, roughness: rough, metalness: 0, envMapIntensity: 0.8 }), U = { tD: { value: stone.d }, tDn: { value: stone.n } };
  const K = `vec2( ${(mu / w).toFixed(4)}, ${(mv / h).toFixed(4)} )`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD, tDn;\nfloat bkAO;')
      .replace('#include <map_fragment>', `#include <map_fragment>
vec2 bkM = vMapUv * ${K} / 1.9;
vec4 bkN = texture2D( tDn, bkM );
diffuseColor.rgb *= mix( vec3( 1.0 ), texture2D( tD, bkM ).rgb / max( textureLod( tD, vec2( 0.5 ), 20.0 ).rgb, vec3( 0.02 ) ), ${(0.6 * grain).toFixed(2)} );
vec3 bkB = texture2D( normalMap, vNormalMapUv ).xyz; bkAO = bkB.z;
diffuseColor.rgb *= mix( vec3( 0.66, 0.57, 0.50 ), vec3( 1.0 ), bkAO );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor - ${gloss.toFixed(2)} * smoothstep( 0.4, 0.8, bkN.z ), 0.2, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `vec2 bkQ = ( bkB.xy * 2.0 - 1.0 ) * ${relief.toFixed(2)} + ( bkN.xy * 2.0 - 1.0 ) * ${(0.55 * grain).toFixed(2)};
normal = normalize( tbn * normalize( vec3( bkQ, 1.0 ) ) );`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= bkAO * bkAO; reflectedLight.indirectSpecular *= bkAO * bkAO;\n#include <aomap_fragment>');
  };
  const key = ['pronta', w, h, mu, mv, grain, relief, gloss].join(); m.customProgramCacheKey = () => key;
  return m;
}

// Tinta gasta: no que é pintado liso (capitéis, cornijas, faixas), a pedra aparece onde a tinta caiu
function wornPaint(m, stone, mask, amount = 0.5, flat = false) {
  const U = { tS: { value: stone.d }, tW: { value: mask } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS, tW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 wp = cameraPosition + vFogRay; vec2 q = ${flat ? 'wp.xz' : 'vec2( wp.x * 0.8 + wp.z, wp.y )'};
vec3 st = texture2D( tS, q / 8.0 ).rgb;
float a = texture2D( tW, fract( q / vec2( 9.0, 5.0 ) ) * vec2( 1.0, 0.7 ) + vec2( 0.0, 0.25 ) ).g, b = texture2D( tW, fract( q.yx / vec2( 3.1, 1.9 ) ) * vec2( 1.0, 0.7 ) + vec2( 0.0, 0.25 ) ).g;
float keep = smoothstep( ${(amount - 0.05).toFixed(2)}, ${(amount + 0.07).toFixed(2)}, a * 0.6 + b * 0.4 + 0.02 );
diffuseColor.rgb = mix( st, diffuseColor.rgb * 0.82 + st * 0.12, keep * 0.9 ); }`);
  };
  const key = 'gasta' + amount + flat; m.customProgramCacheKey = () => key; m.needsUpdate = true; return m;
}

// Parede de barro das casas: cada peça escolhe o seu pedaço da foto e mede a altura a partir do chão de verdade
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function wallAttrs(g) {
  g.computeBoundingBox(); const bb = g.boundingBox, base = terrainHeight((bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2), tall = bb.max.y - bb.min.y > 1.6, off = Math.floor(rnd() * 40) / 2;
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2), M = new Float32Array(n * 2), T = new Float32Array(n * 3), E = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    if (Math.abs(ny) > 0.6) { U[i * 2] = 0.31; U[i * 2 + 1] = 0.62; M[i * 2] = x; M[i * 2 + 1] = z; T[i * 3] = 1; E[i] = 20; continue; } // terraço: barro alisado
    const l = Math.hypot(nx, nz) || 1, tx = nz / l, tz = -nx / l, u = x * Math.round(tx) + z * Math.round(tz) + off, h = y - base;
    U[i * 2] = u / 20; U[i * 2 + 1] = Math.min(0.985, Math.max(0.004, h / 7.5)); M[i * 2] = u; M[i * 2 + 1] = h; T[i * 3] = tx; T[i * 3 + 2] = tz; E[i] = tall ? bb.max.y - y : 9;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('metros', new THREE.BufferAttribute(M, 2)); g.setAttribute('tanU', new THREE.BufferAttribute(T, 3)); g.setAttribute('topo', new THREE.BufferAttribute(E, 1));
}

export function dressCity(M, A) {
  const C = A.city, H = A.houses, std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, ...o });
  const set = (k, m, uv, extra) => { m.userData = { ...m.userData, uv, ...extra }; M[k] = m; };
  M.reliefSmall = M.relief;
  set('relief', bakedMaterial(C.temple, [1 / 19.2, 1 / 9.6], [1, 1], A.stone, { relief: 1.15 }), { s: 1, y0: 1.2 });
  set('sandstone', bakedMaterial(C.ashlar, [1 / 8, 1 / 8], [1, 1], A.stone), { s: 1 });
  set('floorStone', bakedMaterial(C.floor, [1 / 10, 1 / 10], [1, 1], A.stone, { gloss: 0.2 }), { s: 1 });
  set('obelisk', bakedMaterial(C.obelisk, [1, 2], [1.7, 20], C.granite, { grain: 0, rough: 0.5 }));
  set('granite', bakedMaterial(C.granite, [1 / 1.1, 1 / 1.1], [1, 1], C.granite, { grain: 0, rough: 0.5 }), { s: 1 });
  M.colShaft = bakedMaterial(C.column, [1, 1], [6.6, 6.6], A.stone, { grain: 0.8 });
  for (const k of ['colBands', 'colCap']) wornPaint(M[k], C.ashlar, C.wallM, 0.46);
  wornPaint(M.cornice, C.ashlar, C.wallM, 0.5); wornPaint(M.palaceWall, { d: H.lime.d }, C.wallM, 0.37); wornPaint(M.stars, C.ashlar, C.wallM, 0.42, true);
  M.red.color.set(0x8f3a28); for (const k of ['red', 'blue']) { M[k].roughness = 0.85; wornPaint(M[k], { d: H.lime.d }, C.wallM, 0.36); }
  // casas: a mesma parede, com mais ou menos cal e o barro de outro tom
  const wall = (lime, tint) => { const m = layerMaterial({ mask: C.wallM, normal: C.wallN, A: H.brick, B: H.plaster, C: H.lime, sA: 1.7, sB: 1.9, sC: 1.6, relief: 1.25, detail: [0.7, 1, 0.8], edge: true, pre: `wC = clamp( ( mk.g - 0.5 + ${lime.toFixed(2)} ) * 4.5 + ( nC.z - nB.z ) + 0.5, 0.0, 1.0 ) * step( vTopo, 15.0 ); cA *= 1.05; cB *= vec3( ${tint.join()} );` }); m.side = THREE.FrontSide; m.userData = { uv: { s: 1 }, attrs: wallAttrs, noMacro: true }; return m; };
  M.white = wall(0.09, [1.05, 1.04, 1.02]); M.mud = wall(-0.16, [0.92, 0.86, 0.80]); M.clay = wall(-0.05, [1.04, 0.99, 0.93]);
  // barro cozido, portas de tábua e vão escuro de verdade
  set('terracotta', std({ map: H.clay.d, normalMap: H.clay.n }), { s: 0.9 });
  { const t = M.wood.map.clone(); t.rotation = Math.PI / 2; t.repeat.set(1, 0.55); t.needsUpdate = true; M.door = std({ map: t, color: 0x8a6a4c }); }
  // pirâmides: o calcário polido continua claro, mas não estoura de branco, e cada fiada tem o seu tom
  if (M.pyramid !== M.limestone) { M.pyramid.color.set(0xcdbf9f); M.pyramid.roughness = 0.62; M.pyramid.envMapIntensity = 0.7; }
  return M;
}

// Chão: terra batida com areia, a mesma da avenida (emenda com ela), no lugar do barro rachado
export function dressGround(mat, A) {
  const prev = mat.onBeforeCompile, U = { tE: { value: A.earth.d }, tEn: { value: A.earth.n }, tS2: { value: A.sand.d }, tS2n: { value: A.sand.n } };
  mat.onBeforeCompile = function (s, r) {
    prev.call(this, s, r); Object.assign(s.uniforms, U);
    const swap = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('chão: trecho mudou', a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    swap('uniform sampler2D tSand,', 'uniform sampler2D tE, tEn, tS2, tS2n;\nfloat gMix;\nuniform sampler2D tSand,');
    swap('vec3 cG = tri(tGround, vWXZ / 4.0).rgb * vec3(1.2, 1.02, 0.76);', `float gk = smoothstep( 0.4, 0.6, texture2D( tE, vWXZ * 0.0071 ).g * 1.6 + texture2D( tE, vWXZ * 0.031 ).g * 0.6 - 0.25 );
vec4 gE = mix( texture2D( tE, vWXZ / 2.4 ), texture2D( tE, vWXZ.yx / 3.9 + 0.37 ), gk ), gS = texture2D( tS2, vWXZ / 2.1 );
float gh = texture2D( tEn, vWXZ / 2.4 ).z; gMix = clamp( ( texture2D( tE, vWXZ.yx * 0.017 + 0.2 ).g * 1.5 + texture2D( tS2, vWXZ * 0.053 ).g * 0.9 - 0.72 ) * 3.2 + ( texture2D( tS2n, vWXZ / 2.1 ).z - gh ) + 0.5, 0.0, 1.0 );
vec3 cG = mix( gE.rgb, gS.rgb, gMix ) * vec3( 0.99, 0.95, 0.88 );`);
    swap('vec3 nG = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;', 'vec2 gq = mix( mix( texture2D( tEn, vWXZ / 2.4 ).xy, texture2D( tEn, vWXZ.yx / 3.9 + 0.37 ).yx, gk ), texture2D( tS2n, vWXZ / 2.1 ).xy, gMix ) * 2.0 - 1.0; vec3 nG = vec3( gq * 1.1, 1.0 );');
    // rocha: cinco escalas giradas e trocadas por manchas (a foto repetida parecia tecido de longe) e camadas de verdade
    swap('vec3 cR = mix(cR1, cR2, 0.5) * vec3(1.35, 1.0, 0.72);', `vec2 rq = vec2( vWP.x * 0.8 - vWP.z * 0.6, vWP.y ), rp = vec2( vWP.x * 0.6 + vWP.z * 0.8, vWP.y );
float rk = smoothstep( 0.35, 0.65, texture2D( tS2n, vec2( vWP.x + vWP.y * 0.7, vWP.z - vWP.y * 0.4 ) * 0.0063 ).z * 0.6 + texture2D( tEn, vec2( vWP.z - vWP.y, vWP.x + vWP.y ) * 0.0137 ).z * 0.4 );
vec3 rA = texture2D( tRock, vec2( rq.x, rq.y * 1.7 ) / 23.0 ).rgb, rB = texture2D( tRock, vec2( rp.x + rp.y * 0.4, rp.y * 1.9 ) / 47.0 + 0.3 ).rgb, rC = texture2D( tRock, vec2( rq.x - rp.y * 0.3, rp.y * 1.3 ) / 131.0 ).rgb;
vec3 cR = mix( rA, rB, rk ) * ( 0.45 + rC * 1.9 ) * vec3( 1.35, 1.0, 0.72 );`);
  };
  mat.customProgramCacheKey = () => 'chao-cidade'; mat.needsUpdate = true;
}
