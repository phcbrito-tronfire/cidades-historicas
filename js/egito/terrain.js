// Terreno, rio Nilo, lago sagrado, canais e vegetação
import * as THREE from 'three';
import { sycamoreFine } from './mercado_alto.js';
import { stillWater } from '../comum/aguaparada.js';
import { makeWater } from '../comum/agua.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, smoothstep, lerp, rand, rr, clamp } from '../comum/util.js';
import { blocked, addCircle, setTerrain, setWater } from '../comum/collision.js';
import { pressAt } from '../comum/chao.js';
import { plantKit, plantInstances } from '../comum/plantas.js';
export { pressTerrain } from '../comum/chao.js';

export const WATER_Y = 0;
export const RIVER_HALF = 38;
export const WORLD = 370; // limite que o jogador pode andar
export const LAKE = { x0: -50, x1: -14, z0: -62, z1: -40, y: 0.55 };
// x, z, meia-largura do pátio, altura do pátio (Quéops, Quéfren, Miquerinos e pirâmides das rainhas)
export const PYRAMID_PADS = [
  { x: -258, z: -70, r: 56, y: 7.0 }, { x: -246, z: 52, r: 52, y: 7.4 }, { x: -228, z: 152, r: 28, y: 6.6 }, { x: -195, z: -114, r: 30, y: 6.2 }, /* (as pirâmides das rainhas, ao sul do templo funerário de Quéops) */ { x: -262, z: -190, r: 27, y: 6.6 }, { x: -225, z: -175, r: 14, y: 6.4 }, /* Sacara: Djoser e o túmulo de Tia */
];

// ilhota de areia no meio do Nilo, com as ruínas do antigo santuário de Hapi (ver ruinas.js)
export const ISLE = { z: -180, dx: 5, a: 11, b: 27, top: 1.35 };
export function riverX(z) {
  return 150 + 18 * Math.sin(z / 110) + 8 * Math.sin(z / 37 + 1.3);
}

export function terrainHeight(x, z) {
  const rx = riverX(z);
  const d = x - rx, ad = Math.abs(d);
  const n1 = fbm(x * 0.008 + 50, z * 0.008 + 50, 4) - 0.5;
  const n2 = fbm(x * 0.04 + 7, z * 0.04 + 3, 3) - 0.5;
  let land;
  if (d < 0) {
    const plateau = smoothstep(-172, -215, x);
    const amp = lerp(0.1, 2.2, plateau);
    land = 1.0 + plateau * 6.0 + n1 * amp + n2 * 0.08 * (1 + plateau * 4);
  } else {
    const des = smoothstep(150, 250, d);
    land = 0.9 + des * 5 + n1 * lerp(0.1, 5, des) + n2 * 0.06;
  }
  // canal do rio
  const k = smoothstep(RIVER_HALF + 10, RIVER_HALF - 4, ad);
  let h = land;
  if (k > 0) {
    const t = Math.min(ad, RIVER_HALF) / RIVER_HALF;
    const bed = -1.4 - 3.6 * (1 - t * t) + n2 * 0.6;
    h = lerp(land, bed, k);
  }
  // ilhota: sobe do leito do rio até um pouco acima da água, com a borda recortada
  {
    const ix = riverX(ISLE.z) + ISLE.dx, u = (x - ix) / ISLE.a, v = (z - ISLE.z) / ISLE.b;
    const r = Math.hypot(u, v) + (fbm(Math.atan2(v, u) * 1.6 + 4, 2.7, 3) - 0.5) * 0.22;
    if (r < 1.6) h = Math.max(h, lerp(h, ISLE.top + n2 * 0.3, smoothstep(1.45, 0.75, r)));
  }
  // dunas com crista no deserto (a oeste do planalto e no deserto leste)
  const duneZone = d < 0 ? smoothstep(-300, -340, x) + smoothstep(-200, -260, x) * smoothstep(200, 260, Math.abs(z)) : smoothstep(165, 200, d);
  if (duneZone > 0) {
    const wx = x * 0.012 + fbm(x * 0.004, z * 0.004, 2) * 3, wz = z * 0.02;
    const ridge = 1 - Math.abs(2 * fbm(wx + 3, wz + 7, 3) - 1);
    h += duneZone * (ridge * ridge * 9 + fbm(x * 0.05, z * 0.05, 2) * 1.5);
  }
  // penhascos de arenito na margem leste (como os de Tebas) e morros rochosos a oeste
  const cliff = d > 0 ? smoothstep(215, 250, d + n1 * 30) : smoothstep(-345, -380, x + n1 * 25);
  if (cliff > 0) {
    const crag = fbm(x * 0.03 + 9, z * 0.03, 4);
    h += cliff * (34 + crag * 30) + smoothstep(0.55, 0.75, crag) * cliff * 10;
  }
  // bordas do mundo (exceto onde o rio passa)
  const e = Math.max(Math.abs(x), Math.abs(z));
  const riverFree = 1 - smoothstep(RIVER_HALF + 40, RIVER_HALF + 5, ad);
  h += smoothstep(340, 410, e) * (22 + n1 * 16) * riverFree;
  // pátios nivelados ao redor das pirâmides
  for (const p of PYRAMID_PADS) {
    const m = Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) - p.r;
    if (m < 14) h = lerp(h, p.y, smoothstep(14, 0, m));
  }
  // lago sagrado do templo
  if (x > LAKE.x0 && x < LAKE.x1 && z > LAKE.z0 && z < LAKE.z1) h = Math.min(h, -1.1);
  return h;
}

