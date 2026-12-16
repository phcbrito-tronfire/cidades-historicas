// Cena-piloto de realismo: a avenida das esfinges (só no gráfico alto). O chão deixa de ser um plano com foto repetida:
// cada laje tem altura, inclinação, quinas comidas e rachaduras próprias; a areia entra por cima das bordas, com ondinhas
// de vento, pegadas e marcas de roda. O relevo vem pronto de assets/piloto/chao (gerado uma vez, fora do jogo) e as fotos
// de pedra, terra e areia são do Poly Haven (domínio público).
import * as THREE from 'three';
import { ver } from '../comum/util.js';

const DIR = 'assets/piloto/', loader = new THREE.TextureLoader();
const load = (f, { srgb = false, rep = true } = {}) => loader.loadAsync(ver(DIR + f)).then((t) => { if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; });

// Três materiais fotografados num só, misturados pela altura (a areia enche os vãos antes de cobrir a pedra).
// máscara: R = quanto aparece do material de baixo, G = tom, B = sombra nos vãos. As fotos guardam a altura no azul.
export function layerMaterial({ mask, normal, A, B, C, sA, sB, sC, relief = 1, detail = [1, 1, 1], fade = false, uv2 = '' }) {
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
vec3 ly = mix( mix( cB, cC, wC ), cA, wA );
LY_EXTRA
diffuseColor.rgb *= ly * mix( vec3( 0.62, 0.52, 0.44 ), vec3( 1.0 ), mk.b );
lyAO = mk.b;
lyN = mix( mix( unp( nB ) * vec3( ${detail[1].toFixed(2)}, ${detail[1].toFixed(2)}, 1.0 ), unp( nC ) * vec3( ${detail[2].toFixed(2)}, ${detail[2].toFixed(2)}, 1.0 ), wC ), unp( nA ) * vec3( ${detail[0].toFixed(2)}, ${detail[0].toFixed(2)}, 1.0 ), wA );
lyR = mix( 0.98, 0.80 - 0.25 * smoothstep( 0.45, 0.8, nA.z ), wA );
${fade ? 'if ( vFade < 0.02 + 0.9 * mix( nB.z, nC.z, wC ) ) discard;' : ''}`)
      .replace('LY_EXTRA', uv2)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = lyR;')
      .replace('#include <normal_fragment_maps>', `
vec3 mN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0; mN.xy *= ${relief.toFixed(2)};
vec3 T0 = normalize( vTanU - normal * dot( vTanU, normal ) ), B0 = cross( T0, normal );
vec3 nn = normalize( vec3( mN.xy + lyN.xy, mN.z * lyN.z ) );
normal = normalize( T0 * nn.x + B0 * nn.y * LY_V + normal * nn.z );`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= lyAO * lyAO; reflectedLight.indirectSpecular *= lyAO * lyAO;');
    s.fragmentShader = s.fragmentShader.replace('LY_V', fade ? '1.0' : '-1.0');
    if (fade) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fade;\nvarying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;'); }
  };
  mat.customProgramCacheKey = () => 'camadas' + (fade ? 'F' : '') + uv2.length + [sA, sB, sC, relief, ...detail].join();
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
