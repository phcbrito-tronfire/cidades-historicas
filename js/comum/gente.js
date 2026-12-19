// Gente de verdade (piloto, gráficos altos): corpo inteiro com pele fotografada, olhos, cílios e roupa de tecido simulado.
// Os modelos (assets/models/gente/*.glb) são gerados a partir do MakeHuman (domínio público, CC0) com os ossos do Mixamo,
// para usar as mesmas animações do resto do povo (comum/mixamo.js).
//  - pele: a luz entra um pouco na carne; a passagem da luz para a sombra fica avermelhada em vez de cinza
//  - saia: o pano acompanha a perna que o empurra (a da frente na frente, a de trás atrás), em vez de furar no passo
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
// as mangas largas do quimono: cada ponto guarda quanto está abaixo do braço (_drop). O braço leva o alto da manga e o resto pende para
// baixo, para onde quer que ele vá; com o braço caído, o pano sobra para trás, em vez de virar uma tira fina
const SLEEVE = /* glsl */`
#ifdef USE_SKINNING
{
  mat4 mB = getBoneMatrix( skinIndex.x ) * skinWeight.x + getBoneMatrix( skinIndex.y ) * skinWeight.y + getBoneMatrix( skinIndex.z ) * skinWeight.z + getBoneMatrix( skinIndex.w ) * skinWeight.w;
  float sd = sign( position.x ), big = length( modelMatrix[ 0 ].xyz );
  float vert = smoothstep( 0.78, 0.99, -normalize( ( mB * bindMatrix * vec4( sd * 0.7071, -0.7071, 0.0, 0.0 ) ).xyz ).y );
  vec3 hang = normalize( vec3( 0.0, -1.0, 0.0 ) + normalize( mat3( modelMatrix ) * vec3( sd * 0.28, 0.0, -1.0 ) ) * 0.42 * vert );
  big *= 1.0 - 0.50 * vert * smoothstep( 0.17, 0.42, abs( position.x ) ); // (do lado do punho ele se junta e sobe um pouco)
  #ifdef SK_POS
    transformed = ( bindMatrixInverse * vec4( ( mB * bindMatrix * vec4( position.x, position.y + _drop, position.z, 1.0 ) ).xyz + hang * _drop * big, 1.0 ) ).xyz;
  #else
    vec3 nW = normalize( ( mB * bindMatrix * vec4( normal, 0.0 ) ).xyz ); nW = normalize( mix( nW, nW - hang * dot( nW, hang ) + vec3( 1e-4 ), smoothstep( 0.0, 0.06, _drop ) * 0.85 ) );
    objectNormal = normalize( ( bindMatrixInverse * vec4( nW, 0.0 ) ).xyz );
  #endif
}
#endif
`;
// (rest: a regra dos pontos que não pendem — a comum, ou a da saia na malha de longe)
function sleeveShader(mat, rest = false) {
  const prev = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (s, r) {
    if (prev) prev.call(this, s, r); const v = s.vertexShader, pos = rest ? '#define SK_POS\n' + SKIRT : '#include <skinning_vertex>', nor = rest ? SKIRT : '#include <skinnormal_vertex>';
    if (!v.includes(pos)) console.warn('manga: o trecho do three.js mudou');
    s.vertexShader = v.replace('#include <common>', 'attribute float _drop;\n#include <common>').replace(pos, `#define SK_POS\nif ( _drop > 0.0 ) {${SLEEVE}} else {\n${rest ? SKIRT : C.skinning_vertex}\n}`).replace(nor, `if ( _drop > 0.0 ) {${SLEEVE}} else {\n${rest ? SKIRT : C.skinnormal_vertex}\n}`);
  };
  mat.customProgramCacheKey = () => 'manga' + (rest ? 'longe' : ''); void key; return mat;
}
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
  mat.defaultAttributeValues = { ...mat.defaultAttributeValues, aoSk: [0, 0], aoLeg: [0, 0, 0, 0], _drop: [0] }; // (quem não é pano: 0 = como sempre)
  const prev = mat.onBeforeCompile, C = THREE.ShaderChunk;
  mat.onBeforeCompile = function (s, r) {
    if (prev) prev.call(this, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aoSk;\nattribute vec4 aoLeg;\nattribute float _drop;\n#define SK_HIPS aoSk.y\n#define SK_LUP aoLeg.x\n#define SK_RUP aoLeg.y\n#define SK_LLEG aoLeg.z\n#define SK_RLEG aoLeg.w\n#define uKnee aoSk.x')
      .replace('#include <skinnormal_vertex>', `if ( _drop > 0.0 ) {${SLEEVE}} else if ( aoSk.x > 0.0 ) {${SKIRT}} else {\n${C.skinnormal_vertex}\n}`)
      .replace('#include <skinning_vertex>', `\n#define SK_POS\nif ( _drop > 0.0 ) {${SLEEVE}} else if ( aoSk.x > 0.0 ) {\n${SKIRT}} else {\n${C.skinning_vertex}\n}`);
  };
  mat.customProgramCacheKey = () => 'normal-saia'; mat.needsUpdate = true; return mat;
}