let POOLS = [];
export function setPoolWater(r) { POOLS = r || []; }
let FLOOD = -100; // nível da cheia nos campos da margem leste (estacoes.js); -100 = campos secos
export function setFlood(y) { FLOOD = y; }
export function floodLevel() { return FLOOD; }
export function waterLevelAt(x, z) {
  if (FLOOD > -50) { const d = x - riverX(z); if (d > RIVER_HALF && d < 152 && Math.abs(z) < 330 && terrainHeight(x, z) < FLOOD) return FLOOD; }
  for (const [x0, x1, z0, z1, y] of POOLS) if (x > x0 && x < x1 && z > z0 && z < z1) return y; // o tanque do palácio
  if (x > LAKE.x0 - 0.2 && x < LAKE.x1 + 0.2 && z > LAKE.z0 - 0.2 && z < LAKE.z1 + 0.2) return LAKE.y;
  if (Math.abs(x - riverX(z)) < RIVER_HALF + 14) return WATER_Y;
  return -100;
}

// altura do chão para andar: o terreno, mas logo abaixo das lajes de piso
// os diques dos canais de irrigação (o mesmo perfil desenhado em buildTerrain): sobe-se neles, não se atravessa
function dikeProfile(d, h) { if (d < h) return 0; if (d < h + 0.2) return (d - h) / 0.2 * 0.4; if (d < h + 0.55) return 0.4 - (d - h - 0.2) / 0.35 * 0.04; if (d < h + 1.3) return Math.max(0, 0.36 - (d - h - 0.55) / 0.75 * 0.51); return 0; }
export function dikeAt(x, z) {
  let add = 0;
  if (Math.abs(z) <= 300) { const d = Math.abs(x - (riverX(z) + 53)); if (d < 2.5) add = dikeProfile(d, 1.1); }
  const k = Math.round((z + 270) / 68), zc = -270 + 68 * k;
  if (k >= 0 && k <= 7 && Math.abs(z - zc) < 2.1) { const rx = riverX(zc); if (x > rx + 55.5 && x < rx + 140) add = Math.max(add, dikeProfile(Math.abs(z - zc), 0.7)); }
  return add;
}
export function groundHeight(x, z) { return Math.min(terrainHeight(x, z) + dikeAt(x, z), pressAt(x, z) + 0.05); }
setTerrain(groundHeight);
setWater(waterLevelAt);

const tmpC = new THREE.Color();
function col(r, g, b) { return tmpC.setRGB(r, g, b, THREE.SRGBColorSpace); }

function terrainColor(x, z, h) {
  const d = x - riverX(z), ad = Math.abs(d);
  const n = fbm(x * 0.05, z * 0.05, 3);
  const n2 = fbm(x * 0.3, z * 0.3, 2);
  let r = 0.86, g = 0.71, b = 0.49; // areia do deserto
  const mix = (cr, cg, cb, t) => { r = lerp(r, cr, t); g = lerp(g, cg, t); b = lerp(b, cb, t); };
  if (d < 0) {
    const plateau = smoothstep(-160, -200, x);
    mix(0.74, 0.6, 0.44, 1 - plateau);           // chão batido da cidade
    mix(0.88, 0.76, 0.56, plateau * 0.6);       // planalto
    const silt = smoothstep(-80, -55, d);
    mix(0.36, 0.33, 0.2, silt * 0.85);           // Kemet, terra negra fértil
    mix(0.33, 0.42, 0.2, silt * smoothstep(0.45, 0.7, n) * 0.6);
  } else {
    const field = smoothstep(46, 54, d) * (1 - smoothstep(140, 158, d));
    const plot = Math.floor((z + 1000) / 34) + Math.floor(d / 30) * 7;
    const ripe = (plot * 2654435761 >>> 0) % 3 === 0;
    mix(0.38, 0.31, 0.21, smoothstep(160, 120, d));
    if (ripe) mix(0.66, 0.56, 0.27, field * 0.9);
    else mix(0.3, 0.42, 0.16, field * 0.9);
    mix(0.82, 0.68, 0.47, smoothstep(170, 230, d));
  }
  // margem molhada e leito do rio
  if (h < 0.9 && ad < RIVER_HALF + 14) mix(0.3, 0.27, 0.19, smoothstep(0.9, 0.1, h));
  if (h < -0.3) mix(0.42, 0.36, 0.24, 0.6);
  const v = 0.9 + n * 0.2 + (n2 - 0.5) * 0.08;
  return col(r * v, g * v, b * v);
}

