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
  // atrás, a panturrilha leva o pano todo, logo abaixo do joelho; na frente ele pende do joelho para baixo
  float back = smoothstep( 0.05, -0.05, position.z );
  float kn = mix( smoothstep( uKnee - 0.02, uKnee - 0.30, position.y ) * 0.55, smoothstep( uKnee + 0.10, uKnee - 0.10, position.y ), back );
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

// A penumbra (GTAO, post.js) desenha a cena com um material só, de normais: sem isto o pano ficava lá na pose padrão,
// longe do pano de verdade (sentado, por cima do colo; andando, atrás da perna), e escurecia a roupa em manchas pretas.
// Cada malha de pano leva os seus ossos e a altura do joelho nos vértices, e o material da penumbra usa a mesma regra.
export function skirtAttrs(g, idx, knee) {
  if (g.attributes.aoSk) return; const n = g.attributes.position.count, a = new Float32Array(n * 2), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a.set([knee, idx.Hips], i * 2); b.set([idx.LeftUpLeg, idx.RightUpLeg, idx.LeftLeg, idx.RightLeg], i * 4); }
  g.setAttribute('aoSk', new THREE.BufferAttribute(a, 2)); g.setAttribute('aoLeg', new THREE.BufferAttribute(b, 4));
}
export function skirtNormalMaterial(mat) {
  mat.defaultAttributeValues = { ...mat.defaultAttributeValues, aoSk: [0, 0], aoLeg: [0, 0, 0, 0] }; // (quem não é pano: 0 = como sempre)
  const prev = mat.onBeforeCompile, C = THREE.ShaderChunk;
  mat.onBeforeCompile = function (s, r) {
    if (prev) prev.call(this, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aoSk;\nattribute vec4 aoLeg;\n#define SK_HIPS aoSk.y\n#define SK_LUP aoLeg.x\n#define SK_RUP aoLeg.y\n#define SK_LLEG aoLeg.z\n#define SK_RLEG aoLeg.w\n#define uKnee aoSk.x')
      .replace('#include <skinnormal_vertex>', `if ( aoSk.x > 0.0 ) {${SKIRT}} else {\n${C.skinnormal_vertex}\n}`)
      .replace('#include <skinning_vertex>', `if ( aoSk.x > 0.0 ) {\n#define SK_POS\n${SKIRT}} else {\n${C.skinning_vertex}\n}`);
  };
  mat.customProgramCacheKey = () => 'normal-saia'; mat.needsUpdate = true; return mat;
}

// a pessoa inteira numa malha só, com a cor em cada ponto: um desenho em vez de quinze, para quem está longe (e para a sombra)
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); // (só faz sombra)
function farMesh(o, idx, knee) {
  const m = o.material; m.side = THREE.DoubleSide; m.vertexColors = true; m.metalness = 0; skirtShader(m, idx, knee); skirtAttrs(o.geometry, idx, knee); m.customProgramCacheKey = () => 'longe'; o.receiveShadow = true; o.castShadow = true; o.visible = false;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); skirtShader(d, idx, knee); o.customDepthMaterial = d;
}
const FAR_TINT = new Map();
// o tom de pele e de linho de cada um vai na própria cor dos pontos (uv.x diz o que é: pele, linho ou o resto)
function farGeometry(g, skin, linen) {
  const k = g.uuid + skin + '/' + linen; if (FAR_TINT.has(k)) return FAR_TINT.get(k);
  const n = new THREE.BufferGeometry(); for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere;
  const c = g.attributes.color.clone(), uv = g.attributes.uv, A = new THREE.Color(skin || 0xffffff), B = new THREE.Color(linen || 0xffffff);
  for (let i = 0; i < c.count; i++) { const t = uv.getX(i) < 0.25 ? A : uv.getX(i) < 0.5 ? B : null; if (t) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b); }
  n.setAttribute('color', c); FAR_TINT.set(k, n); return n;
}
// perto: as peças todas; a mais de 13 m: só a malha de longe. De 5 a 13 m ela continua ali, sem aparecer, fazendo a sombra de uma vez
export function personDetail(rig, d2, shadowR2) {
  const P = (rig.parts ||= (() => { const near = [], props = []; let far = null; rig.root.traverse((o) => { if (!o.isMesh) return; if (o.name === 'Longe') far = o; else if (o.isSkinnedMesh) near.push({ o, s: o.castShadow, hair: /Cilios|Sobrancelha/.test(o.name) }); else props.push(o); }); return { near, props, far, solid: far && far.material, state: '' }; })());
  if (!P.far) return; const full = d2 < 169, close = d2 < 25, sh = d2 < shadowR2, st = `${+full}${+close}${+sh}${+(d2 < 64)}`; if (st === P.state) return; P.state = st;
  for (const e of P.near) { e.o.visible = full && (!e.hair || d2 < 64); e.o.castShadow = close && e.s; }
  P.far.visible = !full || (sh && !close); P.far.material = full ? GHOST : P.solid; P.far.layers.set(full ? 2 : 0); // (só sombra: fora da camada 0, a da penumbra, onde ela aparecia em pé, parada, e manchava a roupa de verdade) P.far.castShadow = sh && !close;
  for (const o of P.props) if (o.material && !o.isSprite) o.castShadow = sh;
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
      if (!o.isSkinnedMesh) return; const m = o.material; if (o.name === 'Longe') { farMesh(o, idx, pos.LeftLeg.y); return; } o.castShadow = !/Cilios|Sobrancelha|Olhos/.test(o.name); o.receiveShadow = true;
      if (m.map) m.map.anisotropy = 8;
      if (o.name === 'Pele') skinMaterial(m);
      if (/^Saia|^Cinto/.test(o.name)) { o.material = m.clone(); }
      if ((/^Saia|^Linho|^Vestido|^Cinto/.test(o.name) && !/Couro|Leopardo/.test(m.name)) || m.name === 'PanoTouca') clothMaterial(o.material, /Pregas/.test(o.name));
      if (/^Saia/.test(o.name)) { skirtShader(o.material, idx, pos.LeftLeg.y); skirtAttrs(o.geometry, idx, pos.LeftLeg.y); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); skirtShader(d, idx, pos.LeftLeg.y); o.customDepthMaterial = d; o.userData.depth = d; }
    });
    PEOPLE[n] = sc;
  }));
  shareSkin();
}
export const hasPerson = (n) => !!PEOPLE[n];
// as fotos de relevo e brilho da pele são as mesmas para todos: só um arquivo as leva, e os outros as tomam emprestadas
function shareSkin() {
  const src = Object.values(PEOPLE).map((sc) => sc.getObjectByName('Pele')?.material).find((m) => m && m.normalMap); if (!src) return;
  for (const sc of Object.values(PEOPLE)) { const m = sc.getObjectByName('Pele')?.material; if (m && !m.normalMap) { m.normalMap = src.normalMap; m.roughnessMap = src.roughnessMap; m.metalnessMap = src.metalnessMap; m.roughness = src.roughness; m.needsUpdate = true; } }
}
// a mesma pessoa com outro tom de pele e de linho (o material é repartido entre os que têm o mesmo tom)
const TINTED = new Map();
function tinted(mat, color, key) {
  const k = mat.uuid + key; if (TINTED.has(k)) return TINTED.get(k);
  const m = mat.clone(); m.color.copy(mat.color).multiply(new THREE.Color(color)); m.defines = { ...mat.defines }; m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; TINTED.set(k, m); return m;
}
export function personModel(n, skin, linen) {
  const model = SkeletonUtils.clone(PEOPLE[n]);
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (o.name === 'Longe') { o.customDepthMaterial = PEOPLE[n].getObjectByName('Longe').customDepthMaterial; if (skin || linen) o.geometry = farGeometry(o.geometry, skin, linen); return; }
    if (/^Saia/.test(o.name)) o.customDepthMaterial = PEOPLE[n].getObjectByName(o.name)?.customDepthMaterial;
    if (skin && o.name === 'Pele') o.material = tinted(o.material, skin, skin);
    if (linen && o.material.name !== 'CintoCor' && o.material.name !== 'Leopardo' && /^Saia|^Cinto/.test(o.name)) o.material = tinted(o.material, linen, linen);
  });
  return model;
}