// a pessoa inteira numa malha só, com a cor em cada ponto: um desenho em vez de quinze, para quem está longe (e para a sombra)
const GHOST = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); // (só faz sombra)
function farMesh(o, idx, knee) {
  const m = o.material; m.side = THREE.DoubleSide; m.vertexColors = true; m.metalness = 0; skirtShader(m, idx, knee); skirtAttrs(o.geometry, idx, knee); m.customProgramCacheKey = () => 'longe'; o.receiveShadow = true; o.castShadow = true; o.visible = false;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); skirtShader(d, idx, knee); if (o.geometry.attributes._drop) { sleeveShader(m, true); sleeveShader(d, true); } o.customDepthMaterial = d;
}
const FAR_TINT = new Map();
// o tom de pele e de linho de cada um vai na própria cor dos pontos (uv.x diz o que é: pele, linho, o resto, ou o manto)
function farGeometry(g, skin, linen, wrap) {
  const k = g.uuid + skin + '/' + linen + '/' + wrap; if (FAR_TINT.has(k)) return FAR_TINT.get(k);
  const n = new THREE.BufferGeometry(); for (const a in g.attributes) n.setAttribute(a, g.attributes[a]); n.setIndex(g.index); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere;
  const c = g.attributes.color.clone(), uv = g.attributes.uv, A = new THREE.Color(skin || 0xffffff), B = new THREE.Color(linen || 0xffffff), D = new THREE.Color(wrap || 0xffffff);
  for (let i = 0; i < c.count; i++) { const t = uv.getX(i) < 0.25 ? A : uv.getX(i) < 0.5 ? B : uv.getX(i) > 0.75 ? D : null; if (t) c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b); }
  n.setAttribute('color', c); FAR_TINT.set(k, n); return n;
}
// perto: as peças todas; a mais de 13 m: só a malha de longe. De 5 a 13 m ela continua ali, sem aparecer, fazendo a sombra de uma vez
export function personDetail(rig, d2, shadowR2) {
  const P = (rig.parts ||= (() => { const near = [], props = []; let far = null; rig.root.traverse((o) => { if (!o.isMesh) return; if (o.name === 'Longe') far = o; else if (o.isSkinnedMesh) near.push({ o, s: o.castShadow, hair: /Cilios|Sobrancelha/.test(o.name) }); else props.push(o); }); return { near, props, far, solid: far && far.material, state: '' }; })());
  if (!P.far) return; const full = d2 < 169, close = d2 < 25, sh = d2 < shadowR2, st = `${+full}${+close}${+sh}${+(d2 < 64)}`; if (st === P.state) return; P.state = st;
  for (const e of P.near) { e.o.visible = full && (!e.hair || d2 < 64); e.o.castShadow = close && e.s; }
  P.far.visible = !full || (sh && !close); P.far.material = full ? GHOST : P.solid; { const L = P.far.layers, m = full ? 4 : 1, u = P.far.userData; if (u.cullMask === undefined || L.mask === u.cullMask) L.mask = m; u.cullMask = m; } P.far.castShadow = sh && !close; // (só sombra: fora da camada 0, a da penumbra, onde ela aparecia em pé, parada, e manchava a roupa de verdade)
  for (const o of P.props) if (o.material && !o.isSprite) o.castShadow = sh;
}

const LINEN = {};
export function clothMaterial(mat, pleats) {
  const k = pleats ? 'linho_pregas' : 'linho_liso', L = (LINEN[k] ||= { n: tile(`assets/textures/${k}/nor.jpg`, [1, 1]), d: tile(`assets/textures/${k}/diff.jpg`, [1, 1], true) });
  mat.map = L.d; mat.normalMap = L.n; mat.normalScale.set(0.9, 0.9); mat.side = THREE.DoubleSide; mat.metalness = 0; mat.roughness = 0.92; mat.envMapIntensity = 1;
}