// pesos das 3 fotos do chão (areia, chão batido, lodo) e um tom multiplicador
function terrainSurface(x, z, h) {
  const d = x - riverX(z), ad = Math.abs(d);
  const n = fbm(x * 0.03 + 11, z * 0.03, 3);
  let sand = 0, ground = 0, mud = 0;
  let r = 1, g = 1, b = 1;
  if (d < 0) {
    const plateau = smoothstep(-160, -200, x);
    const silt = smoothstep(-82, -52, d);
    ground = (1 - plateau) * (1 - silt);
    sand = plateau * (1 - silt) + ground * (0.45 + smoothstep(0.55, 0.75, n) * 0.5); // areia solta sobre o chão batido
    mud = silt;
    if (silt > 0.2) { const gr = smoothstep(0.45, 0.7, n) * silt * 0.5; r -= 0.35 * gr; b -= 0.4 * gr; }
  } else {
    const field = smoothstep(46, 54, d) * (1 - smoothstep(140, 158, d));
    const des = smoothstep(150, 200, d);
    mud = 1 - des;
    sand = des;
    const plot = Math.floor((z + 1000) / 34) + Math.floor(d / 30) * 7;
    const ripe = ((plot * 2654435761) >>> 0) % 3 === 0;
    const fallow = plot % 5 === 0;
    if (!fallow) {
      if (ripe) { r = lerp(r, 1.25, field); g = lerp(g, 1.1, field); b = lerp(b, 0.6, field); }
      else { r = lerp(r, 0.62, field); g = lerp(g, 0.95, field); b = lerp(b, 0.42, field); }
    }
  }
  // margem molhada e leito do rio
  if (h < 0.9 && ad < RIVER_HALF + 14) { const w = smoothstep(0.9, 0.0, h); mud = lerp(mud, 1, w); sand *= 1 - w; ground *= 1 - w; r -= 0.35 * w; g -= 0.35 * w; b -= 0.3 * w; }
  const v = 0.92 + (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 0.18;
  const s = sand + ground + mud || 1;
  return [r * v, g * v, b * v, sand / s, ground / s, mud / s];
}

export function buildTerrain(scene, tex) {
  const SIZE = 820, SEG = 330;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const splat = new Float32Array(pos.count * 3);
  const uv = geo.attributes.uv;
  const P = tex.pbr;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);
    if (P) {
      const s = terrainSurface(x, z, h);
      colors[i * 3] = s[0]; colors[i * 3 + 1] = s[1]; colors[i * 3 + 2] = s[2];
      splat[i * 3] = s[3]; splat[i * 3 + 1] = s[4]; splat[i * 3 + 2] = s[5];
    } else {
      const c = terrainColor(x, z, h);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    uv.setXY(i, x / 4, z / 4);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('splat', new THREE.BufferAttribute(splat, 3));
  geo.computeVertexNormals();
  let mat;
  if (P) {
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: P.dry_ground_01.map, normalMap: P.dry_ground_01.normalMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.9, 0.9) });
    const U = { tSand: { value: P.aerial_sand.map }, tGround: { value: P.dry_ground_01.map }, tMud: { value: P.brown_mud_dry.map }, tSandN: { value: P.aerial_sand.normalMap }, tMudN: { value: P.brown_mud_dry.normalMap }, tRock: { value: P.rock_boulder_dry.map } };
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 splat;\nvarying vec3 vSplat;\nvarying vec2 vWXZ;\nvarying vec3 vWP;\nvarying vec3 vWN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat;\nvWXZ = (modelMatrix * vec4(position, 1.0)).xz;\nvWP = (modelMatrix * vec4(position, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
uniform sampler2D tSand, tGround, tMud, tSandN, tMudN, tRock;
varying vec3 vSplat; varying vec2 vWXZ; varying vec3 vWP; varying vec3 vWN;
vec4 tri(sampler2D t, vec2 p){ return mix(texture2D(t, p), texture2D(t, p * 0.23 + 0.31), 0.4); }`)
        .replace('#include <map_fragment>', `
vec3 wS = vSplat / max(0.0001, vSplat.x + vSplat.y + vSplat.z);
vec3 cS = tri(tSand, vWXZ / 16.0).rgb * vec3(1.02, 0.97, 0.9);
vec3 cG = tri(tGround, vWXZ / 4.0).rgb * vec3(1.2, 1.02, 0.76);
vec3 cM = tri(tMud, vWXZ / 3.5).rgb;
vec3 baseC = (cS * wS.x + cG * wS.y + cM * wS.z) * 1.15;
// rocha nas encostas íngremes, projetada nos 3 eixos (não estica nos penhascos)
vec3 bw = pow(abs(vWN), vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
// (duas escalas da rocha misturadas e camadas irregulares: com uma escala só e listras certinhas a cada 3,7 m, o
// paredão parecia papel de parede)
vec3 cR1 = texture2D(tRock, vWP.zy / 9.0).rgb * bw.x + texture2D(tRock, vWP.xz / 9.0).rgb * bw.y + texture2D(tRock, vWP.xy / 9.0).rgb * bw.z;
vec3 cR2 = texture2D(tRock, vWP.zy / 37.0 + 0.41).rgb * bw.x + texture2D(tRock, vWP.xz / 37.0 + 0.41).rgb * bw.y + texture2D(tRock, vWP.xy / 37.0 + 0.41).rgb * bw.z;
vec3 cR = mix(cR1, cR2, 0.5) * vec3(1.35, 1.0, 0.72);
float wv = sin(vWP.x * 0.031 + vWP.z * 0.027) * 3.0 + sin(vWP.z * 0.071 - vWP.x * 0.013) * 1.6;
float strata = 0.9 + 0.06 * sin(vWP.y * 0.85 + wv) + 0.04 * sin(vWP.y * 2.6 + wv * 1.9) + 0.05 * (texture2D(tRock, vec2(vWP.x + vWP.z, vWP.y * 6.0) / 140.0).r - 0.5);
cR *= mix(1.04, 0.84, smoothstep(8.0, 48.0, vWP.y)); // a crosta escura do alto do paredão (o "verniz do deserto")
float rockW = smoothstep(0.22, 0.45, 1.0 - vWN.y);
diffuseColor.rgb *= mix(baseC, cR * strata * 1.25, rockW);`)
        .replace('#include <normal_fragment_maps>', `
#ifdef USE_NORMALMAP
vec3 nS = texture2D(tSandN, vWXZ / 16.0).xyz * 2.0 - 1.0;
vec3 nG = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
vec3 nM = texture2D(tMudN, vWXZ / 3.5).xyz * 2.0 - 1.0;
vec3 mapN = normalize(nS * wS.x + nG * wS.y + nM * wS.z);
mapN.xy *= normalScale;
normal = normalize( tbn * mapN );
#endif`);
    };
  } else mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.sandDetail, roughness: 0.96, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Nilo: reflexo + transparência pela profundidade (água barrenta: some depressa, mas o raso e quem nada aparecem)
  const water = makeWater({
    width: 300, height: 1300, x: 150, z: 0, y: WATER_Y, normals: tex.waterNormals, waterColor: 0x14605f, shallowColor: 0x4d6a44,
    clarity: 0.85, foam: 0.35, box: [0, -650, 300, 650], res: [192, 832],
    depthAt: (x, z) => WATER_Y - terrainHeight(x, z),
  });
  scene.add(water);

  // Lago sagrado e canais: água simples refletindo o céu
  const calmWater = new THREE.MeshStandardMaterial({ color: 0x1f6f72, roughness: 0.06, metalness: 0.25, normalMap: tex.waterNormals, normalScale: new THREE.Vector2(0.25, 0.25) });
  calmWater.normalMap = tex.waterNormals.clone();
  calmWater.normalMap.repeat.set(4, 4); stillWater(calmWater, { scale: 0.35, strength: 0.3 }); // (as ondinhas se mexendo por cima)
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(LAKE.x1 - LAKE.x0, LAKE.z1 - LAKE.z0), calmWater);
  lake.rotation.x = -Math.PI / 2;
  lake.position.set((LAKE.x0 + LAKE.x1) / 2, LAKE.y, (LAKE.z0 + LAKE.z1) / 2);
  lake.receiveShadow = true;
  scene.add(lake);

  // canais de irrigação na margem leste: um paralelo ao rio e os transversais que levam a água às roças. Como os de
  // verdade, correm entre diques de terra batida (a água fica abaixo das margens, com a beira molhada e escura), e a
  // água é a do Nilo: barrenta, esverdeada, com ondinhas e o céu refletido (antes era uma faixa azul lisa no chão)
  const canalWater = new THREE.MeshStandardMaterial({ color: 0x1d3a2e, roughness: 0.05, metalness: 0, envMapIntensity: 0.55, normalMap: tex.waterNormals.clone(), normalScale: new THREE.Vector2(0.35, 0.35) });
  canalWater.normalMap.repeat.set(2, 2); canalWater.userData.keepEnv = true; stillWater(canalWater, { scale: 1.1, strength: 0.85 });
  const dikeMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.sandDetail, roughness: 0.97, metalness: 0 });
  const canalGeos = [], dikeGeos = [];
  const path = (pts) => pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; let tx = q.x - o.x, tz = q.z - o.z; const l = Math.hypot(tx, tz) || 1; return { ...p, nx: -tz / l, nz: tx / l }; });
  const ribbon = (P, prof, colors) => { // faixa ao longo do caminho com um perfil transversal [deslocamento, altura acima do chão]
    const verts = [], cols = [], uvs = [], idx = [], n = prof.length;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      for (let j = 0; j < n; j++) { const [o, hh] = prof[j], x = p.x + p.nx * o, z = p.z + p.nz * o; verts.push(x, p.base + hh, z); cols.push(...colors[j]); uvs.push(x / 4, z / 4); }
      if (i < P.length - 1) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const canal = (pts, w) => {
    // nível de cada trecho: o chão mais alto entre as duas beiras (a água nunca fica enterrada no terreno)
    const P = path(pts).map((p) => ({ ...p, base: Math.max(terrainHeight(p.x + p.nx * (w / 2 + 0.9), p.z + p.nz * (w / 2 + 0.9)), terrainHeight(p.x - p.nx * (w / 2 + 0.9), p.z - p.nz * (w / 2 + 0.9)), terrainHeight(p.x, p.z)) }));
    const h = w / 2, dry = [0.2, 0.13, 0.075], top = [0.24, 0.16, 0.09], wet = [0.07, 0.05, 0.035]; // (cores lineares: terra batida, crista seca e a beira molhada)
    canalGeos.push(ribbon(P, [[h + 0.05, 0.1], [-h - 0.05, 0.1]], [[1, 1, 1], [1, 1, 1]])); /* (do lado + para o -: a face fica para cima) */
    // os dois diques: pé de fora (no chão), crista, e a parede de dentro descendo até a água (molhada, mais escura)
    dikeGeos.push(ribbon(P, [[h + 1.3, -0.15], [h + 0.55, 0.36], [h + 0.2, 0.4], [h, 0.05]], [dry, top, top, wet]));
    dikeGeos.push(ribbon(P, [[-h, 0.05], [-h - 0.2, 0.4], [-h - 0.55, 0.36], [-h - 1.3, -0.15]], [wet, top, top, dry]));
  };
  const main = []; for (let z = -300; z <= 300; z += 3) main.push({ x: riverX(z) + 53, z });
  canal(main, 2.2);
  for (let z = -270; z <= 270; z += 68) { const pts = []; for (let d = 55.5; d <= 140; d += 3) pts.push({ x: riverX(z) + d, z }); canal(pts, 1.4); }
  const canals = new THREE.Mesh(mergeGeometries(canalGeos), canalWater); canals.receiveShadow = true; scene.add(canals);
  const dikes = new THREE.Mesh(mergeGeometries(dikeGeos), dikeMat); dikes.receiveShadow = true; dikes.castShadow = true; scene.add(dikes);

  return { terrain: mesh, water, calmWater };
}

