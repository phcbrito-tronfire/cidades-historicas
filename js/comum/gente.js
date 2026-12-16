// Gente de verdade (piloto, gráficos altos): corpo inteiro com pele fotografada, olhos, cílios e roupa de tecido simulado.
// Os modelos (assets/models/gente/*.glb) são gerados a partir do MakeHuman (domínio público, CC0) com os ossos do Mixamo,
// para usar as mesmas animações do resto do povo (comum/mixamo.js).
//  - pele: a luz entra um pouco na carne; a passagem da luz para a sombra fica avermelhada em vez de cinza
//  - saia: o pano acompanha a perna que o empurra (a da frente na frente, a de trás atrás), em vez de furar no passo
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ver } from './util.js';

const C = THREE.ShaderChunk, PEOPLE = {}, DIR = 'assets/models/gente/';
const texLoader = new THREE.TextureLoader();
const tile = (url, rep, srgb) => { const t = texLoader.load(ver(url)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

// ---------------- pele ----------------
function skinMaterial(mat) {
  mat.metalness = 0; mat.envMapIntensity = 0.9; mat.normalScale.set(1, 1);
  mat.onBeforeCompile = (s) => {
    const from = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;';
    const chunk = C.lights_physical_pars_fragment;
    if (!chunk.includes(from)) { console.warn('pele: o trecho do three.js mudou'); return; }
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk.replace(from,
      'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 skinW = vec3( 0.34, 0.13, 0.07 );\n\tvec3 skinL = saturate( ( vec3( dot( geometryNormal, directLight.direction ) ) + skinW ) / ( 1.0 + skinW ) );\n\tvec3 irradiance = dotNL * directLight.color;')
      .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'reflectedLight.directDiffuse += skinL * skinL * ( 1.0 + skinW ) * directLight.color * BRDF_Lambert( material.diffuseColor );'));
  };
  mat.customProgramCacheKey = () => 'pele';
}

// ---------------- pano que segue as pernas ----------------
const SKIRT = /* glsl */`
#ifdef USE_SKINNING
{
  vec4 bv = bindMatrix * vec4( position, 1.0 );
  mat4 mH = getBoneMatrix( SK_HIPS );
  // (o que não é perna — quadril e, nos vestidos, o tronco — segue os ossos normalmente)
  vec4 isLeg = vec4( equal( skinIndex, vec4( SK_LUP ) ) ) + vec4( equal( skinIndex, vec4( SK_RUP ) ) );
  float leg = dot( skinWeight, isLeg );
  vec4 wRest = skinWeight * ( 1.0 - isLeg );
  mat4 mRest = getBoneMatrix( skinIndex.x ) * wRest.x + getBoneMatrix( skinIndex.y ) * wRest.y + getBoneMatrix( skinIndex.z ) * wRest.z + getBoneMatrix( skinIndex.w ) * wRest.w;
  float kn = smoothstep( uKnee + 0.10, uKnee - 0.16, position.y ) * 0.75;
  mat4 mL = getBoneMatrix( SK_LUP ) * ( 1.0 - kn ) + getBoneMatrix( SK_LLEG ) * kn;
  mat4 mR = getBoneMatrix( SK_RUP ) * ( 1.0 - kn ) + getBoneMatrix( SK_RLEG ) * kn;
  vec3 pH = ( mH * bv ).xyz, pL = ( mL * bv ).xyz, pR = ( mR * bv ).xyz;
  vec3 out3 = normalize( ( mH * vec4( position.x, 0.0, position.z, 0.0 ) ).xyz + vec3( 0.0, 1e-4, 0.0 ) );
  float wl = smoothstep( -1.0, 1.0, position.x / 0.15 + ( dot( pL - pH, out3 ) - dot( pR - pH, out3 ) ) * 5.0 );
  mat4 mS = mRest + ( mR * ( 1.0 - wl ) + mL * wl ) * leg;
  #ifdef SK_POS
    transformed = ( bindMatrixInverse * ( mS * bv ) ).xyz;
  #else
    objectNormal = normalize( ( bindMatrixInverse * mS * bindMatrix * vec4( normal, 0.0 ) ).xyz );
  #endif
}
#endif
`;
export function skirtShader(mat, idx, knee) {
  mat.defines = { ...mat.defines, SK_HIPS: idx.Hips + '.0', SK_LUP: idx.LeftUpLeg + '.0', SK_RUP: idx.RightUpLeg + '.0', SK_LLEG: idx.LeftLeg + '.0', SK_RLEG: idx.RightLeg + '.0' };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = function (s, r) {
    if (prev) prev.call(this, s, r);
    s.uniforms.uKnee = { value: knee };
    s.vertexShader = s.vertexShader.replace('#include <common>', 'uniform float uKnee;\n#include <common>')
      .replace('#include <skinnormal_vertex>', SKIRT).replace('#include <skinning_vertex>', '#define SK_POS\n' + SKIRT);
  };
  mat.customProgramCacheKey = () => 'saia';
  return mat;
}

const LINEN = {};
export function clothMaterial(mat, pleats) {
  const k = pleats ? 'linho_pregas' : 'linho_liso', L = (LINEN[k] ||= { n: tile(`assets/textures/${k}/nor.jpg`, [1, 1]), d: tile(`assets/textures/${k}/diff.jpg`, [1, 1], true) });
  mat.map = L.d; mat.normalMap = L.n; mat.normalScale.set(0.9, 0.9); mat.side = THREE.DoubleSide; mat.metalness = 0; mat.roughness = 0.92; mat.envMapIntensity = 1;
}

export async function loadPeople(names) {
  const L = new GLTFLoader();
  await Promise.all(names.filter((n) => !PEOPLE[n]).map(async (n) => {
    const g = await L.loadAsync(ver(DIR + n + '.glb')), sc = g.scene; let sk = null;
    sc.traverse((o) => { if (o.isSkinnedMesh) sk = o.skeleton; });
    const idx = {}, pos = {}; sk.bones.forEach((b, i) => { const k = b.name.replace(/^mixamorig\d*:?/, ''); idx[k] = i; pos[k] = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); });
    sc.traverse((o) => {
      if (!o.isSkinnedMesh) return; const m = o.material; o.castShadow = !/Cilios|Sobrancelha|Olhos/.test(o.name); o.receiveShadow = true;
      if (m.map) m.map.anisotropy = 8;
      if (o.name === 'Pele') skinMaterial(m);
      if (/^Saia|^Cinto/.test(o.name)) { o.material = m.clone(); }
      if (/^Saia|^Linho|^Vestido|^Cinto/.test(o.name)) clothMaterial(o.material, /Pregas/.test(o.name));
      if (/^Saia/.test(o.name)) { skirtShader(o.material, idx, pos.LeftLeg.y); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); skirtShader(d, idx, pos.LeftLeg.y); o.customDepthMaterial = d; o.userData.depth = d; }
    });
    PEOPLE[n] = sc;
  }));
}
export const hasPerson = (n) => !!PEOPLE[n];
export function personModel(n) {
  const model = SkeletonUtils.clone(PEOPLE[n]);
  model.traverse((o) => { if (o.isSkinnedMesh && /^Saia/.test(o.name)) { let src = null; PEOPLE[n].traverse((q) => { if (q.name === o.name) src = q; }); o.customDepthMaterial = src.customDepthMaterial; } });
  return model;
}