// as peças do mesmo material viram uma malha só (a armadura do legionário são 60 pecinhas): a mesma figura, com bem menos desenhos
function joinParts(sc) {
  const sets = new Map();
  sc.traverse((o) => {
    if (!o.isSkinnedMesh || /^(Longe|Pele|Olhos|Cilios|Sobrancelha|Peruca|Touca|Cabelo)/.test(o.name)) return;
    const k = [o.material.name, /^Saia/.test(o.name), /^Cinto/.test(o.name), /^(Linho|Vestido)/.test(o.name), /Pregas/.test(o.name), /^Manga/.test(o.name), o.parent.uuid].join(); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o);
  });
  for (const L of sets.values()) {
    if (L.length < 2) continue; const tinted = L.find((o) => o.geometry.attributes.color), C = tinted && tinted.geometry.attributes.color;
    const gs = L.map((o) => { const g = o.geometry.clone(); if (C && !g.attributes.color) { const n = g.attributes.position.count, a = new C.array.constructor(n * C.itemSize).fill(C.normalized ? (C.array instanceof Uint8Array ? 255 : 65535) : 1); g.setAttribute('color', new THREE.BufferAttribute(a, C.itemSize, C.normalized)); } return g; });
    let g = null; try { g = mergeGeometries(gs); } catch { /* (medidas diferentes: ficam separadas) */ } if (!g) continue;
    const first = L[0]; first.geometry = g; if (tinted) first.material = tinted.material; for (const o of L.slice(1)) o.removeFromParent();
  }
}