// ----------------------------------------------------------------------------
// Vegetação instanciada
// ----------------------------------------------------------------------------

function palmGeometry(H = 8, bend = 0.9, N = 13) {
  const trunk = new THREE.CylinderGeometry(0.17, 0.3, H, 8, 8, true);
  trunk.translate(0, H / 2, 0);
  const tp = trunk.attributes.position;
  for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) + bend * (y / H) ** 2); }
  trunk.computeVertexNormals();
  const top = new THREE.Vector3(bend, H, 0);
  const fronds = [];
  for (let i = 0; i < N; i++) {
    const f = new THREE.PlaneGeometry(1.1, 4.2, 1, 6);
    f.translate(0, 2.1, 0);
    const fp = f.attributes.position;
    for (let j = 0; j < fp.count; j++) {
      const y = fp.getY(j); const t = y / 4.2;
      fp.setZ(j, -t * t * 2.2 * (1 + (i % 3) * 0.2));
      fp.setX(j, fp.getX(j) * (1 - t * 0.3));
    }
    f.rotateX(Math.PI / 2 - (i < 4 ? 0.9 : 0.35));
    f.rotateY((i / N) * Math.PI * 2 + (i % 2) * 0.2);
    f.translate(top.x, top.y, top.z);
    fronds.push(f);
  }
  // cachos de tâmaras
  const dates = new THREE.SphereGeometry(0.35, 6, 5); dates.scale(1, 1.4, 1); dates.translate(top.x, top.y - 0.6, top.z + 0.2);
  const crown = mergeGeometries(fronds);
  return { trunk, crown, dates };
}

