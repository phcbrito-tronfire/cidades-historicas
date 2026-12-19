// Materiais do gráfico alto, comuns às cidades (vieram de Mênfis):
//  - layerMaterial: três fotos misturadas pela altura, guiadas por uma máscara (parede de barro, reboco caído, areia no chão);
//  - bakedMaterial: superfície com a cor e o relevo prontos (gerados fora do jogo) e o grão da foto da pedra por cima, de perto;
//  - wornPaint: tinta gasta, com a pedra aparecendo onde ela caiu.
import * as THREE from 'three';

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

// Superfície com a cor e o relevo prontos (w x h metros por volta) e, de perto, o grão da foto da pedra por cima
export function bakedMaterial({ d, n }, [w, h], [mu, mv], stone, { grain = 1, rough = 0.95, relief = 1, gloss = 0 } = {}) {
  d.repeat.set(w, h); n.repeat.set(w, h); // (w, h: voltas por unidade de uv; mu, mv: metros por unidade de uv)
  const m = new THREE.MeshStandardMaterial({ map: d, normalMap: n, roughness: rough, metalness: 0, envMapIntensity: 0.8 }), r2 = (v) => +v.toFixed(2);
  // (os números vão como valores, e não escritos no programa: assim todas as superfícies prontas usam um programa só, e a
  // cidade abre mais depressa; com eles no texto, cada material era compilado à parte, ~0,5 s cada)
  const U = { tD: { value: stone.d }, tDn: { value: stone.n }, uBkK: { value: new THREE.Vector2(+(mu / w).toFixed(4), +(mv / h).toFixed(4)) }, uBk: { value: new THREE.Vector4(r2(0.6 * grain), r2(gloss), r2(relief), r2(0.55 * grain)) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD, tDn; uniform vec2 uBkK; uniform vec4 uBk;\nfloat bkAO;')
      .replace('#include <map_fragment>', `#include <map_fragment>
vec2 bkM = vMapUv * uBkK / 1.9;
vec4 bkN = texture2D( tDn, bkM );
diffuseColor.rgb *= mix( vec3( 1.0 ), texture2D( tD, bkM ).rgb / max( textureLod( tD, vec2( 0.5 ), 20.0 ).rgb, vec3( 0.02 ) ), uBk.x );
vec3 bkB = texture2D( normalMap, vNormalMapUv ).xyz; bkAO = bkB.z;
diffuseColor.rgb *= mix( vec3( 0.66, 0.57, 0.50 ), vec3( 1.0 ), bkAO );`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor - uBk.y * smoothstep( 0.4, 0.8, bkN.z ), 0.2, 1.0 );`)
      .replace('#include <normal_fragment_maps>', `vec2 bkQ = ( bkB.xy * 2.0 - 1.0 ) * uBk.z + ( bkN.xy * 2.0 - 1.0 ) * uBk.w;
normal = normalize( tbn * normalize( vec3( bkQ, 1.0 ) ) );`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= bkAO * bkAO; reflectedLight.indirectSpecular *= bkAO * bkAO;\n#include <aomap_fragment>');
  };
  m.customProgramCacheKey = () => 'pronta';
  return m;
}

// Tinta gasta: no que é pintado liso (capitéis, cornijas, faixas), a pedra aparece onde a tinta caiu
export function wornPaint(m, stone, mask, amount = 0.5, flat = false) {
  const U = { tS: { value: stone.d }, tW: { value: mask }, uGasta: { value: new THREE.Vector2(+(amount - 0.05).toFixed(2), +(amount + 0.07).toFixed(2)) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tS, tW; uniform vec2 uGasta;')
      .replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 wp = cameraPosition + vFogRay; vec2 q = ${flat ? 'wp.xz' : 'vec2( wp.x * 0.8 + wp.z, wp.y )'};
vec3 st = texture2D( tS, q / 8.0 ).rgb;
float a = texture2D( tW, fract( q / vec2( 9.0, 5.0 ) ) * vec2( 1.0, 0.7 ) + vec2( 0.0, 0.25 ) ).g, b = texture2D( tW, fract( q.yx / vec2( 3.1, 1.9 ) ) * vec2( 1.0, 0.7 ) + vec2( 0.0, 0.25 ) ).g;
float keep = smoothstep( uGasta.x, uGasta.y, a * 0.6 + b * 0.4 + 0.02 );
diffuseColor.rgb = mix( st, diffuseColor.rgb * 0.82 + st * 0.12, keep * 0.9 ); }`);
  };
  const key = 'gasta' + flat; m.customProgramCacheKey = () => key; m.needsUpdate = true; return m;
}