// o coque atravessava o véu na nuca: o cabelo de trás, que o véu já esconde, sai (a linha do cabelo na testa fica)
// as pontas da faixa da túnica também ficam debaixo do manto
function dropSash(sc) { for (const k of ['SaiaPonta0', 'SaiaPonta1']) sc.getObjectByName(k)?.removeFromParent(); }
// manto por cima da túnica (Atenas): a saia da túnica, do quadril para baixo, fica toda debaixo do manto e furava o pano nas dobras
function trimUnderWrap(sc, hip) {
  sc.traverse((o) => { if (!o.isSkinnedMesh || !/^Saia/.test(o.name) || /Toga|Palla/.test(o.material.name) || !o.geometry.index) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index.array, keep = []; for (let i = 0; i < ix.length; i += 3) if (Math.max(p.getY(ix[i]), p.getY(ix[i + 1]), p.getY(ix[i + 2])) > hip) keep.push(ix[i], ix[i + 1], ix[i + 2]); o.geometry.setIndex(keep); });
}
function trimUnderVeil(sc) {
  const hair = sc.getObjectByName('Peruca'); let veil = false; sc.traverse((o) => { if (o.isSkinnedMesh && o.material.name === 'Palla') veil = true; });
  if (!veil || !hair?.geometry.index) return; const g = hair.geometry, p = g.attributes.position, ix = g.index.array, keep = []; g.computeBoundingBox();
  const { min, max } = g.boundingBox, cut = min.z + (max.z - min.z) * 0.3;
  for (let i = 0; i < ix.length; i += 3) if ((p.getZ(ix[i]) + p.getZ(ix[i + 1]) + p.getZ(ix[i + 2])) / 3 > cut) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(keep);
}
// a foto do tecido é de linho cru, amarelado (Egito). A lã romana é branca ou tingida: aqui se tira esse amarelo, de perto e de longe
const WOOL = [1.15, 1.32, 1.8], WOOL_PLEATS = [1.5, 1.75, 2.4], byWool = (c, k) => { c.r *= k[0]; c.g *= k[1]; c.b *= k[2]; };
function woolFar(g) {
  const c = g.attributes.color, uv = g.attributes.uv, a = new Float32Array(c.count * 3);
  for (let i = 0; i < c.count; i++) { const u = uv.getX(i), k = (u > 0.25 && u < 0.5) || u > 0.75 ? WOOL : null; a[i * 3] = c.getX(i) * (k ? k[0] : 1); a[i * 3 + 1] = c.getY(i) * (k ? k[1] : 1); a[i * 3 + 2] = c.getZ(i) * (k ? k[2] : 1); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}

export async function loadPeople(names, { wool = false, wrapped = false } = {}) {
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); // (as malhas vêm compactadas: um terço do tamanho)
  await Promise.all(names.filter((n) => !PEOPLE[n]).map(async (n) => {
    const g = await L.loadAsync(ver(DIR + n + '.glb')), sc = g.scene; let sk = null; const wrap = wrapped && !!sc.getObjectByName('SaiaToga'); if (wrap) dropSash(sc); joinParts(sc); trimUnderVeil(sc);
    sc.traverse((o) => { if (o.isSkinnedMesh) sk = o.skeleton; });
    const idx = {}, pos = {}; sk.bones.forEach((b, i) => { const k = b.name.replace(/^mixamorig\d*:?/, ''); idx[k] = i; pos[k] = new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); });
    if (wrap) trimUnderWrap(sc, pos.LeftUpLeg.y * 0.97);
    sc.traverse((o) => {
      if (!o.isSkinnedMesh) return; const m = o.material; if (o.name === 'Longe') { if (wool) woolFar(o.geometry); farMesh(o, idx, pos.LeftLeg.y); return; } o.castShadow = !/Cilios|Sobrancelha|Olhos/.test(o.name); o.receiveShadow = true;
      if (m.map) m.map.anisotropy = 8;
      if (o.name === 'Pele') skinMaterial(m);
      if (/^Saia|^Cinto|^Manga/.test(o.name)) { o.material = m.clone(); }
      if ((/^Saia|^Linho|^Vestido|^Cinto|^Manga/.test(o.name) && !/Couro|Leopardo|Ferro|Latao/.test(m.name)) || m.name === 'PanoTouca') { const first = !o.material.userData.cloth, p = /Pregas/.test(o.name); clothMaterial(o.material, p); o.material.userData.cloth = true; if (wool && first) byWool(o.material.color, p ? WOOL_PLEATS : WOOL); }
      if (/^Saia/.test(o.name)) { skirtShader(o.material, idx, pos.LeftLeg.y); skirtAttrs(o.geometry, idx, pos.LeftLeg.y); const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); skirtShader(d, idx, pos.LeftLeg.y); o.customDepthMaterial = d; o.userData.depth = d; }
      if (/^Manga/.test(o.name)) { sleeveShader(o.material); o.customDepthMaterial = sleeveShader(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })); }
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
function tinted(mat, color, key, pat) {
  const k = mat.uuid + key + (pat ? pat.key : ''); if (TINTED.has(k)) return TINTED.get(k);
  const m = mat.clone(); m.color.copy(mat.color).multiply(new THREE.Color(color)); m.defines = { ...mat.defines }; m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; if (pat) patterned(m, pat); TINTED.set(k, m); return m;
}
// a estampa do pano (listras, quadradinhos...): um desenho em preto e branco; onde é branco entra a cor do fio. pat = { key, tex, color, scale }
function patterned(m, pat) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey.call(m), U = { uPat: { value: pat.tex }, uPatC: { value: new THREE.Color(pat.color) }, uPatS: { value: pat.scale || 1 } };
  m.onBeforeCompile = function (s, r) { if (prev) prev.call(this, s, r); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPat; uniform vec3 uPatC; uniform float uPatS;').replace('#include <map_fragment>', '#include <map_fragment>\n{ float pk = texture2D( uPat, vMapUv * uPatS ).r; diffuseColor.rgb = mix( diffuseColor.rgb, uPatC * ( 0.75 + 0.35 * sampledDiffuseColor.g ), pk * 0.92 ); }'); };
  m.customProgramCacheKey = () => key + '/estampa';
}
const UNDYED = /CintoCor|Juban|Gola|Motoyui|PanoPerna|Polaina|Tabi|Cordao|Mon|Leopardo|Toga|Palla|Purpura|Ferro|Latao|Couro/; // (o que não leva a tinta da túnica)
export function personModel(n, skin, linen, wrap, dyes) { // (dyes: { obi, pattern, wrapPattern } — as roupas japonesas)
  const model = SkeletonUtils.clone(PEOPLE[n]); let sk = null;
  model.traverse((o) => { if (!o.isSkinnedMesh) return; if (!sk) sk = o.skeleton; else if (o.skeleton.bones.length === sk.bones.length && o.skeleton.bones.every((b, i) => b === sk.bones[i])) o.skeleton = sk; }); // (um esqueleto só para a pessoa inteira: a conta dos ossos é feita uma vez, não uma por peça)
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (o.name === 'Longe') { o.customDepthMaterial = PEOPLE[n].getObjectByName('Longe').customDepthMaterial; if (skin || linen || wrap) o.geometry = farGeometry(o.geometry, skin, linen, wrap); return; }
    if (/^Saia/.test(o.name)) o.customDepthMaterial = PEOPLE[n].getObjectByName(o.name)?.customDepthMaterial;
    if (skin && o.name === 'Pele') o.material = tinted(o.material, skin, skin);
    if (linen && !UNDYED.test(o.material.name) && /^Saia|^Cinto|^Manga/.test(o.name)) o.material = tinted(o.material, linen, linen, dyes?.pattern);
    if (dyes?.obi && o.material.name === 'CintoCor') { o.material = tinted(o.material, 0xffffff, 'obi' + dyes.obi, dyes.obiPattern); o.material.color.set(dyes.obi); byWool(o.material.color, WOOL); }
    if (/^Manga/.test(o.name)) o.customDepthMaterial = PEOPLE[n].getObjectByName(o.name)?.customDepthMaterial;
    if (wrap && /Toga|Palla/.test(o.material.name)) o.material = tinted(o.material, wrap, wrap, dyes?.wrapPattern); // (a toga e a palla: o manto tem a sua própria cor)
  });
  return model;
}