function papyrusGeometry() {
  const parts = [];
  const colors = [];
  const pushColored = (g, c) => {
    g = g.index ? g.toNonIndexed() : g;
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const stalkC = new THREE.Color().setRGB(0.3, 0.45, 0.16, THREE.SRGBColorSpace);
  const umbC = new THREE.Color().setRGB(0.55, 0.66, 0.25, THREE.SRGBColorSpace);
  for (let i = 0; i < 7; i++) {
    const h = 2.2 + Math.random() * 1.6;
    const a = (i / 7) * Math.PI * 2, r = 0.25 + Math.random() * 0.25;
    const tilt = 0.08 + Math.random() * 0.12;
    const s = new THREE.CylinderGeometry(0.025, 0.04, h, 3);
    s.translate(0, h / 2, 0); s.rotateZ(Math.cos(a) * tilt); s.rotateX(Math.sin(a) * tilt);
    s.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    pushColored(s, stalkC);
    const u = new THREE.ConeGeometry(0.32, 0.45, 7, 1, true);
    u.rotateX(Math.PI);
    u.translate(0, h + 0.15, 0); u.rotateZ(Math.cos(a) * tilt); u.rotateX(Math.sin(a) * tilt);
    u.translate(Math.cos(a) * r, 0, Math.sin(a) * r);
    pushColored(u, umbC);
  }
  return mergeGeometries(parts);
}

// papiro de verdade: hastes finas que se abrem em leque e, na ponta, a cabeleira de fios caindo para os lados
function papyrusFine() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = mulberry(5);
  x.fillStyle = '#5f7a34'; x.fillRect(0, S - 12, 12, 12); // (canto cheio: a cor das hastes)
  for (let i = 0; i < 120; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 3.0, L = S * (0.42 + 0.16 * R()) * (1 - 0.12 * Math.abs(a + Math.PI / 2)), g = 95 + R() * 75; x.strokeStyle = `rgb(${g * 0.95 | 0},${g * 1.15 | 0},${g * 0.45 | 0})`; x.lineWidth = 1.6 + R(); x.beginPath(); x.moveTo(S / 2, S * 0.62); const mx = S / 2 + Math.cos(a) * L * 0.7, my = S * 0.62 + Math.sin(a) * L * 0.8; x.quadraticCurveTo(mx, my, S / 2 + Math.cos(a) * L * 1.02, S * 0.62 + Math.sin(a) * L + Math.abs(Math.cos(a)) * L * 0.35); x.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const parts = [], add = (g, stem, m) => { g = g.index ? g.toNonIndexed() : g; if (stem) g.attributes.uv.array.forEach((v, i, a) => (a[i] = 0.02)); g.applyMatrix4(m); parts.push(g); };
  for (let i = 0; i < 11; i++) { const h = 1.9 + R() * 1.9, a = R() * 6.3, r = 0.1 + R() * 0.4, t = 0.05 + R() * 0.2, M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(Math.sin(a) * t, 0, -Math.cos(a) * t)).setPosition(Math.cos(a) * r, 0, Math.sin(a) * r), w = 0.62 + R() * 0.3;
    add(new THREE.CylinderGeometry(0.012, 0.024, h, 4, 1, true).translate(0, h / 2, 0), true, M);
    for (let k = 0; k < 3; k++) add(new THREE.PlaneGeometry(w, w).translate(0, w * 0.11, 0).rotateY(k * Math.PI / 3 + i).translate(0, h, 0), false, M); }
  const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8, color: 0xf2f0c8 });
  return { geo: mergeGeometries(parts), mat, depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.3 }) };
}
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function buildVegetation(scene, tex, exclusions, extra = {}) {
  const dummy = new THREE.Object3D();
  const isExcluded = (x, z) => exclusions.some((e) => x > e[0] && x < e[1] && z > e[2] && z < e[3]);

  // --- palmeiras
  const palmPts = [];
  const tryPalm = (x, z, s) => {
    const h = terrainHeight(x, z);
    if (h < 0.5 || isExcluded(x, z) || blocked(x, z, h, 1.2)) return;
    for (const p of palmPts) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 9) return;
    palmPts.push({ x, z, y: h, s: s || rr(0.75, 1.25) });
  };
  for (let z = -350; z < 350; z += rr(5, 10)) tryPalm(riverX(z) - rr(46, 75), z);
  for (let z = -350; z < 350; z += rr(6, 12)) tryPalm(riverX(z) + rr(44, 52), z);
  for (let i = 0; i < 70; i++) { const z = rr(-330, 330); tryPalm(riverX(z) + rr(56, 150), z); }
  for (let x = 24; x < 100; x += 11) { tryPalm(x, 14); tryPalm(x, -14); }
  for (let i = 0; i < 90; i++) tryPalm(rr(-140, 80), rr(-260, 260));
  // jardim do palácio
  for (let x = 30; x < 52; x += 6) { tryPalm(x, -110 + rr(-1, 1), 0.85); tryPalm(x, -155 + rr(-1, 1), 0.85); }
  // oásis perto da esfinge
  for (let i = 0; i < 8; i++) tryPalm(-150 + rr(-8, 8), 70 + rr(-8, 8));

  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.bark, roughness: 0.95 });
  const frondMat = new THREE.MeshStandardMaterial({ map: tex.frond, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75, color: 0xd8d890 });
  const datesMat = new THREE.MeshStandardMaterial({ color: 0x9a4a18, roughness: 0.7 });
  const frondDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex.frond, alphaTest: 0.45 });
  const kit = plantKit({ frondMat, bark: tex.bark }); if (tex.avenue) kit.syc = sycamoreFine(tex.avenue.plants.bark);
  // palmeiras: três feitios (alta e esguia, média, baixa e curvada), cada uma inclinada e girada do seu jeito, com a
  // copa num tom próprio (antes eram todas a mesma árvore, em fila)
  const kinds = [palmGeometry(9.5, 1.3, 15), palmGeometry(8, 0.9, 13), palmGeometry(6.2, 0.55, 11)];
  const byKind = [[], [], []], avenue = { palms: [], grove: [], pots: [] }, inAv = (p) => tex.avenue && p.x > 8 && p.x < 112 && Math.abs(p.z) < 17, inPot = (p) => !!tex.avenue; // (piloto de realismo: as da avenida são as de avenida.js)
  palmPts.forEach((p) => { const k = Math.floor(rand() * 3); (inAv(p) ? avenue.palms : tex.avenue ? avenue.grove : byKind[k]).push({ x: p.x, y: p.y - 0.1, z: p.z, s: p.s, ry: rand() * Math.PI * 2, rx: rr(-0.06, 0.06), rz: rr(-0.06, 0.06) }); addCircle(p.x, p.z, 0.35 * p.s, -10, p.y + 8); });
  kinds.forEach((g, k) => { if (!byKind[k].length) return;
    plantInstances(scene, g.trunk, trunkMat, byKind[k]);
    plantInstances(scene, g.crown, frondMat, byKind[k], { depth: frondDepth, tint: () => [0.14 + rand() * 0.05, 0.3 + rand() * 0.25, 0.75 + rand() * 0.2] });
    plantInstances(scene, g.dates, datesMat, byKind[k].filter(() => rand() < 0.6));
  });
  // palmeiras-dum (o tronco que se divide), em grupos: no oásis da Esfinge, na margem leste e no jardim do palácio
  { const pts = [];
    for (const [x, z] of extra.doums || []) { const h = terrainHeight(x, z); if (h < 0.3 || blocked(x, z, h, 0.8)) continue; pts.push({ x, y: h - 0.1, z, s: rr(0.85, 1.15), ry: rand() * 6 }); addCircle(x, z, 0.3, -10, h + 6); }
    if (pts.length) { plantInstances(scene, kit.doum.wood, kit.doum.woodMat, pts); plantInstances(scene, kit.doum.fans, kit.doum.fanMat, pts, { depth: frondDepth }); } }
  // sicômoros (jardins do palácio e do templo, praças)
  { const pts = [];
    for (const [x, z, y0] of extra.sycamores || []) { const h = y0 ?? terrainHeight(x, z); pts.push({ x, y: h - 0.05, z, s: rr(0.9, 1.15), ry: rand() * 6 }); addCircle(x, z, 0.55, -10, h + 5); }
    if (pts.length) { plantInstances(scene, kit.syc.wood, kit.syc.woodMat, pts); plantInstances(scene, kit.syc.leaves, kit.syc.leafMat, pts, { depth: kit.syc.leafDepth, tint: () => [0.27 + rand() * 0.04, 0.3 + rand() * 0.15, 0.75 + rand() * 0.2] }); } }

  // --- papiros nas margens
  const papPts = [];
  for (let i = 0; i < 6000 && papPts.length < 800; i++) {
    const z = rr(-360, 360);
    const side = rand() < 0.5 ? -1 : 1;
    const x = riverX(z) + side * rr(34, 47);
    const h = terrainHeight(x, z);
    if (h < -0.9 || h > 0.5 || isExcluded(x, z)) continue;
    if (side < 0 && z > 22 && z < 66) continue; // cais
    if (side < 0 && Math.abs(z) < 10) continue;  // escadaria do templo
    papPts.push({ x, z, y: h });
  }
  const fine = tex.avenue ? papyrusFine() : null; // (gráfico alto: o papiro com a cabeleira de fios, no lugar do cone)
  const papMat = fine ? fine.mat : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const pap = new THREE.InstancedMesh(fine ? fine.geo : papyrusGeometry(), papMat, papPts.length); if (fine) pap.customDepthMaterial = fine.depth;
  papPts.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.setScalar(rr(0.7, 1.3));
    dummy.updateMatrix(); pap.setMatrixAt(i, dummy.matrix);
  });
  pap.castShadow = true; pap.receiveShadow = true; scene.add(pap);

  // --- trigo e cevada na margem leste
  const wheatG = (() => {
    const a = new THREE.PlaneGeometry(1.1, 1.0); a.translate(0, 0.5, 0);
    const b = a.clone(); b.rotateY(Math.PI / 2);
    const c = a.clone(); c.rotateY(Math.PI / 4);
    return mergeGeometries([a, b, c]);
  })();
  const wheatMat = new THREE.MeshStandardMaterial({ map: tex.wheat, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 });
  const wheatPts = [];
  for (let i = 0; i < 30000 && wheatPts.length < 9000; i++) {
    const z = rr(-300, 300), d = rr(56, 140);
    if (Math.abs(((z + 270) % 68) - 0) < 2.5) continue;
    const x = riverX(z) + d;
    if (isExcluded(x, z)) continue;
    const plot = Math.floor((z + 1000) / 34) + Math.floor(d / 30) * 7;
    if (plot % 5 === 0) continue; // terra em pousio
    wheatPts.push({ x, z, plot, ripe: ((plot * 2654435761) >>> 0) % 3 === 0 });
  }
  const wheat = new THREE.InstancedMesh(wheatG, wheatMat, wheatPts.length);
  const green = new THREE.Color(0x7fa33a), gold = new THREE.Color(0xffffff);
  wheatPts.forEach((p, i) => {
    dummy.position.set(p.x, terrainHeight(p.x, p.z) - 0.05, p.z); dummy.rotation.set(0, rand() * 3, 0);
    dummy.scale.set(rr(0.8, 1.3), rr(0.7, 1.2), rr(0.8, 1.3)); dummy.updateMatrix();
    wheat.setMatrixAt(i, dummy.matrix); wheat.setColorAt(i, p.ripe ? gold : green);
  });
  wheat.receiveShadow = true; scene.add(wheat);
  wheat.userData.pts = wheatPts; // (as estações, estacoes.js, fazem o trigo brotar, crescer, amarelar e ser ceifado)

  // --- pedras e arbustos do deserto
  const rockG = new THREE.IcosahedronGeometry(1, 2);
  { // pedras irregulares
    const p = rockG.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 0.75 + fbm(v.x * 1.7 + 5, v.y * 1.7 + v.z * 1.3, 3) * 0.55; p.setXYZ(i, v.x * k, v.y * k * 0.8, v.z * k); }
    rockG.computeVertexNormals();
  }
  const rockMat = tex.pbr
    ? new THREE.MeshStandardMaterial({ map: tex.pbr.rock_boulder_dry.map, normalMap: tex.pbr.rock_boulder_dry.normalMap, roughnessMap: tex.pbr.rock_boulder_dry.roughnessMap, color: 0xf0d2a8, roughness: 1 })
    : new THREE.MeshStandardMaterial({ color: 0xb89a70, roughness: 1, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockG, rockMat, 380);
  for (let i = 0; i < 380; i++) {
    let x, z;
    if (rand() < 0.6) { x = rr(-360, -180); z = rr(-360, 360); } else { z = rr(-360, 360); x = riverX(z) + rr(170, 260); }
    const s = rr(0.3, 1.8);
    dummy.position.set(x, terrainHeight(x, z) - s * 0.3, z); dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(s, s * rr(0.5, 0.9), s * rr(0.8, 1.3)); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);

  // --- moitas (beira do rio, jardins, ruas) e palmeirinhas em vasos
  const bushPts = [];
  const tryBush = (x, z, s) => {
    const h = terrainHeight(x, z);
    if (h < 0.15 || isExcluded(x, z) || blocked(x, z, h, 0.6)) return;
    bushPts.push({ x, z, y: h, s: s || rr(0.6, 1.4) });
  };
  for (let i = 0; i < 800; i++) { const z = rr(-360, 360); tryBush(riverX(z) + (rand() < 0.5 ? -1 : 1) * rr(44, 70), z); }
  for (let i = 0; i < 260; i++) tryBush(rr(-140, 85), rr(-260, 260), rr(0.5, 1.0));
  for (let i = 0; i < 40; i++) tryBush(-150 + rr(-12, 12), 70 + rr(-12, 12)); // oásis
  // moitas de três espécies, de raminhos com folhas de verdade (antes um cartão de borrões com tampa chata, que de
  // longe virava caixa verde): folhagem comum, uma florida (nos jardins) e a tamargueira de folha miúda (no deserto)
  for (const [x, z, y0, s] of extra.shrubs || []) bushPts.push({ x, z, y: y0 ?? terrainHeight(x, z), s: s || rr(0.6, 1.0), garden: true });
  { const sp = [[], [], []];
    bushPts.forEach((p) => { const k = p.garden ? (rand() < 0.5 ? 1 : 0) : rand() < 0.35 ? 2 : rand() < 0.15 ? 1 : 0; sp[k].push({ x: p.x, y: p.y - 0.08, z: p.z, s: p.s, sy: p.s * rr(0.75, 1.15), ry: rand() * 6 }); });
    sp.forEach((pts, k) => { if (pts.length) plantInstances(scene, kit.shrub.geo, kit.shrub.mats[k], pts, { depth: kit.shrub.depth[k], tint: () => [0.25, 0.1 + rand() * 0.2, 0.8 + rand() * 0.2] }); }); }

  // palmeirinhas em vasos de terracota (avenida, pátio do templo, jardim do palácio)
  const potPts = [];
  for (let x = 28.5; x < 105; x += 9) for (const z of [-9, 9]) potPts.push([x, z, 1.15]);
  for (let x = -9.5; x >= -36; x -= 5) for (const z of [-12.6, 12.6]) potPts.push([x, z, 1.2]);
  for (let x = 28; x <= 50; x += 4.5) potPts.push([x, -126, 1.0]);
  const potPts2 = potPts.filter(([x, z, y]) => !blocked(x, z, y, 0.4));
  // palmeirinhas de vaso: as folhas novas saem da terra do vaso (antes a copa grande encolhida ficava torta e enterrada)
  for (const p of extra.pots || []) if (!blocked(p[0], p[1], p[2], 0.4)) potPts2.push(p);
  const potList = potPts2.map(([x, z, y]) => ({ x, y, z, s: 1, ry: rand() * 6 }));
  avenue.pots = potList.filter(inPot); const potOld = potList.filter((p) => !inPot(p));
  plantInstances(scene, kit.pot.geo, kit.pot.mat, potOld);
  plantInstances(scene, kit.pot.plant, kit.pot.plantMat, potOld.map((p) => ({ ...p, s: rr(0.85, 1.2) })), { depth: frondDepth });
  potList.forEach((p) => addCircle(p.x, p.z, 0.4, -5, p.y + 1.5));

  return { palms: palmPts, wheat, avenue };
}

