// Cena-piloto de realismo: a avenida das esfinges (só no gráfico alto). O chão deixa de ser um plano com foto repetida:
// cada laje tem altura, inclinação, quinas comidas e rachaduras próprias; a areia entra por cima das bordas, com ondinhas
// de vento, pegadas e marcas de roda. O relevo vem pronto de assets/piloto/chao (gerado uma vez, fora do jogo) e as fotos
// de pedra, terra e areia são do Poly Haven (domínio público).
import * as THREE from 'three';
import { clay as clayTex } from '../comum/gente_objetos.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ver, fbm, mulberry32 } from '../comum/util.js';
import { clothMaterial } from '../comum/gente.js';

const DIR = 'assets/piloto/', loader = new THREE.TextureLoader();
const load = (f, { srgb = false, rep = true } = {}) => loader.loadAsync(ver(DIR + f)).then((t) => { if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

// Três materiais fotografados num só, misturados pela altura (a areia enche os vãos antes de cobrir a pedra).
// máscara: R = quanto aparece do material de baixo, G = tom, B = sombra nos vãos. As fotos guardam a altura no azul.
export function layerMaterial({ mask, normal, A, B, C, sA, sB, sC, relief = 1, detail = [1, 1, 1], fade = false, edge = false, pre = '' }) {
  const mat = new THREE.MeshStandardMaterial({ map: A.d, normalMap: normal, roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  const U = { tMask: { value: mask }, tAn: { value: A.n }, tB: { value: B.d }, tBn: { value: B.n }, tC: { value: C.d }, tCn: { value: C.n } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tanU;\nattribute vec2 metros;\nvarying vec3 vTanU;\nvarying vec2 vM;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTanU = normalize( normalMatrix * tanU );\nvM = metros;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tMask, tAn, tB, tBn, tC, tCn;
varying vec3 vTanU; varying vec2 vM;
vec3 lyN; float lyAO, lyR;
vec3 unp( vec3 t ) { vec2 n = t.xy * 2.0 - 1.0; return vec3( n, sqrt( max( 0.05, 1.0 - dot( n, n ) ) ) ); }
// duas escalas da mesma foto, trocadas por manchas: a repetição some
vec4 two( sampler2D t, vec2 p, float k ) { return mix( texture2D( t, p ), texture2D( t, p.yx * 0.61 + 0.37 ), k ); }`)
      .replace('#include <map_fragment>', `
vec4 mk = texture2D( tMask, vMapUv );
float k2 = smoothstep( 0.35, 0.65, texture2D( tB, vM * 0.043 ).g + ( mk.g - 0.5 ) * 0.3 );
vec2 pA = vM / ${sA.toFixed(3)}, pB = vM / ${sB.toFixed(3)}, pC = vM / ${sC.toFixed(3)};
vec3 nA = texture2D( tAn, pA ).xyz, nB = two( tBn, pB, k2 ).xyz, nC = two( tCn, pC, k2 ).xyz;
float wA = clamp( ( mk.r - 0.5 ) * 3.2 + ( nA.z - 0.5 ) * 1.1 + 0.5, 0.0, 1.0 );
float wC = clamp( ( mk.g - 0.5 ) * 3.0 + ( nC.z - nB.z ) * 1.0 + 0.5, 0.0, 1.0 );
vec3 cA = texture2D( map, pA ).rgb, cB = two( tB, pB, k2 ).rgb, cC = two( tC, pC, k2 ).rgb;
cA *= 0.62 + 0.76 * mk.g;
LY_PRE
${edge ? 'wA = max( wA, smoothstep( 0.42, 0.10, vTopo + texture2D( tMask, vec2( vM.x * 0.21, 0.5 ) ).g * 0.9 - 0.30 + nB.z * 0.12 ) );' : ''}
vec3 ly = mix( mix( cB, cC, wC ), cA, wA );
diffuseColor.rgb *= ly * mix( vec3( 0.62, 0.52, 0.44 ), vec3( 1.0 ), mk.b );
lyAO = mk.b;
lyN = mix( mix( unp( nB ) * vec3( ${detail[1].toFixed(2)}, ${detail[1].toFixed(2)}, 1.0 ), unp( nC ) * vec3( ${detail[2].toFixed(2)}, ${detail[2].toFixed(2)}, 1.0 ), wC ), unp( nA ) * vec3( ${detail[0].toFixed(2)}, ${detail[0].toFixed(2)}, 1.0 ), wA );
lyR = mix( 0.98, 0.80 - 0.25 * smoothstep( 0.45, 0.8, nA.z ), wA );
${fade ? 'if ( vFade < 0.02 + 0.9 * mix( nB.z, nC.z, wC ) ) discard;' : ''}`)
      .replace('LY_PRE', pre)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lyR;')
      .replace('#include <normal_fragment_maps>', `
vec3 mN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; mN.xy *= ${relief.toFixed(2)};
vec3 T0 = normalize( vTanU - normal * dot( vTanU, normal ) ), B0 = cross( T0, normal );
vec3 nn = normalize( vec3( mN.xy + lyN.xy, mN.z * lyN.z ) );
normal = normalize( T0 * nn.x + B0 * nn.y * LY_V + normal * nn.z );`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= lyAO * lyAO; reflectedLight.indirectSpecular *= lyAO * lyAO;');
    s.fragmentShader = s.fragmentShader.replace('LY_V', fade ? '1.0' : '-1.0');
    if (edge) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float topo;\nvarying float vTopo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTopo = topo;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTopo;'); }
    if (fade) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;'); }
  };
  mat.customProgramCacheKey = () => 'camadas' + (fade ? 'F' : '') + (edge ? 'E' : '') + pre + [sA, sB, sC, relief, ...detail].join();
  return mat;
}

const X0 = 36, X1 = 110.6, Z0 = -16, Z1 = 16, NX = 497, NZ = 214, TOP = 1.15;
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// fotos e relevo, pedidos antes de a cidade ser montada (a laje antiga só baixa se tudo isto chegou)
export async function loadAvenue() {
  const [normal, mask, pd, pn, td, tn, ad, an, H] = await Promise.all([load('chao/normal.jpg', { rep: false }), load('chao/mascara.jpg', { rep: false }), load('pedra/diff.jpg', { srgb: true }), load('pedra/nor.jpg'), load('terra/diff.jpg', { srgb: true }), load('terra/nor.jpg'), load('areia/diff.jpg', { srgb: true }), load('areia/nor.jpg'),
    fetch(ver(DIR + 'chao/altura.bin')).then((r) => { if (!r.ok) throw new Error('altura.bin'); return r.arrayBuffer(); }).then((b) => new Uint16Array(b))]);
  return { normal, mask, H, stone: { d: pd, n: pn }, earth: { d: td, n: tn }, sand: { d: ad, n: an } };
}

// altura do chão novo em qualquer ponto (fora dele, a do terreno): é por ela que as pessoas pisam e que as coisas se apoiam
export function avenueHeight(A, groundAt) {
  return (x, z) => {
    const g = groundAt(x, z), az = Math.abs(z); if (x < X0 + 1 || x > X1 - 1 || az > 15.5 || az < 4.5) return g;
    const fx = (x - X0) / (X1 - X0) * NX - 0.5, fz = (z - Z0) / (Z1 - Z0) * NZ - 0.5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, h = (a, b) => A.H[b * NX + a] / 65535 * 0.6 - 0.2;
    const hh = (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v, side = ss(4.6, 6.6, az);
    return Math.max(g, (TOP + hh) * (1 - side) + (g + 0.165 + hh) * side);
  };
}

export function buildAvenue(scene, A, groundAt) {
  const geo = new THREE.BufferGeometry(), n = NX * NZ, P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 3), U = new Float32Array(n * 2), M = new Float32Array(n * 2), F = new Float32Array(n), I = [];
  const hAt = (i, j) => A.H[j * NX + i] / 65535 * 0.6 - 0.2;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, u = (i + 0.5) / NX, v = (j + 0.5) / NZ, x = X0 + u * (X1 - X0), z = Z0 + v * (Z1 - Z0), az = Math.abs(z), h = hAt(i, j);
    // na avenida a altura parte do topo das lajes; dos lados acompanha o terreno
    const side = ss(4.6, 6.6, az); P[k * 3] = x; P[k * 3 + 1] = (TOP + h) * (1 - side) + (groundAt(x, z) + 0.035 + h + 0.13) * side; P[k * 3 + 2] = z;
    N[k * 3 + 1] = 1; T[k * 3] = 1; U[k * 2] = u; U[k * 2 + 1] = 1 - v; M[k * 2] = x; M[k * 2 + 1] = z;
    F[k] = Math.min(ss(X0, X0 + 5, x), ss(16, 13.2, az), az > 5 ? ss(X1, X1 - 4, x) : 1) * 1.02;
  }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; I.push(a, c, b, b, c, d); }
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['tanU', T, 3], ['uv', U, 2], ['metros', M, 2], ['fade', F, 1]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s));
  geo.setIndex(I); geo.computeBoundingSphere();
  const mat = layerMaterial({ mask: A.mask, normal: A.normal, A: A.stone, B: A.earth, C: A.sand, sA: 2.2, sB: 2.4, sC: 2.1, relief: 1.25, detail: [0.8, 0.8, 0.55], fade: true });
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.name = 'avenida'; scene.add(mesh);
  return mesh;
}

// ---------------- as casas de adobe da beira da avenida ----------------
// Parede com barriga, quinas gastas e topo irregular; tijolo cru onde o reboco caiu; vãos com espessura de verdade.
const R = mulberry32(77), rr = (a, b) => a + (b - a) * R();

export async function loadHouses() {
  const [normal, mask, td, tn, bd, bn, cd, cn, kd, kn, cfg, stones, basket] = await Promise.all([load('casa/normal.jpg', { rep: false }), load('casa/mascara.jpg', { rep: false }), load('tijolo/diff.jpg', { srgb: true }), load('tijolo/nor.jpg'), load('reboco/diff.jpg', { srgb: true }), load('reboco/nor.jpg'), load('cal/diff.jpg', { srgb: true }), load('cal/nor.jpg'), load('barro/diff.jpg', { srgb: true }), load('barro/nor.jpg'),
    fetch(ver(DIR + 'casa/casas.json')).then((r) => r.json()), gltf('pedras'), gltf('cesto')]);
  return { normal, mask, cfg, brick: { d: td, n: tn }, plaster: { d: bd, n: bn }, lime: { d: cd, n: cn }, clay: { d: kd, n: kn }, stones, basket };
}
const gltf = (n) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ver(DIR + `objetos/${n}.glb`)).then((g) => g.scene);

// tronco: roliço torto, com a ponta cortada
function logGeo(r, len, seg = 10) {
  const g = new THREE.CylinderGeometry(r * 0.92, r * 1.05, len, seg, 5), p = g.attributes.position, s = R() * 50;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + (fbm(Math.cos(a) * 1.5 + s, y * 2 + Math.sin(a) * 1.5, 2) - 0.5) * 0.35; p.setX(i, p.getX(i) * k + Math.sin(y * 1.7 + s) * r * 0.25); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}

export function buildHouses(scene, A, { planks, ground, addBox }) {
  const { WM, HM, n: rows, casas } = A.cfg, group = new THREE.Group(); group.name = 'casas-avenida'; scene.add(group);
  const wall = layerMaterial({ mask: A.mask, normal: A.normal, A: A.brick, B: A.plaster, C: A.lime, sA: 1.7, sB: 1.9, sC: 1.6, relief: 1.3, detail: [0.7, 1, 0.8] });
  const wood = new THREE.MeshStandardMaterial({ map: planks.map, normalMap: planks.normalMap, color: 0xffe2c0, roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0806, roughness: 1 });
  const strips = [], woods = [];
  const put = (list, g, x, y, z, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1))); list.push(g); };
  casas.forEach((c, ci) => {
    const FW = c.x1 - c.x0, D = c.z1 - c.z0, per = 2 * (FW + D), RAD = 0.16, base = c.y0 ? ground(c.x0, c.z0) + c.y0 : ground((c.x0 + c.x1) / 2, c.z0) - 0.12;
    // perímetro com as quinas arredondadas: ponto, direção ao longo da parede (T) e para fora (N)
    const sides = [[c.x1, c.z0, -1, 0, 0, -1, FW], [c.x0, c.z0, 0, 1, -1, 0, D], [c.x0, c.z1, 1, 0, 0, 1, FW], [c.x1, c.z1, 0, -1, 1, 0, D]];
    const at = (u) => { u = ((u % per) + per) % per; let i = 0; while (u > sides[i][6]) { u -= sides[i][6]; i++; } const [ox, oz, tx, tz, nx, nz, L] = sides[i]; let x = ox + tx * u, z = oz + tz * u, N = [nx, nz], T = [tx, tz];
      const e = Math.min(u, L - u); if (e < RAD) { const a = (1 - e / RAD) * Math.PI / 4 * (u < L / 2 ? -1 : 1), co = Math.cos(a), si = Math.sin(a); N = [nx * co + tx * si, nz * co + tz * si]; T = [tx * co - nx * si, tz * co - nz * si]; const k = RAD * (1 - co) * 1.2; x -= nx * k + (u < L / 2 ? -1 : 1) * tx * 0; z -= nz * k; }
      return { x, z, N, T }; };
    const bulge = (u, y) => (fbm(u * 0.35 + ci * 9, y * 0.5 + 3, 2) - 0.5) * 0.16 - y * 0.028 - 0.05 * Math.exp(-y / 0.25) * fbm(u * 0.8, ci, 2);
    const topY = (u) => c.h + (fbm(u * 0.5 + ci * 31, 7, 3) - 0.5) * 0.34;
    const ops = [...c.doors.map((o) => ({ ...o, y: -0.2, h: o.h + 0.2, door: true })), ...c.windows].map((o) => ({ ...o, a: o.u - o.w / 2, b: o.u + o.w / 2, lo: o.y, hi: o.y + o.h }));
    const lines = (max, step, extra) => { const s = [...extra]; const n = Math.ceil(max / step); for (let i = 0; i <= n; i++) { const v = i / n * max; if (extra.every((e) => Math.abs(e - v) > step * 0.35)) s.push(v); } return s.sort((a, b) => a - b); };
    const cu = [0, RAD / 2, RAD, FW - RAD, FW - RAD / 2, FW, FW + RAD / 2, FW + RAD, FW + D - RAD, FW + D - RAD / 2, FW + D, FW + D + RAD, 2 * FW + D - RAD, 2 * FW + D, 2 * FW + D + RAD, per - RAD, per - RAD / 2, per];
    const us = lines(per, 0.2, [...new Set([...cu, ...ops.flatMap((o) => [o.a, o.b])])]), ys = lines(c.h, 0.2, [...new Set([0, c.h, ...ops.flatMap((o) => [Math.max(0.001, o.lo), o.hi])])]);
    if (per > WM) { us.push(2 * FW + D + 1e-4); us.sort((a, b) => a - b); } const turn = (u) => (per > WM && u > 2 * FW + D + 5e-5 ? u - FW : u); // (casa mais comprida que a foto: o último lado repete o pedaço dos fundos, com a emenda na quina)
    const P = [], U = [], M = [], T = [], I = [];
    const vert = (u, y, off = 0, uvU = u, uvY = y) => { const q = at(u), b = bulge(u, y) + off; P.push(q.x + q.N[0] * b, base + y, q.z + q.N[1] * b); U.push(turn(uvU) / WM, 1 - (ci + 1 - Math.min(0.995, Math.max(0.005, uvY / HM))) / rows); M.push(uvU + ci * 3.3, uvY); T.push(q.T[0], 0, q.T[1]); return P.length / 3 - 1; };
    const grid = us.map((u) => ys.map((y) => vert(u, y === c.h ? topY(u) : y)));
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const mu = (us[i] + us[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2; if (ops.some((o) => mu > o.a && mu < o.b && my > o.lo && my < o.hi)) continue; const a = grid[i][j], b = grid[i + 1][j], d = grid[i][j + 1], e = grid[i + 1][j + 1]; I.push(a, b, d, b, e, d); }
    // alto do muro: borda comida, 30 cm de espessura, e a volta por dentro
    const cap = [0, 0.05, 0.26, 0.32, 0.34].map((o, k) => us.map((u) => vert(u, topY(u) + [0, 0.035, 0.03, -0.03, -0.6][k], -o, u, topY(u) + o * 0.9 + (k === 4 ? 0.3 : 0))));
    for (let k = 0; k < 4; k++) for (let i = 0; i < us.length - 1; i++) { const a = cap[k][i], b = cap[k][i + 1], d = cap[k + 1][i], e = cap[k + 1][i + 1]; I.push(a, b, d, b, e, d); }
    // vãos: as quatro faces de dentro, com a quina abaulada
    for (const o of ops) { const prof = [0, 0.03, 0.1, 0.34], edge = [];
      for (let k = 0; k <= 8; k++) edge.push([o.a, o.lo + (o.hi - o.lo) * k / 8, -1, 0]); for (let k = 0; k <= 5; k++) edge.push([o.a + (o.b - o.a) * k / 5, o.hi, 0, 1]); for (let k = 8; k >= 0; k--) edge.push([o.b, o.lo + (o.hi - o.lo) * k / 8, 1, 0]); if (!o.door) for (let k = 5; k >= 0; k--) edge.push([o.a + (o.b - o.a) * k / 5, o.lo, 0, -1]);
      const ring = edge.map(([u, y, du, dy]) => prof.map((d, k) => { const s = k === 1 ? 0.012 : k >= 2 ? 0.03 : 0; return vert(u - du * s, Math.max(0, y) - dy * s, -d, u + du * d, Math.max(0, y) + dy * d); }));
      for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < 3; k++) { const a = ring[i][k], b = ring[i + 1][k], d = ring[i][k + 1], e = ring[i + 1][k + 1]; I.push(a, b, d, b, e, d); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('metros', new THREE.Float32BufferAttribute(M, 2)); g.setAttribute('tanU', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); g.computeVertexNormals(); strips.push(g);
    // terraço (chão de barro, abaixo da beirada)
    const rf = new THREE.Mesh(new THREE.PlaneGeometry(FW - 0.5, D - 0.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: A.plaster.d, roughness: 1 })); rf.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 4)); rf.position.set((c.x0 + c.x1) / 2, base + c.h - 0.55, (c.z0 + c.z1) / 2); rf.receiveShadow = true; rf.castShadow = true; group.add(rf);
    // vigas de palmeira saindo da parede, cada uma com a sua grossura e sobra
    for (let i = 0; i < Math.floor(FW / 1.05); i++) { const u = 0.55 + i * 1.05 + rr(-0.05, 0.05), q = at(u), L = rr(0.75, 1.0); put(woods, logGeo(rr(0.06, 0.09), L), q.x + q.N[0] * (L / 2 - 0.42), base + c.beam + rr(-0.03, 0.03), q.z + q.N[1] * (L / 2 - 0.42), Math.PI / 2 + rr(-0.04, 0.04), rr(-0.05, 0.05), 0); }
    for (const o of ops) { const q = at(o.u), ry = Math.atan2(q.N[0], q.N[1]), w = o.b - o.a, hh = o.hi - Math.max(0, o.lo);
      const L = (g, lx, ly, off, rz = 0) => put(woods, g, q.x + q.T[0] * lx + q.N[0] * (off + bulge(o.u, ly)), base + ly, q.z + q.T[1] * lx + q.N[1] * (off + bulge(o.u, ly)), 0, ry, rz);
      L(logGeo(o.door ? 0.085 : 0.05, w + (o.door ? 0.55 : 0.3), 10), 0, o.hi + (o.door ? 0.05 : 0.03), -0.015, Math.PI / 2 + rr(-0.02, 0.02)); // verga
      const back = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.1, hh + 0.2), dark); back.position.set(q.x - q.N[0] * 0.36, base + Math.max(0, o.lo) + hh / 2, q.z - q.N[1] * 0.36); back.rotation.y = ry; group.add(back);
      if (o.door) { // folha de tábuas desiguais, com travessas e uma fresta de um lado
        let x = -w / 2 + 0.03; while (x < w / 2 - 0.05) { const pw = Math.min(rr(0.13, 0.21), w / 2 - 0.03 - x), b = new THREE.BoxGeometry(pw - 0.008, o.hi - 0.06 - rr(0, 0.03), 0.045); const uv = b.attributes.uv, ox = R(); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1.4 + ox, uv.getX(i) * 0.12 + ox * 3); L(b, x + pw / 2, (o.hi - 0.04) / 2, -0.2 + rr(-0.006, 0.006)); x += pw; }
        for (const y of [0.45, 1.45]) { const b = new THREE.BoxGeometry(w - 0.12, 0.11, 0.035); const uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.8, uv.getY(i) * 0.1 + 0.3); L(b, 0, y, -0.165, rr(-0.015, 0.015)); }
      } else for (let i = 0; i < 4; i++) L(logGeo(rr(0.016, 0.024), hh + 0.05, 7), -w / 2 + w * (i + 0.5) / 4 + rr(-0.015, 0.015), (o.lo + o.hi) / 2, -0.13, rr(-0.03, 0.03));
    }
    addBox((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, FW, D, -5, base + c.h);
  });
  const W = new THREE.Mesh(mergeGeometries(strips), wall); W.castShadow = W.receiveShadow = true; W.name = 'paredes'; wall.side = THREE.DoubleSide; wall.shadowSide = THREE.DoubleSide; group.add(W);
  for (const g of woods) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  const Wd = new THREE.Mesh(mergeGeometries(woods), wood); Wd.castShadow = Wd.receiveShadow = true; group.add(Wd);
  props(group, A, { wood, ground, casas, addBox });
  return group;
}

// jarro egípcio: feito à mão, um pouco torto, barro queimado com manchas e pó embaixo
function jarGeo(h, r, neck) {
  const pts = [[0.02, 0], [0.30, 0.03], [0.62, 0.18], [0.90, 0.42], [1, 0.60], [0.86, 0.78], [0.50, 0.89], [neck, 0.93], [neck * 1.02, 0.965], [neck * 1.28, 0.99], [neck * 1.2, 1.0], [neck * 0.9, 0.985], [neck * 0.8, 0.9]].map(([x, y]) => new THREE.Vector2(x * r, y * h));
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(34), 30), p = g.attributes.position, s = R() * 40, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (fbm(x * 4 + s, y * 4 + z * 4, 2) - 0.5) * 0.07 + 0.004 * Math.sin(y * 160); p.setX(i, x * k + (y / h) ** 2 * 0.012); p.setZ(i, z * k);
    const soot = Math.max(0, fbm(x * 1.6 + s, y * 1.6 + z * 1.6 + 9, 2) - 0.5) * 1.3, dust = Math.max(0, 1 - y / (h * 0.32)) ** 1.5 * 0.7, c = [1 - soot, 1 - soot, 1 - soot].map((v, q) => v * (1 - dust) + [1.05, 1.3, 1.35][q] * dust); col.set(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * r / 0.9, uv.getY(i) * h / 0.9); return g;
}

function props(group, A, { wood, ground, casas, addBox }) {
  const clay = new THREE.MeshStandardMaterial({ map: A.clay.d, normalMap: A.clay.n, vertexColors: true, roughness: 0.9 }); const add = (m, x, z, y = 0) => { m.position.set(x, ground(x, z) + y, z); m.castShadow = m.receiveShadow = true; m.traverse?.((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); group.add(m); return m; };
  for (const [x, z, h, r, n, lean] of [[70.1, 10.45, 0.78, 0.25, 0.42, 0.05], [69.55, 10.2, 0.62, 0.23, 0.5, 0], [69.75, 10.62, 0.5, 0.19, 0.5, 0], [77.3, 10.8, 0.72, 0.24, 0.4, -0.06], [88.0, 10.35, 0.85, 0.27, 0.42, 0.07], [88.6, 10.45, 0.6, 0.22, 0.55, 0], [82.6, 10.5, 0.55, 0.2, 0.5, 0.04]]) { const j = add(new THREE.Mesh(jarGeo(h, r, n), clay), x, z, -0.03); j.rotation.set(lean, R() * 6, lean * 0.6); addBox(x, z, r * 1.6, r * 1.6, -1, 1 + h); }
  // um jarro quebrado no chão, com os cacos em volta
  const sh = []; for (let i = 0; i < 26; i++) { const g = new THREE.CylinderGeometry(0.17, 0.15, rr(0.04, 0.11), 4, 1, true, 0, rr(0.2, 0.6)).toNonIndexed(), a = R() * 6.3, d = rr(0, 0.75) ** 1.3; g.rotateX(Math.PI / 2 + rr(-0.35, 0.35)); g.rotateY(R() * 6.3); const x = 74.6 + Math.cos(a) * d, z = 9.9 + Math.sin(a) * d * 0.7; g.translate(x, ground(x, z) - 0.12, z); sh.push(g); }
  const S = new THREE.Mesh(mergeGeometries(sh), new THREE.MeshStandardMaterial({ map: A.clay.d, roughness: 0.95, side: THREE.DoubleSide })); S.castShadow = S.receiveShadow = true; group.add(S);
  for (const [x, z, s, ry] of [[84.3, 10.2, 1, 0.4], [71.9, 10.35, 0.85, 2.1]]) { const b = A.basket.clone(); const bb = new THREE.Box3().setFromObject(b), k = 0.46 * s / (bb.max.y - bb.min.y); b.scale.multiplyScalar(k); b.rotation.y = ry; add(b, x, z, -bb.min.y * k - 0.02); }
  // banco de barro encostado na parede (mastaba), com as quinas comidas
  { const g = new THREE.BoxGeometry(2.5, 0.46, 0.52, 18, 4, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), q = v.clone().clamp(new THREE.Vector3(-1.17, -0.3, -0.18), new THREE.Vector3(1.17, 0.15, 0.18)), d = v.clone().sub(q); if (d.lengthSq() > 1e-6) v.copy(q).add(d.normalize().multiplyScalar(0.08)); v.y += (fbm(v.x * 1.3 + 4, v.z * 2, 2) - 0.5) * 0.09 * (v.y > 0 ? 1 : 0); v.z += (fbm(v.x * 1.1, v.y * 2 + 5, 2) - 0.5) * 0.07; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 0.5, (p.getY(i) + p.getZ(i)) * 0.5); const m = add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: A.plaster.d, roughness: 1 })), 79.3, 10.98, 0.2); addBox(79.3, 10.98, 2.5, 0.55, -1, m.position.y + 0.23); }
  // toldo de linho remendado na frente da porta da casa grande: pano frouxo entre a parede e duas estacas
  { const c = casas[2], x0 = c.x1 - 9.6, x1 = c.x1 - 6.2, zw = c.z0 - 0.02, zp = c.z0 - 2.1, gy = ground(84, 10), nx = 34, nz = 22, P = [], U = [], I = [];
    const corner = [[x1, 2.95, zw], [x0, 2.9, zw], [x1 + 0.1, 2.22, zp], [x0 - 0.1, 2.3, zp]];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, L = (k) => (corner[0][k] * (1 - u) + corner[1][k] * u) * (1 - v) + (corner[2][k] * (1 - u) + corner[3][k] * u) * v, sag = 0.30 * Math.sin(Math.PI * u) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05))) + (v > 0.9 ? (v - 0.9) * 1.6 * Math.sin(Math.PI * u) : 0), w = 0.02 * Math.sin(u * 23 + v * 5) * v + 0.035 * Math.sin(u * 9 + 2) * v + 0.02 * Math.sin(v * 14 + u * 3);
      P.push(L(0), gy + L(1) - sag + w, L(2) + 0.14 * Math.sin(Math.PI * u) * v); U.push(u * 3.4, v * 2.1); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1; I.push(a, d, b, b, d, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 1 }); clothMaterial(m, false); const t = new THREE.Mesh(g, m); t.castShadow = t.receiveShadow = true; group.add(t);
    for (const k of [2, 3]) { const [x, y, z] = corner[k], p = new THREE.Mesh(logGeo(0.045, y + 0.45), wood); p.position.set(x, gy + y / 2 - 0.1, z); p.rotation.z = (k === 2 ? 1 : -1) * 0.03; p.castShadow = true; group.add(p); addBox(x, z, 0.15, 0.15, -1, 4); } }
  // pedras soltas: miúdas por toda a beira, maiores encostadas nos pedestais e no pé das paredes
  const kinds = []; A.stones.updateMatrixWorld(true); A.stones.traverse((o) => { if (o.isMesh) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = o.geometry.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : a.getZ(i); g.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); } g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); /* (o arquivo vem compactado em inteiros; para mudar de escala precisa de número com vírgula) */ g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), s = g.boundingBox.getSize(new THREE.Vector3()); g.translate(-c.x, -g.boundingBox.min.y, -c.z); g.scale(1 / s.x, 1 / s.x, 1 / s.x); kinds.push([g, o.material]); } });
  const spots = []; const at = (x, z, s) => { if (x > 108 || x < 38 || (Math.abs(z) > 10.9 && z > 0 && x > 65.5 && x < 93.5)) return; for (let k = -1; k < 8; k++) if (Math.abs(x - (33 + 9 * k)) < 0.75 && Math.abs(Math.abs(z) - 6.2) < 1.5) return; spots.push([x, z, s]); };
  for (let i = 0; i < 620; i++) { const sd = R() < 0.5 ? -1 : 1, z = sd * (R() < 0.35 ? rr(4.0, 5.2) : rr(5, 14)); at(rr(40, 106), z, 0.02 + 0.07 * R() ** 3); }
  for (let i = 0; i < 90; i++) at(33 + 9 * Math.floor(rr(0, 8)) + (R() < 0.5 ? -1 : 1) * rr(0.8, 1.2), (R() < 0.5 ? -1 : 1) * rr(4.7, 7.8), 0.03 + 0.13 * R() ** 2);
  for (let i = 0; i < 120; i++) at(rr(66, 93), 10.95 - Math.abs(rr(0, 0.7)) ** 1.3, 0.02 + 0.11 * R() ** 2);
  for (let i = 0; i < 60; i++) at(rr(50, 104), rr(-3.6, 3.6), 0.012 + 0.02 * R());
  const by = kinds.map(() => []); spots.forEach((p, i) => by[i % kinds.length].push(p)); const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color();
  by.forEach((l, k) => { const m = new THREE.InstancedMesh(kinds[k][0], kinds[k][1], l.length); l.forEach(([x, z, s], i) => { Q.setFromEuler(new THREE.Euler(rr(-0.3, 0.3), R() * 6.3, rr(-0.3, 0.3))); const y = (Math.abs(z) < 4.6 ? TOP + 0.0 : ground(x, z) + 0.004) - s * 0.2; m.setMatrixAt(i, M4.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(s, s * rr(0.8, 1.1), s))); m.setColorAt(i, col.setRGB(1.25, 1.02, 0.78).multiplyScalar(rr(0.75, 1.15))); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); group.add(m); });
}

// ---------------- tamareiras, vasos e pedestais ----------------
export async function loadPlants() {
  const [leaf, bd, bn, pn, pm] = await Promise.all([load('planta/folha.webp', { srgb: true, rep: false }), load('casca/diff.jpg', { srgb: true }), load('casca/nor.jpg'), load('pedestal/normal.jpg', { rep: false }), load('pedestal/mascara.jpg', { rep: false })]);
  return { leaf, bark: { d: bd, n: bn }, pedN: pn, pedM: pm };
}
// folha com luz atravessando: contra o sol ela acende, em vez de ficar preta
function leafMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.7, vertexColors: true, envMapIntensity: 0.45, color: 0xfff6d8 });
  m.onBeforeCompile = (s) => { const c = THREE.ShaderChunk.lights_physical_pars_fragment, from = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'; if (!c.includes(from)) return;
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', c.replace(from, from + '\nreflectedLight.directDiffuse += saturate( - dot( geometryNormal, directLight.direction ) ) * directLight.color * vec3( 0.75, 0.8, 0.3 ) * BRDF_Lambert( material.diffuseColor );'))
      .replace('#include <alphatest_fragment>', 'diffuseColor.a *= 1.0 + 0.35 * max( 0.0, 0.5 * log2( max( dot( dFdx( vMapUv * vec2( 512.0, 2048.0 ) ), dFdx( vMapUv * vec2( 512.0, 2048.0 ) ) ), 1.0 ) ) );\n#include <alphatest_fragment>'); };
  m.customProgramCacheKey = () => 'folha'; return m;
}
// uma folha: nervura em arco, folíolos em V, caindo na ponta. el = inclinação na base (90° = para cima)
function frond(len, width, el, az, drop, twist, color, at, n = 11) {
  const P = [], U = [], C = [], I = []; let x = 0, y = 0, a = el; const ca = Math.cos(az), sa = Math.sin(az);
  for (let i = 0; i <= n; i++) { const t = i / n, w = width * 0.5, tw = twist * t, up = [-Math.sin(a), Math.cos(a)];
    for (const s of [-1, 0, 1]) { const lift = Math.abs(s) * w * 0.42 * (1 - t * 0.6), sx = s * w * Math.cos(tw), sy = s * w * Math.sin(tw) + lift, r = x + up[0] * sy, h = y + up[1] * sy; P.push(at[0] + r * ca - sx * sa, at[1] + h, at[2] + r * sa + sx * ca); U.push(0.5 + s * 0.5, t); const k = 0.8 + 0.35 * t; C.push(color[0] * k, color[1] * k, color[2] * k); }
    x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; a -= drop * (0.35 + t) / n * Math.max(0.25, Math.cos(a)) * 1.6; }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const q = i * 3 + s; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function datePalm(H, bend, low = false) { // low: as de longe da avenida, com a mesma silhueta e um quinto dos triângulos
  const top = [bend, H, 0], leaves = [], N = low ? 44 : 58, phi = 2.39996, wide = low ? 1.25 : 1;
  for (let i = 0; i < N; i++) { const t = i / (N - 1), el = 1.45 - 1.75 * t ** 0.85 + rr(-0.1, 0.1), c = t > 0.93 ? [1.5, 1.15, 0.6] : [rr(0.85, 1.1), rr(0.9, 1.1), rr(0.8, 1.05)]; leaves.push(frond(rr(3.1, 3.9) * (t < 0.1 ? 0.75 : 1), rr(0.85, 1.05) * wide, el, i * phi + rr(-0.15, 0.15), 1.1 + t * 0.5, rr(-0.8, 0.8), c, [top[0] + Math.cos(i * phi) * 0.12, top[1] + 0.25 - t * 0.45, Math.sin(i * phi) * 0.12], low ? 6 : 11)); }
  for (let i = 0; i < (low ? 9 : 15); i++) leaves.push(frond(rr(2.2, 3.1), rr(0.6, 0.8) * wide, rr(-1.25, -0.8), i * phi * 1.7, rr(0.5, 0.9), rr(-1.2, 1.2), [rr(1.9, 2.4), rr(1.15, 1.4), rr(0.9, 1.1)], [top[0] + Math.cos(i * phi * 1.7) * 0.18, top[1] - rr(0.2, 0.6), Math.sin(i * phi * 1.7) * 0.18], low ? 5 : 11)); // as secas, penduradas
  // tronco com as bases das folhas velhas em espiral
  const g = new THREE.CylinderGeometry(1, 1, H + 0.3, low ? 10 : 26, Math.round(H * (low ? 5 : 15)), true), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + H / 2, a = Math.atan2(p.getZ(i), p.getX(i)), t = Math.max(0, y / H), row = y / (low ? 0.4 : 0.145), q = ((a / (2 * Math.PI)) * 7 + (Math.floor(row) % 2) * 0.5 + 100) % 1 - 0.5, f = row - Math.floor(row), scale = Math.max(0, 1 - (Math.abs(q) * 1.9) ** 2) * f ** 1.4, r = 0.20 + 0.10 * Math.exp(-y / 0.35) + 0.035 * t + 0.05 * Math.exp(-(1 - t) * H / 0.5) + scale * (0.03 + 0.025 * t) + (fbm(a * 2 + 9, y * 1.2, 2) - 0.5) * 0.03;
    p.setXYZ(i, Math.cos(a) * r + bend * t * t, y - 0.15, Math.sin(a) * r); uv.setXY(i, uv.getX(i) * 2, y / 1.1); const k = (0.55 + 0.6 * scale) * (0.85 + 0.3 * fbm(a * 3, y * 2, 2)); col.set([k * 1.05, k, k * 0.95], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const fruit = []; for (let b = 0; b < 4; b++) { const a = b * 1.7 + 0.4; for (let i = 0; i < (low ? 12 : 70); i++) { const s = new THREE.IcosahedronGeometry(rr(0.02, 0.028) * (low ? 2.4 : 1), 0), d = rr(0, 1) ** 0.5; s.scale(1, 1.45, 1); s.translate(top[0] + Math.cos(a) * (0.5 + 0.12 * rr(-1, 1)), top[1] - 0.35 - d * 0.55, Math.sin(a) * (0.5 + 0.12 * rr(-1, 1)) + rr(-0.1, 0.1)); s.deleteAttribute('uv'); fruit.push(s); } }
  return { trunk: g, crown: mergeGeometries(leaves), fruit: mergeGeometries(fruit) };
}

export function buildPlants(scene, A, houses, { palms, grove, pots, pedestals, ground }) {
  const leaf = leafMaterial(A.leaf), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: A.leaf, alphaTest: 0.38 }), bark = new THREE.MeshStandardMaterial({ map: A.bark.d, normalMap: A.bark.n, vertexColors: true, roughness: 1 }), fruit = new THREE.MeshStandardMaterial({ color: 0x8a4a18, roughness: 0.45 }), g0 = new THREE.Group(); g0.name = 'plantas-avenida'; scene.add(g0);
  const add = (geo, mat, list, { dp, col } = {}) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(); list.forEach((p, i) => { m.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.ry, p.rz || 0)), new THREE.Vector3(p.s, p.s, p.s))); }); m.castShadow = m.receiveShadow = true; if (dp) m.customDepthMaterial = dp; m.computeBoundingSphere(); g0.add(m); };
  const kinds = [datePalm(8.6, 0.9), datePalm(7.2, 0.5), datePalm(5.6, 0.25)];
  kinds.forEach((k, i) => { const l = palms.filter((p, j) => j % 3 === i).map((p) => ({ ...p, y: p.y - 0.05 })); add(k.trunk, bark, l); add(k.crown, leaf, l, { dp: depth }); add(k.fruit, fruit, l.filter((p, j) => j % 2 === 0)); });
  // as da cidade e das margens: em quadras de 120 m, para a câmera descartar as que não vê
  const far = [datePalm(9.2, 1.1, true), datePalm(7.6, 0.7, true), datePalm(6, 0.4, true)], cells = new Map(); (grove || []).forEach((p, j) => { const k = Math.floor(p.x / 120) + ',' + Math.floor(p.z / 120) + ',' + (j % 3); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); });
  for (const [k, l] of cells) { const f = far[+k.split(',')[2]]; add(f.trunk, bark, l); add(f.crown, leaf, l, { dp: depth }); add(f.fruit, fruit, l.filter((p, j) => j % 2 === 0)); }
  // vasos: barro de verdade, terra dentro e uma tamareira nova
  const clay = new THREE.MeshStandardMaterial({ map: clayTex(), vertexColors: true, roughness: 0.92, side: THREE.DoubleSide }), young = []; for (let i = 0; i < 17; i++) { const t = i / 16; young.push(frond(rr(0.75, 1.15), rr(0.3, 0.4), 1.4 - t * 0.95, i * 2.4, 1.3, rr(-0.5, 0.5), t > 0.85 ? [1.6, 1.2, 0.6] : [1, 1, 0.95], [Math.cos(i * 2.4) * 0.05, 0.5, Math.sin(i * 2.4) * 0.05])); }
  const potG = jarGeo(0.62, 0.36, 0.86), soil = new THREE.CircleGeometry(0.29, 16).rotateX(-Math.PI / 2).translate(0, 0.53, 0), yg = mergeGeometries(young), pl = pots.map((p) => ({ ...p, y: ground(p.x, p.z) + 0.02, ry: R() * 6.3 })); // (já com a areia em volta do pé)
  add(potG, clay, pl); add(soil, new THREE.MeshStandardMaterial({ map: houses.brick.d, roughness: 1 }), pl); add(yg, leaf, pl.map((p) => ({ ...p, s: rr(0.85, 1.15) })), { dp: depth });
  // pedestais das esfinges: blocos de pedra gastos, quinas comidas, a faixa azul descascando
  const mat = layerMaterial({ mask: A.pedM, normal: A.pedN, A: A.stone, B: A.earth, C: houses.lime, sA: 2.1, sB: 2.2, sC: 1.2, relief: 1.2, detail: [0.8, 0.8, 0.5], pre: 'cC *= vec3( 0.10, 0.22, 0.52 );' });
  const geos = pedestals.map(({ x, y, z, ry }, n) => { const w = 3.0, d = 1.4, h = 1.0, per = 2 * (w + d), P = [], U = [], M = [], T = [], I = [], sides = [[-w / 2, d / 2, 1, 0, 0, 1, w], [w / 2, d / 2, 0, -1, 1, 0, d], [w / 2, -d / 2, -1, 0, 0, -1, w], [-w / 2, -d / 2, 0, 1, -1, 0, d]], shift = (n * 2.9) % per;
    const chip = (px, py, pz) => { const v = new THREE.Vector3(px, py, pz), e = 0.035 + 0.05 * Math.max(0, fbm(px * 2.3 + n * 7, pz * 2.3 + py * 2, 3) - 0.5) * 2, q = v.clone().clamp(new THREE.Vector3(-w / 2 + e, -9, -d / 2 + e), new THREE.Vector3(w / 2 - e, h - e, d / 2 - e)), o = v.clone().sub(q); if (o.lengthSq() > e * e) v.copy(q).addScaledVector(o.normalize(), e); return v; };
    const push = (v, u, yy, t, mx, my) => { P.push(v.x, v.y, v.z); U.push(u, yy / 1.1); M.push(mx, my); T.push(...t); return P.length / 3 - 1; }; let u0 = 0;
    for (const [ox, oz, tx, tz, nx, nz, L] of sides) { const cols = Math.round(L / 0.1), R0 = []; for (let i = 0; i <= cols; i++) { const c = []; for (let j = 0; j <= 11; j++) { const s = i / cols * L, yy = -0.12 + (h + 0.12) * j / 11, b = (fbm(s * 1.1 + u0 + n * 3, yy * 1.4, 2) - 0.5) * 0.025; c.push(push(chip(ox + tx * s + nx * b, yy, oz + tz * s + nz * b), ((u0 + s + shift) % per) / per, Math.max(0.01, yy), [tx, 0, tz], u0 + s + n * 1.7, yy)); } R0.push(c); }
      for (let i = 0; i < cols; i++) { const a0 = ((u0 + i / cols * L + shift) % per), a1 = ((u0 + (i + 1) / cols * L + shift) % per); if (a1 < a0) R0[i + 1].forEach((k) => (U[k * 2] = 1)); for (let j = 0; j < 11; j++) { const a = R0[i][j], b = R0[i + 1][j], c = R0[i][j + 1], e = R0[i + 1][j + 1]; I.push(a, b, c, b, e, c); } if (a1 < a0) R0[i + 1] = R0[i + 1].map((k, j) => push(new THREE.Vector3(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]), 0, U[k * 2 + 1] * 1.1, [tx, 0, tz], M[k * 2], M[k * 2 + 1])); }
      u0 += L; }
    const TP = []; for (let i = 0; i <= 30; i++) { const c = []; for (let j = 0; j <= 14; j++) c.push(push(chip(-w / 2 + w * i / 30, h + (fbm(i * 0.2 + n, j * 0.2, 2) - 0.5) * 0.02, -d / 2 + d * j / 14), 0.3, 0.6, [1, 0, 0], i * 0.1 + n, j * 0.1)); TP.push(c); } for (let i = 0; i < 30; i++) for (let j = 0; j < 14; j++) { const a = TP[i][j], b = TP[i + 1][j], c = TP[i][j + 1], e = TP[i + 1][j + 1]; I.push(a, c, b, b, c, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('metros', new THREE.Float32BufferAttribute(M, 2)); g.setAttribute('tanU', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); g.applyMatrix4(m); const t = g.attributes.tanU, v = new THREE.Vector3(); for (let i = 0; i < t.count; i++) { v.fromBufferAttribute(t, i).transformDirection(m); t.setXYZ(i, v.x, v.y, v.z); } return g; });
  if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; m.name = 'pedestais'; g0.add(m); }
}