// Montanhas e escarpas distantes no horizonte (silhuetas enevoadas, deixam o vale do Nilo aberto)
export function buildHorizon(scene, tex) {
  const R = 1250, SEG = 360, ROWS = 6;
  const geo = new THREE.CylinderGeometry(R, R, 1, SEG, ROWS, true);
  const p = geo.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + 0.5; // 0 embaixo, 1 em cima
    const a = Math.atan2(z, x);
    const valley = smoothstep(0.15, 0.55, Math.abs(Math.cos(a))); // o Nilo corre de norte a sul (eixo z)
    const ridge = 1 - Math.abs(2 * fbm(Math.cos(a) * 3 + 5, Math.sin(a) * 3 + 5, 4) - 1);
    const top = 25 + valley * (70 + ridge * 150) + fbm(a * 20, 3, 2) * 20;
    const k = 1 - y * 0.18;
    p.setXYZ(i, x * k, -6 + y * top, z * k);
    const shade = 0.75 + y * 0.35;
    colors[i * 3] = 0.86 * shade; colors[i * 3 + 1] = 0.66 * shade; colors[i * 3 + 2] = 0.48 * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, side: THREE.DoubleSide });
  if (tex.pbr) { mat.map = tex.pbr.rock_boulder_dry.map.clone(); mat.map.repeat.set(60, 2); mat.map.needsUpdate = true; }
  // névoa atmosférica própria: quanto mais baixo, mais "apagado" na cor do céu
  const U = { uHaze: { value: new THREE.Color(0xe8cfa2) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHaze;\nvarying float vH;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat hz = 0.55 + 0.35 * (1.0 - smoothstep(0.0, 160.0, vH));\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, hz);');
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.haze = U.uHaze;
  scene.add(mesh);
  return mesh;
}
