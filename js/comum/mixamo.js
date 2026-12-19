// Personagens realistas do Mixamo (Adobe): explorador "Josh" e moradores de Mênfis.
// O corpo dos modelos do Mixamo é só cabeça, mãos e pés: o resto é a roupa. Para os egípcios,
// as peças modernas são "repintadas" (camisa vira torso nu, bermuda/calça vira saiote de linho,
// tênis vira sandália) e recebem por cima saiotes, vestidos, perucas e coroas presos aos ossos.
import * as THREE from 'three';
import { makeYumi, YUMI } from './yumi.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { rr, rand, pick, ver } from './util.js';
import { mergeSiblings } from './merge.js';
import { dress, graftHead, LOOKS, dressMinas } from './roupas.js';
import { clothTex } from './vestir.js';
import { hasPerson, personModel, personDetail } from './gente.js';
import { giveProps } from './gente_objetos.js';

const BASES = {};
export const _BASES = BASES; // (depuração)
const BODY_SPHERE = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.5); // espaço do modelo (pose T, ~1,8 m de altura)
const CLIPS = {};
let TEX = null;
const DIR = 'assets/models/mixamo/';
export const SKINS = [0xb98a68, 0xa87652, 0xc39675, 0x9a6a48, 0xb07a58, 0x8e5f40];
// (o Joe, de terno, ficou de fora: sem o paletó o tronco dele é oco)
const MEN = ['bryce', 'brian'];
const WOMEN = ['kate', 'megan', 'elizabeth'];
const ANIMS = ['idle', 'andar', 'andar_f', 'trotar', 'correr', 'disparar', 'pular', 'caindo', 'aterrissar', 'nadar', 'boiar', 'conversar', 'pegar', 'espada', 'ajoelhado', 'sentado',
  'borda', 'salto_agua', 'golpe', 'desmaiar', 'beber']; // borda: "Pulling Up To A Ledge" (sair da água pelo cais); salto_agua: "Diving From A Run Pose"
// nomes antigos usados pelo resto do jogo → animações do Mixamo
const ALIAS = { Jump_Land: 'aterrissar', Sword_Attack: 'espada', PickUp_Table: 'pegar' };

// animações a mais, carregadas só por quem usa (os golpes de espada e escudo dos gladiadores, em Roma). O quadril
// não sai do lugar no chão: quem move o corpo é o jogo.
export async function loadAnims(names) {
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(names.filter((n) => !CLIPS[n]).map(async (n) => {
    try {
      const g = await L.loadAsync(ver(DIR + 'anim/' + n + '.glb')); const clip = g.animations[0]; clip.name = n;
      for (const tr of clip.tracks) { tr.name = tr.name.replace(/^mixamorig\d+/, 'mixamorig'); if (/Hips.position$/.test(tr.name)) { const v = tr.values; const x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } } }
      clip.tracks = clip.tracks.filter((tr) => !/.scale$/.test(tr.name) && !(/.position$/.test(tr.name) && !/Hips/.test(tr.name)));
      CLIPS[n] = clip;
    } catch (e) { console.warn('animação', n, e); }
  }));
}
export const hasClip = (n) => !!CLIPS[n];
export const addClip = (clip) => { CLIPS[clip.name] = clip; }; // (movimento montado pela própria cidade)

export async function loadHumanModel(_unused, tex, onProgress) {
  TEX = tex;
  const L = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const names = ['explorador', ...MEN, ...WOMEN];
  let done = 0; const total = names.length + ANIMS.length + 1;
  const tick = () => onProgress && onProgress(++done / total);
  await Promise.all([
    loadHat(L).then(tick),
    loadHelmet(L),
    loadGear(L, 'galea', 'assets/models/estatuas/galea.glb', [0.3, 0.45]),
    loadGear(L, 'kabuto', 'assets/models/japao/kabuto.glb', [0.6, 0.72], { back: true }), // (só a cúpula: abaixo dela a aba de nuca, acima a crista)
    L.loadAsync(ver('assets/models/japao/katana.glb')).then((g) => { KATANA = g.scene; KATANA.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.envMapIntensity = 1.2; } }); }).catch(() => {}), // a katana, a bainha e a wakizashi (Sketchfab, CC BY)
    ...names.map(async (n) => { const g = await L.loadAsync(ver(DIR + n + '.glb')); BASES[n] = g.scene; tick(); }),
    ...ANIMS.map(async (n) => {
      const g = await L.loadAsync(ver(DIR + 'anim/' + n + '.glb'));
      const clip = g.animations[0];
      clip.name = n;
      // laços de locomoção: remove o deslocamento horizontal do quadril (o jogo é quem move)
      // parado (em pé, conversando, boiando): o quadril balança de um lado para o outro, com os pés plantados. Preso no
      // lugar como nos laços de andar, eram os pés que andavam — o explorador "deslizava" no chão (13 cm em 2 s). Aqui sai
      // só o que o laço tem de deriva (a volta fecha no mesmo ponto) e o balanço fica, em volta do ponto de descanso
      if (['idle', 'conversar', 'boiar'].includes(n)) {
        for (const tr of clip.tracks) if (/Hips\.position$/.test(tr.name)) { const v = tr.values, m = v.length / 3; if (m < 2) continue;
          for (const k of [0, 2]) { const a = v[k], d = (v[(m - 1) * 3 + k] - a) / (m - 1); let mean = 0; for (let i = 0; i < m; i++) { v[i * 3 + k] -= d * i; mean += v[i * 3 + k]; } mean /= m; for (let i = 0; i < m; i++) v[i * 3 + k] += a - mean; } }
      } else if (['andar', 'andar_f', 'trotar', 'correr', 'disparar', 'nadar'].includes(n)) {
        for (const tr of clip.tracks) if (/Hips\.position$/.test(tr.name)) { const v = tr.values; const x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } }
      }
      // movimentos únicos em que o jogo move o corpo (subir na borda, mergulhar, cair): o quadril não sai do lugar
      // (na borda quase nem para cima: quem sobe é o explorador inteiro, até a altura do cais)
      if (['borda', 'salto_agua', 'desmaiar', 'golpe'].includes(n)) {
        for (const tr of clip.tracks) if (/Hips\.position$/.test(tr.name)) { const v = tr.values; const x0 = v[0], y0 = v[1], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; if (n === 'borda') v[i + 1] = y0 + (v[i + 1] - y0) * 0.15; } }
      }
      // escala, se a animação não serve para o próprio corpo, não vale mexer: os ossos não têm scale
      clip.tracks = clip.tracks.filter((tr) => !/\.scale$/.test(tr.name));
      CLIPS[n] = clip; tick();
    }),
  ]);
  // alguns modelos vêm com prefixo numerado nos ossos (mixamorig12Hips): padroniza para as animações encaixarem
  for (const b of Object.values(BASES)) b.traverse((o) => { o.name = o.name.replace(/^mixamorig\d+/, 'mixamorig'); if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  for (const c of Object.values(CLIPS)) for (const tr of c.tracks) tr.name = tr.name.replace(/^mixamorig\d+/, 'mixamorig');
  calibrateLocomotion();
}

// chapéu fedora modelado (Sketchfab, CC BY): mede a copa logo acima da aba (42–62% da altura) para encaixar na cabeça
let HAT = null;
const HAT_BRIM = 0.5; // quanto da aba (além da copa) fica
async function loadHat(L) {
  try {
    const g = await L.loadAsync(ver('assets/models/estatuas/chapeu_indy.glb'));
    const sc = g.scene; sc.updateMatrixWorld(true);
    const v = new THREE.Vector3(), pts = [];
    sc.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()); o.castShadow = true; } });
    const b = new THREE.Box3().setFromPoints(pts), h = b.max.y - b.min.y;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of pts) { const f = (q.y - b.min.y) / h; if (f >= 0.42 && f < 0.62) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } }
    // eixo comprido da copa = frente-trás da cabeça
    const alongX = x1 - x0 >= z1 - z0;
    HAT = { scene: sc, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, baseY: b.min.y + 0.36 * h, len: Math.max(x1 - x0, z1 - z0), wid: Math.min(x1 - x0, z1 - z0), alongX };
    // a aba do modelo é larguíssima para o boneco (o chapéu parecia enorme): encolhe só o que passa da copa
    { const cx = HAT.cx, cz = HAT.cz, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2, Mi = new THREE.Matrix4();
      sc.traverse((o) => { if (!o.isMesh) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position; Mi.copy(o.matrixWorld).invert();
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const dx = v.x - cx, dz = v.z - cz, e = Math.hypot(dx / hx, dz / hz);
          if (e > 1.08) { const k = (1.08 + (e - 1.08) * HAT_BRIM) / e; v.x = cx + dx * k; v.z = cz + dz * k; v.applyMatrix4(Mi); p.setXYZ(i, v.x, v.y, v.z); } }
        p.needsUpdate = true; o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere(); }); }
  } catch (e) { console.warn('chapéu', e); }
}

// peças de cabeça modeladas (Sketchfab, CC BY): mede a abertura numa faixa de altura (frac) para caber na cabeça
const GEAR = {};
let KATANA = null;
async function loadGear(L, name, url, frac, { back = false } = {}) { // back: mede só a metade de trás (sem a crista e a máscara da frente)
  try {
    const g = await L.loadAsync(ver(url)), sc = g.scene; sc.updateMatrixWorld(true);
    const v = new THREE.Vector3(), pts = []; sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()); } });
    const b = new THREE.Box3().setFromPoints(pts), h = b.max.y - b.min.y; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const zMid = (b.min.z + b.max.z) / 2;
    for (const q of pts) { const f = (q.y - b.min.y) / h; if (f >= frac[0] && f < frac[1] && (!back || q.z < zMid)) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); } }
    GEAR[name] = { scene: sc, cx: (x0 + x1) / 2, cz: back ? z0 + (x1 - x0) / 2 : (z0 + z1) / 2, y: b.min.y + h * (frac[0] + frac[1]) / 2, w: x1 - x0 };
  } catch (e) { /* sem o modelo: a peça feita de formas simples */ }
}
// coloca a peça: a faixa medida fica 'depth' abaixo do topo da cabeça, com 'gap' de folga de cada lado
function gearOn(name, { depth = 0.1, gap = 0.012, tilt = 0, dz = 0, tint = null, metal = null, scale = 1 } = {}, headFit, attach) {
  const G = GEAR[name]; if (!G) return null;
  const fit = headFit(), k = ((fit.rx * 2 + gap * 2) / G.w) * scale, inner = G.scene.clone(); inner.position.set(-G.cx, -G.y, -G.cz);
  if (tint) inner.traverse((n) => { if (n.isMesh) { n.material = n.material.clone(); n.material.color.multiply(new THREE.Color(tint)); } });
  // metal: limite de metalicidade — metal puro sem reflexo do ambiente sai quase preto (as abas da gálea escureciam o rosto)
  if (metal !== null) inner.traverse((n) => { if (n.isMesh) { n.material = n.material.clone(); n.material.metalness = Math.min(n.material.metalness ?? 1, metal); n.material.roughness = Math.max(n.material.roughness ?? 0, 0.32); } });
  const sc = new THREE.Group(); sc.scale.setScalar(k); sc.add(inner); const g = new THREE.Group(); g.add(sc);
  return attach('Head', g, new THREE.Vector3(fit.cx, fit.top - depth, fit.cz + dz), [tilt, 0, 0]);
}

// elmo coríntio modelado (Sketchfab, se existir): mede a abertura para caber na cabeça
let HELM = null;
async function loadHelmet(L) {
  try {
    const g = await L.loadAsync(ver('assets/models/gregos/elmo.glb'));
    const sc = g.scene; sc.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(sc), sz = b.getSize(new THREE.Vector3());
    sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.material.metalness = Math.max(0.7, o.material.metalness || 0); o.material.color.multiply(new THREE.Color(0xd8a060)); } }); // bronze, não prata
    HELM = { scene: sc, cx: (b.min.x + b.max.x) / 2, cz: (b.min.z + b.max.z) / 2, y0: b.min.y + sz.y * 0.35, w: Math.min(sz.x, sz.z), yaw: 0 };
  } catch (e) { /* sem modelo: elmo feito de peças */ }
}

// ---------------------------------------------------------------------------
const matCache = new Map();
function m(color, o = {}) {
  const key = color + '|' + Object.entries(o).map(([k, v]) => k + (v && v.uuid ? v.uuid : v)).join(',');
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o }));
  return matCache.get(key);
}
export const gold = () => m(0xffc64a, { metalness: 1, roughness: 0.3 });
const bronze = () => m(0xb87333, { metalness: 0.9, roughness: 0.35 });
const part = (name) => name.replace(/^Ch\d+_+/, '').replace(/\d+$/, '');

// tecido de torno (saiote, vestido) com pregas verticais; prof = [raio, y] de cima para baixo, y=0 na cintura.
// Achatado na frente/atrás como um quadril de verdade, e um pouco mais aberto na frente, onde as coxas avançam.
const clothCache = new Map();
function clothGeometry(key, prof, pleats = 26, depth = 0.86) {
  if (clothCache.has(key)) return clothCache.get(key);
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 56);
  const p = g.attributes.position;
  const yEnd = prof[prof.length - 1][1];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = Math.min(1, Math.max(0, y / yEnd)); // 0 na cintura, 1 na barra
    const a = Math.atan2(z, x);
    const k = 1 + 0.028 * Math.sqrt(t) * Math.sin(a * pleats); // pregas crescem em direção à barra
    p.setX(i, x * k); p.setZ(i, z * k * depth + (z > 0 ? 0.02 * t : 0));
  }
  g.computeVertexNormals();
  clothCache.set(key, g);
  return g;
}
const GREEK = new Set(['chiton', 'himation', 'peplos', 'exomis', 'hoplite']);
// Japão, período Edo: quimono (homem e mulher), samurai de hakama, lavrador, peregrino do Fuji, monge, sacerdote xintoísta e mercador
const JP = new Set(['kimono', 'kimono_f', 'samurai', 'farmer', 'pilgrim', 'monk', 'kannushi', 'merchant']);
// Minas Gerais, 1789: homem livre (camisa, colete, calção ou calça), homem de posses (casaca, colete, calção, meias e
// tricórnio), trabalhador escravizado (algodão cru, descalço — o sapato era sinal de liberdade), padre de batina, dragão
// (farda azul com as vistas amarelas, botas), tropeiro (colete de couro, botas, chapéu de aba larga) e mulher de saia
// comprida (camisa, xale ou pano da costa, torço ou mantilha)
const BR = new Set(['colono', 'casaca', 'escravo', 'padre', 'dragao', 'tropeiro', 'saia']);
const SAIA = [[0.158, 0.09], [0.172, 0], [0.205, -0.14], [0.238, -0.36], [0.268, -0.6], [0.29, -0.82], [0.3, -0.93]];
const COAT = [[0.17, 0.05], [0.182, 0], [0.205, -0.12], [0.228, -0.3], [0.246, -0.46], [0.254, -0.55]];
const APRON = [[0.19, 0.05], [0.198, 0], [0.222, -0.14], [0.252, -0.34], [0.272, -0.52], [0.28, -0.62]];
// tecido de torno aberto (a aba da casaca abre na frente; o avental só cobre a frente): de phiStart, por phiLength
function clothSeg(key, prof, phiStart, phiLength, pleats = 24, depth = 0.86) {
  if (clothCache.has(key)) return clothCache.get(key);
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40, phiStart, phiLength), p = g.attributes.position, yEnd = prof[prof.length - 1][1];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.min(1, Math.max(0, y / yEnd)), a = Math.atan2(z, x), k = 1 + 0.02 * Math.sqrt(t) * Math.sin(a * pleats); p.setX(i, x * k); p.setZ(i, z * k * depth + (z > 0 ? 0.02 * t : 0)); }
  g.computeVertexNormals(); clothCache.set(key, g); return g;
}
const KTEX = new Map();
// o algodão e a lã de Minas: a cor lisa com o fio miúdo e um pouco de variação (listras opcionais, no sentido do fio)
const FIO = new Map();
function fioTex(base, stripes = null) {
  const key = base + JSON.stringify(stripes); if (FIO.has(key)) return FIO.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 128, 128); if (stripes) for (const [a, b, col] of stripes) { x.fillStyle = col; x.fillRect(Math.round(a * 128), 0, Math.max(1, Math.round((b - a) * 128)), 128); }
  const d = x.getImageData(0, 0, 128, 128), p = d.data; for (let i = 0; i < p.length; i += 4) { const px = (i / 4) % 128, n = (Math.random() - 0.5) * 10 + (px % 2 ? -3 : 3); p[i] += n; p[i + 1] += n; p[i + 2] += n; } x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(4, 4); FIO.set(key, t); return t;
}
// tecido de quimono: liso, listrado (shima), salpicado (kasuri), xadrez (kōshi) ou ondas, com a trama do algodão
function kimonoTex(color, pattern = 'plain', accent = '#1a1a22') {
  const key = color + pattern + accent; if (KTEX.has(key)) return KTEX.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = color; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) { x.fillStyle = 'rgba(0,0,0,0.06)'; x.fillRect(0, i, 128, 1); x.fillRect(i, 0, 1, 128); }
  x.fillStyle = accent; x.strokeStyle = accent;
  if (pattern === 'shima') for (let i = 0; i < 128; i += 16) { x.globalAlpha = 0.55; x.fillRect(i, 0, 4, 128); x.fillRect(i + 8, 0, 1.5, 128); }
  if (pattern === 'kasuri') { x.globalAlpha = 0.75; for (let i = 0; i < 128; i += 21) for (let j = 0; j < 128; j += 21) { const o = (j / 21) % 2 ? 10 : 0; x.fillRect(i + o, j, 7, 3); x.fillRect(i + o + 2, j - 2, 3, 7); } }
  if (pattern === 'koshi') { x.globalAlpha = 0.4; for (let i = 0; i < 128; i += 32) { x.fillRect(i, 0, 5, 128); x.fillRect(0, i, 128, 5); } }
  if (pattern === 'wave') { x.globalAlpha = 0.5; x.lineWidth = 3; for (let j = 0; j < 128; j += 22) for (let i = -16; i < 144; i += 32) { x.beginPath(); x.arc(i, j + 22, 16, Math.PI, 0); x.stroke(); } }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(3, 3); KTEX.set(key, t); return t;
}
const CHITON = [[0.16, 0.08], [0.175, 0], [0.195, -0.12], [0.212, -0.26], [0.225, -0.4], [0.235, -0.5]];
const LONGROBE = [[0.158, 0.07], [0.172, 0], [0.19, -0.14], [0.205, -0.34], [0.218, -0.6], [0.232, -0.82], [0.24, -0.92]];
const PEPLOS = [[0.152, 0.1], [0.165, 0], [0.19, -0.16], [0.208, -0.36], [0.222, -0.6], [0.236, -0.84], [0.244, -0.94]];

// barba: pega os triângulos do rosto (queixo, mandíbula, bochechas e bigode) na pose T e os empurra para fora
// pela normal, mais grossa no queixo e sumindo nas bordas (sem degrau entre a barba e a pele)
const beardCache = new Map();
function beardGeometry(meshes, rootInv, head, kind) {
  const body = meshes.find((me) => /Body/.test(me.name)); if (!body) return null;
  const key = body.geometry.uuid + kind; if (beardCache.has(key)) return beardCache.get(key);
  const pa = body.geometry.attributes.position, na = body.geometry.attributes.normal, idx = body.geometry.index;
  const toModel = new THREE.Matrix4().multiplyMatrices(rootInv, body.matrixWorld), nm = new THREE.Matrix3().getNormalMatrix(toModel);
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const full = kind === 'full', T = full ? 0.024 : 0.013, drop = full ? 0.03 : 0.01;
  const P = [], W = [];
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i); body.applyBoneTransform(i, v); v.applyMatrix4(toModel);
    const x = v.x - head.x, y = v.y - head.y, z = v.z - head.z, ax = Math.abs(x);
    const top = 0.022 + 0.055 * sm(0.03, 0.075, ax);
    let w = sm(-0.092, -0.06, y) * (1 - sm(top - 0.012, top, y)) * sm(-0.035, 0.005, z) * (1 - sm(0.085, 0.1, ax));
    if (z > 0.1 && ax < 0.03 && Math.abs(y - 0.004) < 0.011) w *= sm(0.018, 0.03, ax); // boca livre
    P.push(v.clone()); W.push(w);
  }
  const outP = [], outUV = [];
  const tri = idx ? idx.array : [...Array(pa.count).keys()];
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    if (W[a] <= 0.001 && W[b] <= 0.001 && W[c] <= 0.001) continue;
    for (const i of [a, b, c]) {
      n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize();
      const p = P[i].clone(), w = W[i], y = p.y - head.y;
      const curl = 0.75 + 0.5 * Math.sin(p.x * 230) * Math.sin(p.y * 190); // cachos
      p.addScaledVector(n, T * w * curl);
      p.y -= drop * w * sm(-0.01, -0.06, y);
      outP.push(p.x - head.x, p.y - head.y, p.z - head.z);
      outUV.push(p.x * 9, p.y * 9);
    }
  }
  if (!outP.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(outUV, 2));
  g.computeVertexNormals();
  g.translate(head.x, head.y, head.z);
  beardCache.set(key, g);
  return g;
}
let _beardTex = null;
function beardTex() {
  if (_beardTex) return _beardTex;
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { const px = Math.random() * S, py = Math.random() * S; x.strokeStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.25)'; x.lineWidth = 1.2; x.beginPath(); x.arc(px, py, 2 + Math.random() * 3, 0, Math.PI * (0.8 + Math.random())); x.stroke(); }
  _beardTex = new THREE.CanvasTexture(c); _beardTex.wrapS = _beardTex.wrapT = THREE.RepeatWrapping; _beardTex.colorSpace = THREE.SRGBColorSpace;
  return _beardTex;
}
// emblema do escudo (cada hoplita escolhia o seu): coruja, Górgona, escorpião, raio...
const aspisCache = {};
function aspisTex(device = 'owl') {
  if (aspisCache[device]) return aspisCache[device];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2); g.addColorStop(0, '#d8a050'); g.addColorStop(1, '#8a5a24');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.fillStyle = '#1a120c'; x.strokeStyle = '#1a120c'; x.lineWidth = 6;
  if (device === 'owl') { x.beginPath(); x.ellipse(128, 140, 38, 52, 0, 0, 7); x.fill(); x.fillStyle = '#d8a050'; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 16, 118, 11, 0, 7); x.fill(); } x.fillStyle = '#1a120c'; for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 16, 118, 5, 0, 7); x.fill(); } }
  else if (device === 'gorgon') { x.beginPath(); x.arc(128, 128, 40, 0, 7); x.fill(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 7; x.beginPath(); x.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40); x.quadraticCurveTo(128 + Math.cos(a + 0.3) * 62, 128 + Math.sin(a + 0.3) * 62, 128 + Math.cos(a) * 75, 128 + Math.sin(a) * 75); x.stroke(); } }
  else if (device === 'bolt') { x.beginPath(); x.moveTo(140, 50); x.lineTo(100, 135); x.lineTo(130, 135); x.lineTo(112, 206); x.lineTo(160, 110); x.lineTo(130, 110); x.closePath(); x.fill(); }
  else { x.beginPath(); x.moveTo(128, 60); x.lineTo(150, 130); x.lineTo(128, 200); x.lineTo(106, 130); x.closePath(); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (aspisCache[device] = t);
}

const KILT = [[0.158, 0.07], [0.172, 0], [0.19, -0.12], [0.205, -0.26], [0.213, -0.4], [0.218, -0.48]];
const LONGKILT = [[0.158, 0.07], [0.172, 0], [0.19, -0.14], [0.205, -0.34], [0.215, -0.6], [0.225, -0.82]];
const DRESS = [[0.15, 0.1], [0.163, 0], [0.185, -0.16], [0.2, -0.36], [0.212, -0.6], [0.226, -0.84], [0.232, -0.94]];

// escudo: retângulo com topo em arco, extrudado e levemente curvo; UV de 0 a 1 em toda a face
const shieldCache = new Map();
function shieldGeometry(hw, h, depth) {
  const key = hw + '|' + h + '|' + depth;
  if (shieldCache.has(key)) return shieldCache.get(key);
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, h - hw); sh.absarc(0, h - hw, hw, 0, Math.PI, false); sh.lineTo(-hw, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 14 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    uv.setXY(i, (x + hw) / (2 * hw), y / h);
    p.setZ(i, p.getZ(i) - (x * x) * 1.6); // curva para acompanhar as costas
  }
  g.computeVertexNormals();
  shieldCache.set(key, g);
  return g;
}

// faixas pintadas das joias reais: ouro, lápis-lazúli (azul), cornalina (vermelho) e turquesa
const stripeCache = {};
function stripeTex(kind) {
  if (stripeCache[kind]) return stripeCache[kind];
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  const bands = kind === 'collar' ? ['#e9b949', '#1f4fa8', '#e9b949', '#b8402c', '#e9b949', '#2f9a8a', '#e9b949', '#1f4fa8', '#e9b949']
    : kind === 'band' ? ['#e9b949', '#1f4fa8', '#e9b949', '#b8402c', '#e9b949']
    : kind === 'vulture' ? ['#e9b949', '#1f4fa8', '#e9b949', '#1f4fa8', '#e9b949', '#b8402c', '#e9b949', '#1f4fa8', '#e9b949', '#1f4fa8', '#e9b949']
    : kind === 'plume' ? ['#f4efe2', '#1f4fa8', '#f4efe2', '#b8402c', '#f4efe2', '#1f4fa8', '#f4efe2', '#b8402c', '#f4efe2'] : null;
  if (bands) { // faixas horizontais (anéis no cilindro), com contas
    const h = 256 / bands.length;
    bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * h, 64, h); if (col !== '#e9b949') for (let x = 0; x < 64; x += 8) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 1, i * h + 1, 5, h - 2); } });
  } else { // avental: pregas verticais de ouro e azul
    for (let x = 0; x < 64; x += 8) { g.fillStyle = (x / 8) % 2 ? '#1f4fa8' : '#e9b949'; g.fillRect(x, 0, 8, 256); }
    g.fillStyle = '#b8402c'; g.fillRect(0, 0, 64, 18);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (stripeCache[kind] = t);
}

function meshAt(geo, mat, x, y, z, rot) {
  const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); if (rot) me.rotation.set(...rot); me.castShadow = true; return me;
}

// gente de verdade (comum/gente.js, só no gráfico alto): devolve a mesma estrutura do makeHumanoid, com as mesmas animações
const PERSON_H = (model) => { let h = 1.7; model.traverse((n) => { if (n.name === 'Pele' && n.isSkinnedMesh) { n.geometry.boundingBox || n.geometry.computeBoundingBox(); h = n.geometry.boundingBox.max.y; } }); return h; };
// a gálea do legionário, na medida da cabeça de cada um
function galeaOn(model, place) {
  const p = model.getObjectByName('Pele').geometry.attributes.position; let top = 0, x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - top + 0.1) < 0.02) { x0 = Math.min(x0, p.getX(i)); x1 = Math.max(x1, p.getX(i)); z0 = Math.min(z0, p.getZ(i)); z1 = Math.max(z1, p.getZ(i)); }
  gearOn('galea', { depth: 0.13, gap: 0.012, tilt: 0.06, dz: -0.01, metal: 0.6 }, () => ({ rx: (x1 - x0) / 2, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, top }), (bone, g, v, r) => place(bone, g, [v.x, v.y, v.z], r));
}
function makePerson(o) {
  const root = new THREE.Group(), model = personModel(o.person, o.tint, o.linenTint, o.wrapTint, o.dyes), bones = {}; root.userData.rig = true; root.add(model); model.updateMatrixWorld(true);
  root.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force); }; // (escondido = fora da conta, como nos outros bonecos)
  model.traverse((n) => { if (n.isBone) bones[n.name.replace(/^mixamorig\d*:?/, '')] = n; });
  const hand = (side, dx, rz) => { const g = new THREE.Group(), b = bones[side + 'Hand']; if (!b) return g;
    g.position.setFromMatrixPosition(b.matrixWorld).add(new THREE.Vector3(dx, -0.01, 0.02)); g.rotation.z = rz; g.updateMatrixWorld(); g.applyMatrix4(b.matrixWorld.clone().invert()); b.add(g); return g; };
  const handR = hand('Right', -0.07, -Math.PI / 2), handL = hand('Left', 0.07, Math.PI / 2);
  // (o alto da cabeça, no espaço do modelo em pé: onde vão o cesto e o jarro)
  let top = 1.7; model.traverse((n) => { if (n.isSkinnedMesh && n.name === 'Pele') { n.geometry.boundingBox || n.geometry.computeBoundingBox(); top = n.geometry.boundingBox.max.y; } });
  const wig = model.getObjectByName('Peruca') || model.getObjectByName('Touca'); if (wig) { wig.geometry.boundingBox || wig.geometry.computeBoundingBox(); top = Math.max(top, wig.geometry.boundingBox.max.y); }
  const place = (bone, obj, pos, rot = [0, 0, 0]) => { const b = bones[bone]; if (!b) return; obj.position.set(...pos); obj.rotation.set(...rot); obj.updateMatrix(); obj.matrix.premultiply(b.matrixWorld.clone().invert()).decompose(obj.position, obj.quaternion, obj.scale); obj.traverse((c) => { if (c.isMesh) c.castShadow = true; }); b.add(obj); };
  // (o meio da cabeça: o cesto vai equilibrado sobre ela, não sobre a testa)
  let mid = 0; { const p = (wig || model.getObjectByName('Pele')).geometry.attributes.position; let a = 9, b = -9; for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 0.09) { a = Math.min(a, p.getZ(i)); b = Math.max(b, p.getZ(i)); } mid = (a + b) / 2; }
  if (o.extras?.includes('galea')) galeaOn(model, place);
  giveProps(o.extras, { handR, handL, place, top, mid, look: o, model });
  root.scale.setScalar(o.scale || (o.height ? o.height / PERSON_H(model) : 1));
  model.traverse((n) => { if (n.isSkinnedMesh) { n.frustumCulled = true; n.boundingSphere = BODY_SPHERE; } });
  root.traverse((n) => { n.layers.set(2); n.layers.enable(0); }); // (na camada 0 também: entram na sombra de contato, senão a do chão de trás aparecia por cima da roupa)
  const mixer = new THREE.AnimationMixer(model), actions = {};
  const act = (name) => { name = ALIAS[name] || name; if (!actions[name]) { const c = CLIPS[name]; if (!c) return null; actions[name] = mixer.clipAction(c); } return actions[name]; };
  return { root, model, mixer, act, handR, handL, armR: { hand: handR }, bones, tail: null, skirt: null, holding: false, pose: o.pose || null, walkClip: o.female ? 'andar_f' : 'andar', once: null, person: o.person, stride: o.stride ?? (o.female || o.person === 'sacerdote' ? 0.6 : 0) };
}

export function makeHumanoid(o = {}) {
  if (o.person && hasPerson(o.person)) return makePerson(o);
  // as roupas do explorador (o jogador): outfit 'explorer' é o traje de sempre
  const look = o.look || (o.outfit === 'explorer' ? 'explorer' : null);
  const LK = look ? LOOKS[look] || LOOKS.explorer : null;
  if (look && LK.npc) o = { ...LK.npc, base: LK.base, height: o.height }; // (roupas feitas como as do povo: gladiador)
  else if (look) o = { hair: LK.hair || 'natural', skin: 0xc48d62, collar: null, extras: LK.extras || [], ...o, outfit: 'explorer' };
  const outfit = o.outfit || 'kilt';
  const isExp = outfit === 'explorer';
  const isLook = !!(look && !LK.npc); // (o dress() de roupas.js só para as roupas feitas sobre o traje do explorador)
  const greek = GREEK.has(outfit), jp = JP.has(outfit);
  const br = BR.has(outfit);
  const female = outfit === 'dress' || outfit === 'peplos' || outfit === 'kimono_f' || outfit === 'saia' || (jp && !!o.female);
  // roupas gregas curtas usam o Bryce (de bermuda: as pernas do modelo já são pele); as longas, qualquer um
  const baseName = isExp ? (LK?.base || 'explorador') : o.base || (br ? (female ? pick(WOMEN) : outfit === 'escravo' && o.shorts ? 'bryce' : 'brian') : outfit === 'priest' ? 'brian' : female ? pick(WOMEN) : jp ? (outfit === 'farmer' || outfit === 'pilgrim' ? 'brian' : pick(['bryce', 'brian'])) : greek && outfit !== 'himation' ? 'bryce' : pick(['bryce', 'bryce', 'brian']));
  const root = new THREE.Group(); root.userData.rig = true; // (o boneco inteiro: o corte por distância esconde tudo junto)
  // escondido (longe do jogador) = fora do cálculo de matrizes: ~70 ossos e as peças presas a eles
  root.updateMatrixWorld = function (force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
  const model = SkeletonUtils.clone(BASES[baseName]);
  root.add(model);
  model.updateMatrixWorld(true);
  const bones = {};
  let headTop = 1.75;
  const meshes = [];
  model.traverse((n) => {
    if (n.isBone) bones[n.name.replace(/^mixamorig\d*:?/, '')] = n;
    if (n.isSkinnedMesh) meshes.push(n);
  });
  // roupas do explorador em outro corpo (inteiro por baixo da roupa): a cabeça dele é transplantada, o rosto é sempre o mesmo
  if (LK && baseName !== 'explorador') graftHead(model, meshes, bones, BASES.explorador);
  const rootInv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const bonePos = (b) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().multiplyMatrices(rootInv, bones[b].matrixWorld));
  if (bones.HeadTop_End) headTop = bonePos('HeadTop_End').y; // topo do crânio (o osso do Mixamo)

  // ---- repinta as peças para os egípcios
  const skin = o.skin ?? pick(SKINS);
  const linen = o.linen ?? 0xf1ead8;
  // tom médio da textura de pele do Mixamo (linear): peças repintadas de "pele" ficam iguais aos braços
  const SKIN_TINT = new THREE.Color().setRGB(0.62, 0.42, 0.36);
  const clothColor = o.cloth ?? 0xe8e0cc;
  const hairStyle = o.hair || (isExp ? 'fedora' : br ? 'natural' : jp ? (female ? 'shimada' : outfit === 'monk' ? 'bald' : 'chonmage') : greek ? (female ? 'up' : baseName === 'bryce' ? 'natural' : 'short') : 'short');
  const fold = (mat, color, rough = 0.95) => { const c = mat.clone(); c.map = null; c.color.set(color); c.roughness = rough; c.metalness = 0; c.side = THREE.DoubleSide; c.transparent = false; c.opacity = 1; c.alphaTest = 0; return c; };
  // pele: o material do Mixamo vem como metal (metalness 1), o que embranquece o rosto sob luz pontual (tochas)
  const skinMat = (mat) => { const c = mat.clone(); c.metalness = 0; c.roughness = 0.62; return c; };
  for (const me of meshes) {
    const p = part(me.name);
    const mat = me.material;
    if (isExp) continue; // o traje do explorador é tingido e completado em roupas.js
    if (/Body/.test(p)) { const c = skinMat(mat); c.color.set(skin); c.side = THREE.DoubleSide; me.material = c; continue; }
    if (jp) { // o quimono: o corpo de cima com o tecido; as pernas na cor das perneiras (os mantos cobrem)
      if (/Hair/.test(p)) { me.visible = false; continue; }
      if (/Eyelash/.test(p)) continue;
      if (/Suit|Tie|Belt/.test(p)) { me.visible = false; continue; }
      if (/Shirt|Tops/.test(p)) { const c = fold(mat, 0xffffff); c.map = kimonoTex('#' + new THREE.Color(clothColor).getHexString(), o.pattern || 'plain', o.accent || '#1a1a22'); me.material = c; continue; }
      if (/Pants|Shorts|Bottoms/.test(p)) { me.material = fold(mat, o.legColor ?? (outfit === 'farmer' ? 0x2a3450 : outfit === 'pilgrim' ? 0xf2efe6 : outfit === 'samurai' ? (o.hakama ?? 0x4a4a56) : outfit === 'kannushi' ? (o.hakama ?? 0x8aa0c8) : clothColor)); continue; } // (debaixo da hakama, a calça na cor dela: nada de mancha clara vazando)
      if (/Shoes|Sneakers|Heels/.test(p)) { me.visible = false; continue; }
      continue;
    }
    if (br) {
      if (/Hair/.test(p)) { const keep = female ? hairStyle === 'natural' : !['barrete', 'lenco', 'bald'].includes(hairStyle); me.visible = keep; if (keep) { const c = mat.clone(); c.color.set(o.hairColor ?? 0x1e1712); c.metalness = 0; c.roughness = 0.8; me.material = c; } continue; }
      if (/Suit|Tie|Belt/.test(p)) { me.visible = false; continue; }
      if (/Eyelash/.test(p)) continue;
      if (/Shirt|Tops/.test(p)) { if (o.bare) me.material = fold(mat, new THREE.Color(skin).multiply(SKIN_TINT), 0.6); continue; } // (tingidas sobre o próprio tecido em dressMinas)
      if (/Pants|Shorts|Bottoms/.test(p)) continue;
      if (/Shoes|Sneakers|Heels/.test(p)) { if (o.barefoot) me.visible = false; else me.material = fold(mat, o.shoeColor ?? 0x1c1410, 0.5); continue; }
      continue;
    }
    if (greek) {
      if (/Hair/.test(p)) { // cabelo natural do modelo, escurecido (só nos homens; as mulheres usam o penteado preso)
        const keep = hairStyle === 'natural';
        me.visible = keep;
        if (keep) { const c = mat.clone(); c.color.set(o.hairColor ?? 0x4a3426); c.metalness = 0; c.roughness = 0.8; me.material = c; }
        continue;
      }
      if (/Eyelash/.test(p)) continue;
      if (/Suit|Tie|Belt/.test(p)) { me.visible = false; continue; }
      if (/Shirt|Tops/.test(p)) { me.material = o.bareChest ? fold(mat, new THREE.Color(skin).multiply(SKIN_TINT), 0.6) : fold(mat, o.chitonColor ?? clothColor); continue; }
      if (/Pants|Shorts|Bottoms/.test(p)) { me.material = /Shorts/.test(p) || female || outfit === 'himation' ? fold(mat, o.chitonColor ?? clothColor) : fold(mat, new THREE.Color(skin).multiply(SKIN_TINT), 0.6); continue; }
      if (/Shoes|Sneakers|Heels/.test(p)) { me.visible = false; continue; }
      continue;
    }
    if (/Hair/.test(p)) { me.visible = !!o.keepHair; continue; }
    if (/Eyelash/.test(p)) continue;
    if (/Suit|Tie|Belt/.test(p)) { me.visible = false; continue; }
    if (/Shirt|Tops/.test(p)) {
      if (female) me.material = fold(mat, linen);
      else if (outfit === 'soldier') me.material = fold(mat, 0xd8c8a0);
      else me.material = fold(mat, new THREE.Color(skin).multiply(SKIN_TINT), 0.6); // torso nu, no mesmo tom da pele texturizada
      continue;
    }
    if (/Pants|Shorts|Bottoms/.test(p)) { me.material = o.bareLegs ? fold(mat, new THREE.Color(skin).multiply(SKIN_TINT), 0.6) : fold(mat, linen, 0.95); continue; }
    if (/Shoes|Sneakers|Heels/.test(p)) { me.visible = false; continue; } // trocados por pés com sandália (abaixo)
  }

  const hasHair = meshes.some((me) => /Hair/.test(me.name) && me.visible);
  // prende um objeto a um osso, a partir de posição/rotação no espaço do modelo (pose T)
  const attach = (bone, obj, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => {
    const b = bones[bone]; if (!b) return obj;
    const want = new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...scale));
    const local = new THREE.Matrix4().multiplyMatrices(rootInv, b.matrixWorld).invert().multiply(want);
    local.decompose(obj.position, obj.quaternion, obj.scale);
    obj.traverse((c) => { if (c.isMesh) c.castShadow = true; });
    b.add(obj);
    return obj;
  };
  const hp = bonePos('Head');
  const HC = new THREE.Vector3(0, (hp.y + headTop) / 2 + 0.01, hp.z + 0.01); // centro do crânio
  const headPart = (geo, mat, off, rot, sc) => attach('Head', new THREE.Mesh(geo, mat), HC.clone().add(new THREE.Vector3(...off)), rot, sc);
  const R = (headTop - HC.y) * 1.02; // "raio" do crânio
  const cap = (mat, sc = [1, 1, 1], off = [0, 0.015, -0.01], cut = 0.52) =>
    headPart(new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * cut), mat, off, [0, 0, 0], [R * 0.86 * sc[0], R * 1.02 * sc[1], R * 1.02 * sc[2]]);

  // contorno real da cabeça (rosto + cabelo) na pose T, numa faixa 'below' abaixo do topo: largura, profundidade e centro
  const headFit = (below) => {
    const hb = bonePos('Head'), v = new THREE.Vector3();
    const pts = [];
    for (const me of meshes) {
      if (!/Body|Hair/.test(me.name) || !me.visible) continue;
      const pa = me.geometry.attributes.position;
      const toModel = new THREE.Matrix4().multiplyMatrices(rootInv, me.matrixWorld);
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); me.applyBoneTransform(i, v); v.applyMatrix4(toModel);
        if (v.y > hb.y - 0.02 && Math.abs(v.x - hb.x) < 0.16 && Math.abs(v.z - hb.z) < 0.17) pts.push(v.clone());
      }
    }
    const top = pts.reduce((t, q) => Math.max(t, q.y), -Infinity);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of pts) if (q.y > top - below - 0.025 && q.y < top - below + 0.025) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
    return { top, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
  };
  const hair = hairStyle;
  // o cabelo curto feito na medida real da cabeça (no Brian o osso do alto da cabeça fica abaixo do crânio: a calota pelo osso sumia dentro)
  const hairCap = (mat, h = 0.115, grow = 0.01) => { const fit = headFit(0.1), g = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), mat); attach('Head', g, new THREE.Vector3(fit.cx, fit.top - 0.1, fit.cz - 0.012), [-0.3, 0, 0], [fit.rx + grow, h, fit.rz + grow + 0.002]); return fit; };
  const black = m(0x15100c, { roughness: 0.85 });
  switch (hair) {
    case 'short': cap(black, [1.06, 1, 1.06]); break;
    case 'long':
      cap(black, [1.12, 1.06, 1.1], [0, 0.015, -0.015], 0.6);
      headPart(new THREE.BoxGeometry(R * 1.75, R * 2.2, R * 0.8), black, [0, -R * 1.05, -R * 0.55]);
      for (const s of [-1, 1]) headPart(new THREE.BoxGeometry(R * 0.42, R * 2.0, R * 0.42), black, [s * R * 0.82, -R * 1.1, R * 0.3]);
      headPart(new THREE.TorusGeometry(R * 0.92, R * 0.06, 5, 22), gold(), [0, R * 0.45, -0.005], [Math.PI / 2, 0, 0], [1, 1.12, 1]);
      break;
    case 'queen': { // peruca longa, coroa de abutre (asas de ouro caindo pelos lados), módio com duas plumas e ureu
      cap(black, [1.12, 1.06, 1.1], [0, 0.015, -0.015], 0.6);
      headPart(new THREE.BoxGeometry(R * 1.75, R * 2.2, R * 0.8), black, [0, -R * 1.05, -R * 0.55]);
      for (const s of [-1, 1]) headPart(new THREE.BoxGeometry(R * 0.42, R * 2.0, R * 0.42), black, [s * R * 0.82, -R * 1.1, R * 0.3]);
      const vg = m(0xffffff, { map: stripeTex('vulture'), metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
      cap(vg, [1.17, 1.1, 1.15], [0, 0.02, -0.015], 0.42);
      for (const s of [-1, 1]) headPart(new THREE.BoxGeometry(R * 0.08, R * 1.3, R * 1.5), vg, [s * R * 1.0, -R * 0.35, -R * 0.15], [0, 0, s * 0.08]);
      headPart(new THREE.CylinderGeometry(R * 0.55, R * 0.5, R * 0.45, 20), gold(), [0, R * 1.05, -R * 0.05]); // módio
      for (const s of [-1, 1]) headPart(new THREE.BoxGeometry(R * 0.5, R * 2.8, R * 0.04), m(0xffffff, { map: stripeTex('plume'), roughness: 0.6, side: THREE.DoubleSide }), [s * R * 0.26, R * 2.55, -R * 0.05], [0, 0, -s * 0.06]);
      headPart(new THREE.CylinderGeometry(0.011, 0.018, 0.065, 6), gold(), [0, R * 0.85, R * 0.98], [0.35, 0, 0]); // ureu
      headPart(new THREE.SphereGeometry(0.018, 8, 6), gold(), [0, R * 0.62, R * 1.02]); // cabeça do abutre
    } break;
    case 'sidelock': headPart(new THREE.CylinderGeometry(0.014, 0.02, 0.18, 6), black, [R * 0.82, -R * 0.55, 0], [0, 0, 0.15]); break;
    case 'khat': {
      const cl = m(o.khat ?? 0xe8dcc0, { roughness: 0.95 });
      cap(cl, [1.14, 1.06, 1.16], [0, 0.015, -0.02], 0.6);
      headPart(new THREE.BoxGeometry(R * 1.2, R * 1.4, R * 0.55), cl, [0, -R * 1.0, -R * 0.85], [0.25, 0, 0]);
    } break;
    case 'nemes': case 'khepresh': {
      if (hair === 'nemes') {
        const nm = m(0xffffff, { map: TEX.nemes, roughness: 0.55 });
        cap(nm, [1.24, 1.12, 1.16], [0, 0.02, -0.01], 0.62);
        for (const s of [-1, 1]) headPart(new THREE.BoxGeometry(R * 0.5, R * 2.0, R * 0.28), nm, [s * R * 0.95, -R * 1.25, R * 0.35]);
        headPart(new THREE.BoxGeometry(R * 1.2, R * 1.8, R * 0.55), nm, [0, -R * 1.2, -R * 0.9]);
      } else headPart(new THREE.SphereGeometry(1, 18, 14), m(0x1f3f8c, { roughness: 0.35, metalness: 0.3 }), [0, R * 0.6, -R * 0.2], [0.15, 0, 0], [R * 1.1, R * 1.6, R * 1.35]);
      headPart(new THREE.CylinderGeometry(0.011, 0.018, 0.065, 6), gold(), [0, R * 0.95, R * 0.95], [0.35, 0, 0]);
      headPart(new THREE.CylinderGeometry(0.016, 0.011, 0.09, 6), m(0x2c5d9c), [0, -R * 1.05, R * 0.75], [0.2, 0, 0]);
      if (o.crown === 'pschent') {
        const red = m(0xa8261c, { roughness: 0.5 }), white = m(0xf3efe4, { roughness: 0.55 });
        headPart(new THREE.CylinderGeometry(R * 1.02, R * 1.12, R * 0.95, 24, 1, false), red, [0, R * 1.25, -R * 0.08]); // o cesto da coroa vermelha
        headPart(new THREE.BoxGeometry(R * 0.85, R * 2.1, R * 0.32), red, [0, R * 2.05, -R * 0.92], [-0.08, 0, 0]); // a haste de trás
        headPart(new THREE.TorusGeometry(R * 0.26, R * 0.045, 6, 14, Math.PI * 1.6), gold(), [0, R * 1.95, R * 0.72], [0, Math.PI / 2, 0.4]); // a espiral
        const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(R * (0.78 - 0.42 * t + 0.18 * Math.sin(t * Math.PI)), R * 2.5 * t)); }
        headPart(new THREE.LatheGeometry(pts, 22), white, [0, R * 1.5, -R * 0.12]); // a coroa branca, bulbosa, saindo de dentro
        headPart(new THREE.SphereGeometry(R * 0.22, 12, 10), white, [0, R * 4.0, -R * 0.12]);
        headPart(new THREE.CylinderGeometry(0.014, 0.022, 0.08, 6), gold(), [0, R * 1.55, R * 1.06], [0.25, 0, 0]); // a naja (ureu) na testa da coroa
      }
    } break;
    case 'fedora': {
      // chapéu feito na medida da cabeça: mede os vértices reais de rosto e cabelo (pose T) na altura da fita
      const fit = headFit(0.13);
      if (HAT) { // chapéu modelado, escalado para a copa abraçar a cabeça com 1 cm de folga
        const sL = (fit.rz * 2 + 0.02) / HAT.len, sW = (fit.rx * 2 + 0.02) / HAT.wid, sH = (sL + sW) / 2;
        const inner = HAT.scene.clone(); inner.position.set(-HAT.cx, -HAT.baseY, -HAT.cz);
        const scaler = new THREE.Group(); scaler.add(inner);
        if (HAT.alongX) scaler.scale.set(sL, sH, sW); else scaler.scale.set(sW, sH, sL);
        const hat = new THREE.Group(); hat.add(scaler);
        attach('Head', hat, new THREE.Vector3(fit.cx, fit.top - 0.074, fit.cz - 0.006), [0.05, HAT.alongX ? Math.PI / 2 : 0, 0]); // fundo como o do Indiana Jones: aba logo acima das sobrancelhas, um pouco caída na frente
        break;
      }
      const felt = m(0x6b4a2e, { roughness: 0.85 });
      const band = m(0x2a1a0e, { roughness: 0.7 });
      const rx = fit.rx + 0.01, rz = fit.rz + 0.01, yB = fit.top - 0.115, hC = fit.top + 0.02 - yB; // fita logo acima das sobrancelhas
      const hat = new THREE.Group();
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.92, rx, hC, 36), felt); crown.position.y = hC / 2; crown.scale.z = rz / rx;
      const dent = new THREE.Mesh(new THREE.BoxGeometry(rx * 0.22, 0.02, rz * 1.2), m(0x5a3d24, { roughness: 0.85 })); dent.position.y = hC - 0.006; // vinco da copa
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.015, rx * 1.02, 0.03, 36, 1, true), band); ribbon.position.y = 0.022; ribbon.scale.z = rz / rx;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.75, rx * 1.8, 0.012, 40), felt); brim.position.y = 0.004; brim.scale.z = rz / rx;
      hat.add(crown, dent, ribbon, brim);
      attach('Head', hat, new THREE.Vector3(fit.cx, yB, fit.cz), [0.04, 0, 0]); // aba levemente baixa na frente
    } break;
    case 'up': { // cabelo preso num coque, com fita (mulheres gregas)
      const hc = m(o.hairColor ?? 0x2a1c14, { roughness: 0.85 });
      cap(hc, [1.1, 1.04, 1.1], [0, 0.015, -0.015], 0.58);
      headPart(new THREE.SphereGeometry(R * 0.5, 14, 10), hc, [0, R * 0.2, -R * 1.0]);
      headPart(new THREE.TorusGeometry(R * 0.9, R * 0.05, 5, 22), m(o.ribbon ?? 0x8e2c22, { roughness: 0.7 }), [0, R * 0.42, -0.01], [Math.PI / 2 - 0.12, 0, 0], [1, 1.14, 1]);
    } break;
    case 'veil': { // véu de linho sobre o cabelo preso (sacerdotisas e senhoras na rua)
      const hc = m(o.hairColor ?? 0x2a1c14, { roughness: 0.85 });
      cap(hc, [1.1, 1.04, 1.1], [0, 0.015, -0.015], 0.58);
      const vm = m(o.veilColor ?? 0xf2ecdc, { roughness: 0.95, side: THREE.DoubleSide });
      cap(vm, [1.2, 1.12, 1.2], [0, 0.02, -0.03], 0.55);
      // o pano cai pela nuca até os ombros, rente à cabeça (antes era um tubo largo e reto em volta da cabeça: parecia um balde)
      headPart(new THREE.CylinderGeometry(R * 1.08, R * 1.55, R * 2.0, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8), vm, [0, -R * 0.65, -R * 0.42], [-0.3, 0, 0], [1, 1, 0.85]); // (inclinado para trás: deita sobre a nuca e os ombros)
    } break;
    case 'natural': case 'bald': if (br && hair === "natural" && (!hasHair || !female)) hairCap(m(o.hairColor ?? 0x15100c, { roughness: 0.85 })); break;
    case 'tricorne': case 'chapeu': case 'palha': case 'rabicho': { // o cabelo preso atrás com a fita (rabicho) e, por cima, o chapéu
      const hc = m(o.hairColor ?? 0x15100c, { roughness: 0.85 }); if (!hasHair || (br && !female)) hairCap(hc); // (o cabelo do modelo, ou o feito por cima quando o corpo é careca; o rabicho preso com a fita)
      headPart(new THREE.CylinderGeometry(0.012, 0.016, 0.1, 6), hc, [0, -R * 0.55, -R * 0.98], [0.35, 0, 0]); headPart(new THREE.BoxGeometry(0.05, 0.02, 0.01), m(0x0e0c0c), [0, -R * 0.42, -R * 1.0], [0.3, 0, 0]);
      if (hair === 'rabicho') break;
      const fit = headFit(0.13), rx = fit.rx + 0.012, rz = fit.rz + 0.012, yB = fit.top - 0.1, hat = new THREE.Group();
      if (hair === 'tricorne') { // tricórnio: a copa e a aba virada para cima em três lados, com a ponta para a frente
        const felt = m(o.hatColor ?? 0x15120f, { roughness: 0.85, side: THREE.DoubleSide });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.9, rx, 0.11, 22), felt); crown.position.y = 0.055; crown.scale.z = rz / rx; hat.add(crown);
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(rx * 2.45, rx * 2.15, 0.085, 3, 1, true), felt); wall.position.y = 0.035; hat.add(wall);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(rx * 2.15, rx * 2.15, 0.012, 3), felt); base.position.y = -0.004; hat.add(base);
        if (o.trim) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(rx * 2.47, rx * 2.45, 0.014, 3, 1, true), m(o.trim, { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); tr.position.y = 0.08; hat.add(tr); } // (o galão da beira, nos oficiais)
        hat.scale.set(0.82, 1, 0.82 * rz / rx);
      } else { // chapéu de feltro de aba larga (tropeiros, padres, gente da roça) ou de palha
        const straw = hair === 'palha', mat2 = m(straw ? 0xc8a868 : o.hatColor ?? 0x3a2a1e, { roughness: straw ? 1 : 0.85, side: THREE.DoubleSide });
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(rx * 0.86, rx, straw ? 0.1 : 0.12, 22), mat2); crown.position.y = straw ? 0.05 : 0.06; crown.scale.z = rz / rx; hat.add(crown);
        const top = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat2); top.scale.set(rx * 0.86, 0.025, rz * 0.86); top.position.y = straw ? 0.1 : 0.12; hat.add(top);
        const brim = new THREE.Mesh(straw ? new THREE.CylinderGeometry(rx * 1.05, rx * 2.4, 0.08, 26, 1, true) : new THREE.CylinderGeometry(rx * 2.3, rx * 2.3, 0.012, 28), mat2); brim.position.y = straw ? -0.02 : 0.004; brim.scale.z = rz / rx; hat.add(brim);
        if (!straw) { const band = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.01, rx * 1.02, 0.026, 22, 1, true), m(0x120e0a)); band.position.y = 0.02; band.scale.z = rz / rx; hat.add(band); }
      }
      attach('Head', hat, new THREE.Vector3(fit.cx, yB, fit.cz), [0.04, 0, 0]);
    } break;
    case 'barrete': case 'lenco': { // o barrete de lã dos trabalhadores e o lenço amarrado na cabeça
      const cm = m(o.hatColor ?? 0x8a2a20, { roughness: 0.95 });
      if (hair === 'barrete') { const fit = hairCap(cm, 0.15, 0.02); attach('Head', new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 6, 22), cm), new THREE.Vector3(fit.cx, fit.top - 0.085, fit.cz - 0.014), [Math.PI / 2 - 0.3, 0, 0], [fit.rx + 0.024, fit.rz + 0.026, 0.2]); }
      else { const fit = hairCap(cm, 0.12, 0.016); attach('Head', new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), cm), new THREE.Vector3(fit.cx, fit.top - 0.11, fit.cz - fit.rz - 0.01)); for (const s of [-1, 1]) attach('Head', new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.012), cm), new THREE.Vector3(fit.cx + s * 0.025, fit.top - 0.16, fit.cz - fit.rz - 0.012), [0.2, 0, s * 0.3]); }
    } break;
    case 'torco': case 'mantilha': { // o torço (o pano enrolado, com a volta na testa e o nó no alto) e a mantilha (cai pela nuca até os ombros)
      const fit = headFit(0.09), rx = fit.rx + 0.022, rz = fit.rz + 0.022, yb = fit.top - 0.085, tor = hair === 'torco', ac = o.headAccent || '#2a3a7a';
      const mat = tor ? m(0xffffff, { map: fioTex('#' + new THREE.Color(o.headColor ?? 0xf2ece0).getHexString(), o.headPattern === 'shima' ? [[0, 0.12, ac], [0.5, 0.62, ac]] : null), roughness: 0.95, side: THREE.DoubleSide }) : m(0x1a161a, { roughness: 0.7, side: THREE.DoubleSide });
      const g = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), mat); dome.scale.set(rx * (tor ? 1.06 : 1), tor ? 0.13 : 0.128, rz * (tor ? 1.06 : 1)); g.add(dome);
      if (tor) { const w = new THREE.Mesh(new THREE.TorusGeometry(rx, 0.02, 8, 28), mat); w.rotation.x = Math.PI / 2; w.scale.set(1, rz / rx, 1); w.position.y = 0.012; g.add(w); const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat); k.position.set(0, 0.12, 0.035); k.scale.set(1.3, 0.75, 1); g.add(k); }
      else { const d = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.0, rx * 1.55, 0.3, 26, 1, true, 0.8, Math.PI * 2 - 1.6), mat); d.position.set(0, -0.15, -0.008); d.scale.z = rz / rx; g.add(d); }
      attach('Head', g, new THREE.Vector3(fit.cx, yb, fit.cz - 0.01), [-0.22, 0, 0]); // (inclinado para trás: a testa e os olhos livres)
    } break;
    case 'chonmage': case 'ronin': { // o alto da cabeça raspado (sakayaki) com o cabelo dos lados e o topete dobrado para a frente (no rōnin, a cabeça não é raspada)
      const hc = m(o.hairColor ?? 0x120e0c, { roughness: 0.7 });
      if (hair === 'ronin') cap(hc, [1.05, 1, 1.06]);
      else headPart(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.26), hc, [0, 0.015, -0.012], [0, 0, 0], [R * 0.9, R * 1.02, R * 1.06]);
      headPart(new THREE.CylinderGeometry(0.018, 0.022, 0.12, 8), hc, [0, R * 1.0, 0.0], [Math.PI / 2 - 0.15, 0, 0]);
      headPart(new THREE.CylinderGeometry(0.021, 0.021, 0.015, 8), m(0xf2ede0), [0, R * 0.98, -0.045], [Math.PI / 2, 0, 0]); // a fitinha de papel (motoyui)
    } break;
    case 'shimada': { // o penteado shimada das moças de Edo: o cabelo puxado para cima, o coque dobrado no alto, o pente e os grampos
      const hc = m(0x0e0a08, { roughness: 0.5 });
      cap(hc, [1.06, 1.04, 1.08]);
      headPart(new THREE.SphereGeometry(1, 14, 10), hc, [0, R * 1.05, -R * 0.25], [0.3, 0, 0], [R * 0.6, R * 0.32, R * 0.5]);
      headPart(new THREE.SphereGeometry(1, 12, 8), hc, [0, R * 0.55, -R * 0.95], [0, 0, 0], [R * 0.65, R * 0.4, R * 0.35]);
      headPart(new THREE.BoxGeometry(0.11, 0.035, 0.01), m(0x6a2a1a, { roughness: 0.4 }), [0, R * 0.95, R * 0.25], [0.5, 0, 0]); // o pente de laca (kushi)
      for (const sd of [-1, 1]) headPart(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 5), m(0xd8b84a, { metalness: 0.8, roughness: 0.3 }), [sd * 0.05, R * 1.0, -R * 0.1], [0, 0, Math.PI / 2 + sd * 0.4]); // os grampos (kanzashi)
    } break;
    default: break; // careca (sacerdotes)
  }

  if (o.beard) {
    const g = beardGeometry(meshes, rootInv, bonePos('Head'), o.beard);
    if (g) { const bm = m(o.beardColor ?? o.hairColor ?? 0x3a2a1e, { map: beardTex(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }); attach('Head', new THREE.Mesh(g, bm), new THREE.Vector3(0, 0, 0)); }
  }

  // ---- saiotes, vestidos e detalhes presos ao quadril e ao peito
  const hips = bonePos('Hips');
  const hipsPart = (geo, mat, dy, rot, sc) => attach('Hips', new THREE.Mesh(geo, mat), new THREE.Vector3(0, hips.y + dy, hips.z + 0.01), rot, sc);
  const linenM = m(linen, { roughness: 0.95, side: THREE.DoubleSide });
  // tecido que veste o quadril e acompanha as coxas: malha com pele (skin) no mesmo esqueleto do corpo.
  // Cada vértice segue o quadril na cintura e, descendo, cada vez mais a coxa do seu lado (no meio, as duas).
  // o tecido usa o esqueleto de uma malha que tenha os ossos do quadril e das coxas (no Brian, o corpo só tem cabeça e mãos)
  const hasLegs = (me) => ['Hips', 'LeftUpLeg', 'RightUpLeg'].every((n) => me.skeleton.bones.some((b) => b.name.replace(/^mixamorig\d*:?/, '') === n));
  const ref = meshes.find((me) => /Body/.test(me.name) && hasLegs(me)) || meshes.find(hasLegs) || meshes.find((me) => /Body/.test(me.name)) || meshes[0];
  const skel = ref.skeleton;
  const bi = (n) => skel.bones.findIndex((b) => b.name.replace(/^mixamorig\d*:?/, '') === n);
  const iH = bi('Hips'), iL = bi('LeftUpLeg'), iR = bi('RightUpLeg');
  const xL = bones.LeftUpLeg ? Math.sign(bonePos('LeftUpLeg').x - hips.x) || 1 : 1;
  // as malhas vêm quantizadas e a desquantização mora nas boneInverses: na pose T, um vértice cru v vai para
  // (osso do quadril no modelo) × boneInverse × bindMatrix × v. A inversa disso leva o tecido para o espaço cru.
  const toRef = iH >= 0 ? new THREE.Matrix4().multiplyMatrices(rootInv, skel.bones[iH].matrixWorld).multiply(skel.boneInverses[iH]).multiply(ref.bindMatrix).invert() : new THREE.Matrix4();
  const cloth = (geo, mat, dy, follow = 0.85) => {
    const g = geo.clone();
    g.translate(hips.x, hips.y + dy, hips.z + 0.01);
    const p = g.attributes.position, n = p.count;
    const yTop = hips.y + dy;
    g.computeBoundingBox();
    const span = yTop - g.boundingBox.min.y;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = THREE.MathUtils.clamp((yTop - p.getY(i)) / span, 0, 1);
      const s = THREE.MathUtils.clamp(((p.getX(i) - hips.x) * xL) / 0.11, -1, 1); // +1 lado esquerdo
      const leg = follow * THREE.MathUtils.smoothstep(t, 0.05, 1);
      const wL = leg * (0.5 + 0.5 * s), wR = leg * (0.5 - 0.5 * s);
      si.set([iH, iL, iR, iH], i * 4); sw.set([1 - wL - wR, wL, wR, 0], i * 4);
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.applyMatrix4(toRef);
    const sm = new THREE.SkinnedMesh(g, mat);
    sm.castShadow = true; sm.receiveShadow = true;
    sm.position.copy(ref.position); sm.quaternion.copy(ref.quaternion); sm.scale.copy(ref.scale);
    ref.parent.add(sm);
    sm.bind(skel, ref.bindMatrix);
    return sm;
  };
  const useCloth = iH >= 0 && iL >= 0 && iR >= 0;
  let skirt = null; // saiote de tecido (sentado, some: o linho justo nas coxas dobra melhor com as pernas)
  // cinto de linho dobrado com a ponta do nó caindo na frente (shendyt)
  const belt = () => {
    hipsPart(new THREE.CylinderGeometry(0.163, 0.168, 0.05, 32, 1, true), linenM, 0.035, [0, 0, 0], [1, 1, 0.88]);
    hipsPart(new THREE.BoxGeometry(0.05, 0.13, 0.012), linenM, -0.03, [-0.12, 0, 0]).position.z += 0.15;
  };
  // tecido grego: textura com a barra (meandro) na bainha
  const hex = (c) => '#' + new THREE.Color(c).getHexString();
  const clothMat = TEX && TEX.cloth ? m(0xffffff, { map: TEX.cloth(hex(clothColor), o.border == null ? null : hex(o.border)), roughness: 0.95, side: THREE.DoubleSide }) : m(clothColor, { roughness: 0.95, side: THREE.DoubleSide });
  const plainCloth = m(clothColor, { roughness: 0.95, side: THREE.DoubleSide });
  const cord = (y, color = 0x6a4a2a) => hipsPart(new THREE.TorusGeometry(0.168, 0.008, 5, 28), m(color, { roughness: 0.8 }), y, [Math.PI / 2, 0, 0], [1, 0.86, 1]);
  switch (outfit) {
    case 'chiton': case 'hoplite':
      if (useCloth) skirt = cloth(clothGeometry('chiton', CHITON, 30), clothMat, -0.04, 0.85); cord(0.05); break;
    case 'exomis':
      if (useCloth) cloth(clothGeometry('exomis', CHITON.slice(0, 5), 22), plainCloth, -0.04); cord(0.05, 0x5a4030); break;
    case 'himation': {
      if (useCloth) skirt = cloth(clothGeometry('himation', LONGROBE, 34), clothMat, -0.04, 0.72);
      // o manto passa pelo ombro esquerdo e atravessa o peito em diagonal
      const ch = bones.Spine2 ? bonePos('Spine2') : hips.clone().add(new THREE.Vector3(0, 0.35, 0));
      attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.2, 0.46, 36, 1, true), clothMat), new THREE.Vector3(0, ch.y - 0.1, ch.z + 0.005), [0, 0, -0.42 * xL], [1, 1, 0.8]);
    } break;
    case 'peplos': {
      if (useCloth) skirt = cloth(clothGeometry('peplos', PEPLOS, 36), clothMat, -0.04, 0.78); // (sentada, some como as outras saias: senão vira um disco duro em volta do colo)
      // dobra de cima do peplo (apoptygma), caindo até a cintura, e o cinto
      const ch = bones.Spine2 ? bonePos('Spine2') : hips.clone().add(new THREE.Vector3(0, 0.35, 0));
      attach('Spine1', new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.182, 0.17, 32, 1, true), plainCloth), new THREE.Vector3(0, hips.y + 0.17, hips.z + 0.015), [0, 0, 0], [1, 1, 0.8]);
      cord(0.08, o.border ?? 0x8e2c22);
      void ch;
    } break;
    case 'kilt': case 'soldier': case 'pharaoh':
      if (useCloth) { skirt = cloth(clothGeometry('kilt', KILT), linenM, -0.04); belt(); } else hipsPart(new THREE.CylinderGeometry(0.18, 0.24, 0.5, 24, 1, true), linenM, -0.2);
      break;
    case 'worker':
      if (useCloth) cloth(clothGeometry('worker', KILT.slice(0, 5), 20), linenM, -0.04); else hipsPart(new THREE.CylinderGeometry(0.175, 0.23, 0.42, 22, 1, true), linenM, -0.16);
      break;
    case 'longkilt': case 'priest':
      if (useCloth) { cloth(clothGeometry('longkilt', LONGKILT, 30), linenM, -0.04, 0.8); belt(); } else hipsPart(new THREE.CylinderGeometry(0.175, 0.26, 0.86, 22, 1, true), linenM, -0.35);
      break;
    case 'dress': { // kalasíris: linho plissado justo na cintura, solto nas pernas, com faixa colorida
      if (useCloth) cloth(clothGeometry('dress', DRESS, 34), linenM, -0.04, 0.8); else hipsPart(clothGeometry('dress', DRESS, 34), linenM, -0.04);
      hipsPart(new THREE.CylinderGeometry(0.158, 0.162, 0.045, 28, 1, true), m(o.sash ?? 0xa8402c, { roughness: 0.8, side: THREE.DoubleSide }), 0.06, [0, 0, 0], [1, 1, 0.86]);
    } break;
  }
  // ---- Japão: o quimono (gola cruzada, o lado esquerdo por cima), o obi e as peças de cada ofício
  if (jp) {
    const hx = '#' + new THREE.Color(clothColor).getHexString();
    const kMat = m(0xffffff, { map: kimonoTex(hx, o.pattern || 'plain', o.accent || '#1a1a22'), roughness: 0.95, side: THREE.DoubleSide });
    const long = outfit !== 'farmer' && outfit !== 'pilgrim';
    const robe = outfit === 'samurai' || outfit === 'kannushi' ? m(0xffffff, { map: kimonoTex('#' + new THREE.Color(o.hakama ?? (outfit === 'kannushi' ? 0x8aa0c8 : 0x4a4a56)).getHexString(), outfit === 'samurai' ? 'shima' : 'plain', '#22222a'), roughness: 0.95, side: THREE.DoubleSide }) : kMat;
    if (useCloth) skirt = cloth(clothGeometry(outfit, long ? LONGROBE : CHITON, 34), robe, -0.04, outfit === 'samurai' || outfit === 'kannushi' ? 0.9 : 0.72);
    const ch = bones.Spine2 ? bonePos('Spine2') : hips.clone().add(new THREE.Vector3(0, 0.35, 0)), nk = bones.Neck ? bonePos('Neck') : ch.clone().add(new THREE.Vector3(0, 0.16, 0));
    // o corpo do quimono: um tubo de tecido do peito à cintura, por cima da camiseta do modelo (a silhueta reta do quimono)
    attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.178, 0.5, 30, 1, true), kMat), new THREE.Vector3(0, ch.y - 0.1, ch.z + 0.004), [0, 0, 0], [1, 1, 0.8]);
    // as mangas largas (sode): até o punho, com o bolso pendurado embaixo (tamoto)
    const along = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); const e = new THREE.Euler().setFromQuaternion(q); return { mid: a.clone().add(b).multiplyScalar(0.5), L, rot: [e.x, e.y, e.z] }; };
    for (const sd of ['Left', 'Right']) {
      if (!bones[sd + 'Arm'] || !bones[sd + 'ForeArm'] || !bones[sd + 'Hand']) continue;
      const sh = bonePos(sd + 'Arm'), el = bonePos(sd + 'ForeArm'), wr = bonePos(sd + 'Hand');
      const u = along(sh.clone().lerp(el, 0.18), el); attach(sd + 'Arm', new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, u.L + 0.04, 14, 1, true), kMat), u.mid, u.rot); // (começa depois do ombro: sem ombreira dura)
      const v = along(el, wr.clone().lerp(el, 0.12)); const sl = new THREE.Group();
      sl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, v.L, 14, 1, true), kMat));
      const qi = new THREE.Quaternion().setFromEuler(new THREE.Euler(...v.rot)).invert(); const bag = new THREE.Mesh(new THREE.BoxGeometry(v.L * 0.95, 0.2, 0.025), kMat); bag.position.set(0, -0.11, 0).applyQuaternion(qi); bag.quaternion.copy(qi); sl.add(bag); // (o bolso cai para baixo do braço, na pose T)
      attach(sd + 'ForeArm', sl, v.mid, v.rot);
    }
    // a gola (eri): duas faixas que descem dos lados do pescoço e se cruzam abaixo do peito (o lado esquerdo por cima)
    const eriC = m(o.eri ?? 0xf2ede0, { roughness: 0.9, side: THREE.DoubleSide });
    { const yT = nk.y - 0.01, yB = ch.y - 0.12, zF = ch.z + 0.142;
      for (const sd of [1, -1]) { const a = new THREE.Vector3(sd * 0.065, yT, zF - 0.03), b = new THREE.Vector3(-sd * 0.03, yB, zF), g = along(a, b);
        attach('Spine2', new THREE.Mesh(new THREE.BoxGeometry(0.05, g.L, 0.012), eriC), g.mid.add(new THREE.Vector3(0, 0, sd === xL ? 0.006 : 0)), g.rot); } }
    // o obi: largo e com o laço atrás nas mulheres; estreito, de homem, nos outros
    const obiC = m(o.obi ?? (female ? 0xb8862a : 0x3a2a22), { roughness: 0.8, side: THREE.DoubleSide });
    if (female) { hipsPart(new THREE.CylinderGeometry(0.172, 0.178, 0.2, 30, 1, true), obiC, 0.16, [0, 0, 0], [1, 1, 0.86]); attach('Hips', new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.09), obiC), new THREE.Vector3(0, hips.y + 0.17, hips.z - 0.17)); } // o laço do obi, nas costas (taiko)
    else if (outfit !== 'monk') hipsPart(new THREE.CylinderGeometry(0.168, 0.172, 0.07, 30, 1, true), obiC, 0.06, [0, 0, 0], [1, 1, 0.86]);
    if (outfit === 'samurai' && o.formal) for (const sd of [-1, 1]) attach('Spine2', new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.24), robe), new THREE.Vector3(sd * 0.2, nk.y - 0.05, ch.z), [0, 0, sd * 0.25]); // as asas do kamishimo (kataginu)
    if (outfit === 'merchant' || o.haori) { const hm = m(o.haoriColor ?? 0x2a2a30, { roughness: 0.9, side: THREE.DoubleSide }); attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.205, 0.62, 30, 1, true, 0.35, Math.PI * 2 - 0.7), hm), new THREE.Vector3(0, ch.y - 0.2, ch.z), [0, 0, 0], [1, 1, 0.84]); } // o haori aberto na frente
    if (outfit === 'monk') { const kesa = m(o.kesa ?? 0x8a6a2a, { roughness: 0.9, side: THREE.DoubleSide }); attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.19, 0.12, 30, 1, true), kesa), new THREE.Vector3(0, ch.y - 0.06, ch.z + 0.004), [0, 0, 0.62 * xL], [1, 1, 0.84]); attach('Spine2', new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.01), kesa), new THREE.Vector3(-xL * 0.06, ch.y - 0.14, ch.z + 0.15)); } // o kesa: a faixa do ombro esquerdo ao quadril e o painel (rakusu) no peito
    if (outfit === 'pilgrim') hipsPart(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 30, 1, true), m(0xf6f2ea, { roughness: 0.9, side: THREE.DoubleSide }), 0.06, [0, 0, 0], [1, 1, 0.86]);
  }
  if (br) { // o que é de torno ou de tubo: as abas da casaca, a batina, a saia e o avental; as meias e o cano das botas
    // (o que segue o corpo — colete, gola, talabarte, pano da costa, torço, mantilha — é moldado em roupas.js, dressMinas)
    const wm = (c, stripes = null) => m(0xffffff, { map: fioTex('#' + new THREE.Color(c).getHexString(), stripes), roughness: 0.94, side: THREE.DoubleSide });
    const along = (a, b) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); const e = new THREE.Euler().setFromQuaternion(q); return { mid: a.clone().add(b).multiplyScalar(0.5), L, rot: [e.x, e.y, e.z] }; };
    // tubo na canela (meias ou cano da bota): do joelho (t0) ao tornozelo (t1); rA no tornozelo, rK no joelho
    const shin = (mat, rA, rK, t0, t1, cuff) => { for (const sd of ['Left', 'Right']) { const k = sd + 'Leg', f = sd + 'Foot'; if (!bones[k] || !bones[f]) continue; const a = bonePos(k), b = bonePos(f), u = along(a.clone().lerp(b, t0), a.clone().lerp(b, t1));
      attach(k, new THREE.Mesh(new THREE.CylinderGeometry(rA, rK, u.L, 14, 1, true), mat), u.mid, u.rot, [1, 1, 0.92]);
      if (cuff) { const c = along(a.clone().lerp(b, t0 - 0.06), a.clone().lerp(b, t0 + 0.08)); attach(k, new THREE.Mesh(new THREE.CylinderGeometry(rK + 0.008, rK + 0.012, c.L, 14, 1, true), cuff), c.mid, c.rot, [1, 1, 0.92]); } } };
    if ((outfit === 'casaca' || outfit === 'dragao') && useCloth) cloth(clothSeg('casaca', COAT, 0.62, Math.PI * 2 - 1.24), wm(o.coat ?? 0x2a2a38), -0.02, 0.5); // as abas da casaca até o joelho, abertas na frente
    if (o.stockings) shin(m(o.stockings, { roughness: 0.85, side: THREE.DoubleSide }), 0.046, 0.064, -0.06, 0.96); // as meias até acima do joelho (o calção acaba ali)
    if (o.boots) shin(m(o.boots, { roughness: 0.55, side: THREE.DoubleSide }), 0.06, 0.074, -0.04, 1.0, m(o.boots, { roughness: 0.55, side: THREE.DoubleSide })); // as botas de cano alto
    if (outfit === 'padre' && useCloth) skirt = cloth(clothGeometry('batina', LONGROBE, 30), wm(0x141214), -0.04, 0.72); // a batina até os pés
    if (outfit === 'saia') { const ac = o.accent || '#2a2a3a', sm = wm(o.skirt ?? 0x6a4a3a, o.pattern === 'shima' ? [[0, 0.08, ac], [0.25, 0.33, ac], [0.5, 0.58, ac], [0.75, 0.83, ac]] : null);
      if (useCloth) skirt = cloth(clothGeometry('saia', SAIA, 30), sm, -0.04, 0.76); else hipsPart(clothGeometry('saia', SAIA, 30), sm, -0.04); // a saia comprida, rodada
      if (o.apron && useCloth) cloth(clothSeg('avental', APRON, -0.7, 1.4), wm(o.apron), -0.03, 0.7); } // o avental de algodão, só na frente
  }
  let tail = null; // cauda de touro cerimonial (some quando o rei está sentado)
  if (outfit === 'pharaoh') {
    // avental de ouro plissado na frente do saiote, cauda de touro cerimonial atrás e braceletes
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 0.38, 3, 1, true, -Math.PI / 6, Math.PI / 3), m(0xffffff, { map: stripeTex('apron'), metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide }));
    attach('Hips', apron, new THREE.Vector3(0, hips.y - 0.22, hips.z + 0.075), [0.1, 0, 0], [1.3, 1, 1.3]);
    tail = attach('Hips', new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.55, 6), m(0x6b4a2a, { roughness: 0.9 })), new THREE.Vector3(0, hips.y - 0.32, hips.z - 0.17), [-0.08, 0, 0]);
    for (const side of ['Left', 'Right']) {
      const fa = bones[side + 'ForeArm'], hand = bones[side + 'Hand'];
      if (!fa || !hand) continue;
      const a = bonePos(side + 'ForeArm'), b = bonePos(side + 'Hand');
      const dir = b.clone().sub(a).normalize();
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.05, 16, 1, true), m(0xffffff, { map: stripeTex('band'), metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const e = new THREE.Euler().setFromQuaternion(q);
      attach(side + 'ForeArm', band, a.clone().lerp(b, 0.78), [e.x, e.y, e.z]);
      attach(side + 'Arm', band.clone(), bonePos(side + 'Arm').lerp(a, 0.35), [e.x, e.y, e.z], [1.35, 1, 1.35]);
    }
  }
  const chest = bones.Spine2 ? bonePos('Spine2') : hips.clone().add(new THREE.Vector3(0, 0.35, 0));
  const neckY = bones.Neck ? bonePos('Neck').y : chest.y + 0.15;
  if (outfit === 'soldier') attach('Hips', new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.015), m(0xffffff, { map: TEX.hide })), new THREE.Vector3(0, hips.y - 0.16, hips.z + 0.24), [-0.15, 0, 0]);
  // pele de leopardo do sacerdote: envolve o tronco em diagonal, junto ao corpo (antes era uma placa que o cajado atravessava)
  if (outfit === 'priest') attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.19, 0.42, 36, 1, true), m(0xffffff, { map: TEX.leopard, roughness: 0.9, side: THREE.DoubleSide })), new THREE.Vector3(0, chest.y - 0.1, chest.z + 0.005), [0, 0, 0.22], [1, 1, 0.78]);
  const collar = o.collar === 'royal' || outfit === 'pharaoh' ? 'royal' : o.collar ?? (female && !greek ? pick([0x2f7f8a, 0xa8402c, 0x3a5fa8, 0xc9963a]) : undefined); // mulheres: colar largo de contas por cima da gola da blusa do modelo
  if (collar && !isExp && !br) {
    const c = attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.175, 0.1, 28, 1, true), collar === 'royal' ? m(0xffffff, { map: stripeTex('collar'), metalness: 0.75, roughness: 0.32, side: THREE.DoubleSide }) : m(collar, { side: THREE.DoubleSide, roughness: 0.5 })), new THREE.Vector3(0, neckY - 0.02, chest.z - 0.005), [0.08, 0, 0], [1.12, 1, 0.78]);
    void c;
  }

  // ---- pés descalços com sandália de couro (no lugar dos tênis do Mixamo, que escondem pés só esboçados)
  if ((!isExp && !(br && !o.barefoot)) || LK?.sandals) {
    const skinFlat = m(LK ? 0x5e3622 : new THREE.Color(skin).multiply(SKIN_TINT).getHex(), { roughness: 0.6 }); // (o explorador: no tom da pele dele)
    const sandal = m(outfit === 'pharaoh' ? 0xd9a23e : LK ? 0x5a3a22 : 0x8a6a42, { roughness: outfit === 'pharaoh' ? 0.35 : 0.85, metalness: outfit === 'pharaoh' ? 0.8 : 0 });
    for (const side of ['Left', 'Right']) {
      if (!bones[side + 'Foot']) continue;
      const ank = bonePos(side + 'Foot');
      const toe = bones[side + 'Toe_End'] ? bonePos(side + 'Toe_End') : bones[side + 'ToeBase'] ? bonePos(side + 'ToeBase').add(new THREE.Vector3(0, 0, 0.06)) : ank.clone().add(new THREE.Vector3(0, 0, 0.2));
      // o pé segue a direção do osso (os pés abrem um pouco para fora): tudo é feito num grupo girado no tornozelo
      const yaw = Math.atan2(toe.x - ank.x, toe.z - ank.z), reach = Math.hypot(toe.x - ank.x, toe.z - ank.z);
      const L = Math.min(0.27, (reach + 0.05) * 0.93), heelZ = -0.05;
      const g = new THREE.Group(), f = new THREE.Group(); f.position.set(ank.x, 0, ank.z); f.rotation.y = yaw; g.add(f);
      // dorso do pé: elipsoide achatado, mais largo nos dedos e com a ponta redonda (não de chinelo)
      const footG = new THREE.SphereGeometry(1, 20, 12);
      const fp = footG.attributes.position;
      for (let i = 0; i < fp.count; i++) {
        const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i), t = (z + 1) / 2; // 0 calcanhar, 1 dedos
        const r0 = Math.sqrt(Math.max(0, 1 - z * z)), r1 = Math.pow(Math.max(0, 1 - z ** 4), 0.25), k = r0 > 1e-4 ? r1 / r0 : 1; // ponta romba
        fp.setX(i, x * k * (0.034 + 0.018 * Math.sqrt(t)));
        fp.setY(i, Math.max(y * k, -0.3) * (0.062 - 0.04 * t));
        fp.setZ(i, z * L / 2);
      }
      footG.computeVertexNormals();
      f.add(meshAt(footG, skinFlat, 0, 0.026, heelZ + L / 2));
      const ah = Math.max(0.07, ank.y + 0.04);
      f.add(meshAt(new THREE.CylinderGeometry(0.03, 0.04, ah, 16), skinFlat, 0, ah / 2 + 0.012, -0.012, [0, 0, 0]));
      // sola, tira sobre o peito do pé e tira do calcanhar
      if (!br) { f.add(meshAt(new THREE.BoxGeometry(LK ? 0.078 : 0.1, 0.012, L + 0.012), sandal, 0, 0.006, heelZ + L / 2));
      f.add(meshAt(new THREE.TorusGeometry(0.042, 0.007, 5, 16, Math.PI), sandal, 0, 0.012, heelZ + L * 0.6, [0, 0, 0]));
      f.add(meshAt(new THREE.TorusGeometry(0.036, 0.006, 5, 14, Math.PI), sandal, 0, 0.03, -0.02, [0, 0, 0])); } // (em Minas, o pé descalço: sem sandália)
      g.traverse((n) => { if (n.material === skinFlat) n.userData.skinPart = true; });
      attach(side + 'Foot', g, new THREE.Vector3(0, 0, 0));
    }
  }

  // ---- mãos (o +y do objeto aponta para o ombro, como no sistema anterior)
  const handR = new THREE.Group(); const handL = new THREE.Group();
  if (bones.RightHand) attach('RightHand', handR, bonePos('RightHand').add(new THREE.Vector3(-0.07, -0.01, 0.02)), [0, 0, -Math.PI / 2]);
  if (bones.LeftHand) attach('LeftHand', handL, bonePos('LeftHand').add(new THREE.Vector3(0.07, -0.01, 0.02)), [0, 0, Math.PI / 2]);
  const bronzeG = m(0x8a5a2c, { metalness: 0.85, roughness: 0.42 });
  const headFitOnce = (() => { let f = null; return () => (f ??= headFit(0.115)); })();
  const helmet = (up) => {
    const fit = headFitOnce();
    const g = new THREE.Group();
    if (HELM) { // elmo coríntio modelado: escala pela cabeça
      const inner = HELM.scene.clone(); inner.position.set(-HELM.cx, -HELM.y0, -HELM.cz);
      const k = ((fit.rx * 2 + 0.05) / HELM.w); const sc = new THREE.Group(); sc.scale.setScalar(k); sc.add(inner); sc.rotation.y = HELM.yaw; g.add(sc);
    } else {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), bronzeG); shell.scale.set(fit.rx + 0.025, 0.16, fit.rz + 0.03); g.add(shell);
      for (const sd of [-1, 1]) { const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.12), bronzeG); cheek.position.set(sd * (fit.rx + 0.005), -0.08, 0.06); cheek.rotation.y = -sd * 0.3; g.add(cheek); }
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.08, 0.02), bronzeG); nose.position.set(0, -0.03, fit.rz + 0.03); g.add(nose);
      const nape = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx + 0.03, fit.rx + 0.045, 0.09, 22, 1, true, Math.PI * 0.6, Math.PI * 0.8), bronzeG); nape.position.y = -0.06; g.add(nape);
    }
    // crista de crina de cavalo
    if (!HELM) { const crest = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, fit.rz * 2.3), m(o.crest ?? 0x8e2c22, { roughness: 0.95 })); crest.position.set(0, 0.2, -0.01); g.add(crest); } // o modelo já tem a crista
    if (up) attach('Head', g, new THREE.Vector3(fit.cx, fit.top + 0.01, fit.cz - 0.02), [-0.55, 0, 0]); // empurrado para o alto da cabeça (como nos bustos de Péricles)
    else attach('Head', g, new THREE.Vector3(fit.cx, fit.top - 0.1, fit.cz), [0.02, 0, 0]);
  };
  for (const e of o.extras || []) {
    if (e === 'helmet') helmet(false);
    if (e === 'helmet_up') helmet(true);
    // ---- acessórios japoneses
    if (e === 'daisho' || e === 'katana') { // as duas espadas no obi, do lado esquerdo, com a ponta da bainha para trás (no 'katana' só a longa)
      const saya = m(0x161214, { roughness: 0.35, metalness: 0.2 }), tsuka = m(0x2a2a3a, { roughness: 0.8 }), tsuba = m(0x3a3228, { metalness: 0.7, roughness: 0.45 });
      const sword = (len, dz, dy) => { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.016, 0.014, len, 8), saya, 0, -len / 2 + 0.05, 0)); g.add(meshAt(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 12), tsuba, 0, 0.06, 0)); g.add(meshAt(new THREE.CylinderGeometry(0.015, 0.016, len * 0.3, 8), tsuka, 0, 0.06 + len * 0.15, 0));
        attach('Hips', g, new THREE.Vector3(hips.x + xL * 0.16, hips.y + 0.07 + dy, hips.z + 0.08 + dz), [Math.PI / 2 + 0.55, 0, 0]); };
      sword(0.78, 0, 0); if (e === 'daisho') sword(0.52, 0.02, 0.04);
    }
    if (e === 'kasa' || e === 'kasa_pilgrim') { const fit = headFitOnce(), g = new THREE.Group(); // chapéu cônico de junco (sugegasa), largo
      g.add(meshAt(new THREE.ConeGeometry(fit.rx * 3.2, 0.16, 22, 1, true), m(0xc8a868, { roughness: 1, side: THREE.DoubleSide }), 0, 0.06, 0));
      g.add(meshAt(new THREE.TorusGeometry(fit.rx * 3.15, 0.006, 4, 24), m(0x8a6a3a), 0, -0.02, 0, [Math.PI / 2, 0, 0]));
      if (e === 'kasa_pilgrim') g.add(meshAt(new THREE.CircleGeometry(0.05, 10), m(0x8a1a12), 0, 0.12, fit.rx * 1.2, [-1.2, 0, 0]));
      attach('Head', g, new THREE.Vector3(fit.cx, fit.top - 0.02, fit.cz), [0.04, 0, 0]); }
    if (e === 'eboshi') { const fit = headFitOnce(); attach('Head', meshAt(new THREE.CylinderGeometry(fit.rx * 0.72, fit.rx * 0.98, 0.2, 16), m(0x121012, { roughness: 0.6 }), 0, 0, 0, [0, 0, 0]), new THREE.Vector3(fit.cx, fit.top + 0.04, fit.cz - 0.03), [-0.35, 0, 0], [1, 1, 1.2]); } // o eboshi de laca preta, inclinado para trás
    if (e === 'tenugui') { const fit = headFitOnce(); attach('Head', meshAt(new THREE.TorusGeometry(fit.rx + 0.012, 0.018, 6, 24), m(o.tenuguiColor ?? 0xe8ecf2, { roughness: 0.95 }), 0, 0, 0, [Math.PI / 2, 0, 0]), new THREE.Vector3(fit.cx, fit.top - 0.075, fit.cz), [0, 0, 0], [1, 1, (fit.rz + 0.012) / (fit.rx + 0.012)]); }
    if (e === 'zue') { handR.add(meshAt(new THREE.CylinderGeometry(0.018, 0.018, 1.55, 8), m(0xf0ead8, { roughness: 0.8 }), 0, 0.3, 0)); handR.add(meshAt(new THREE.SphereGeometry(0.02, 8, 6), m(0xc8a040, { metalness: 0.8 }), 0, 1.05, 0.03)); } // o cajado de peregrino (kongō-zue) com o sino
    if (e === 'yari') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.015, 0.017, 2.6, 6), m(0x2a1a12), 0, 0.6, 0)); g.add(meshAt(new THREE.ConeGeometry(0.022, 0.24, 4), m(0xc8ccd0, { metalness: 0.9, roughness: 0.25 }), 0, 2.0, 0)); handR.add(g); }
    if (e === 'yumi') { const g = new THREE.Group(), bow = makeYumi(); bow.rotation.y = -Math.PI / 2; bow.position.y = -YUMI.mid; g.add(bow); attach('Spine2', g, new THREE.Vector3(0, chest.y + 0.05, chest.z - 0.17), [0, 0, 0.32]); } // o arco longo (yumi) nas costas, em diagonal, colado ao corpo
    if (e === 'chochin') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 5), m(0x3a2a1a), 0, 0.15, 0)); g.add(meshAt(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf6e8c8, emissive: 0xffa040, emissiveIntensity: 1.6, roughness: 0.9 }), 0, -0.18, 0.04, [0, 0, 0])); handL.add(g); } // a lanterna de papel na mão (subida de madrugada)
    if (e === 'bokken') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.014, 0.019, 1.0, 8), m(0x9a7448, { roughness: 0.65 }), 0, 0.36, 0)); g.add(meshAt(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 12), m(0x1a1612), 0, 0.12, 0)); g.rotation.x = Math.PI * 0.78; handR.add(g); } // o bokken na mão: sai do punho para a frente e para baixo (como se leva a espada em repouso)
    if (e === 'hoe') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.016, 0.016, 1.3, 6), m(0x8a6a44), 0, 0.3, 0)); g.add(meshAt(new THREE.BoxGeometry(0.16, 0.22, 0.012), m(0x4a4a4c, { metalness: 0.6 }), 0, 0.94, 0.08, [0.5, 0, 0])); handR.add(g); } // a enxada (kuwa)
    if (e === 'fan') handR.add(meshAt(new THREE.CircleGeometry(0.16, 12, 0, Math.PI * 0.6), m(0xf2e6c8, { side: THREE.DoubleSide }), 0, 0.12, 0.02, [0, Math.PI / 2, -0.5]));
    if (e === 'basket_back') attach('Spine2', meshAt(new THREE.CylinderGeometry(0.2, 0.15, 0.45, 12, 1, true), m(0xb89a5a, { roughness: 1, side: THREE.DoubleSide }), 0, 0, 0), new THREE.Vector3(0, chest.y - 0.05, chest.z - 0.27), [0.15, 0, 0]);
    if (e === 'petasos' || e === 'pilos' || e === 'diadem') {
      const fit = headFitOnce(), hat = new THREE.Group();
      if (e === 'petasos') { // chapéu de viagem de feltro, aba larga
        const felt = m(0x8a6a44, { roughness: 0.9 });
        const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), felt); crown.scale.set(fit.rx + 0.012, 0.07, fit.rz + 0.012); hat.add(crown);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx * 2.3, fit.rx * 2.35, 0.012, 32), felt); brim.scale.z = fit.rz / fit.rx; hat.add(brim);
        attach('Head', hat, new THREE.Vector3(fit.cx, fit.top - 0.075, fit.cz), [0.06, 0, 0]);
      } else if (e === 'pilos') { // gorro cônico de feltro (marinheiros, trabalhadores)
        const cone = new THREE.Mesh(new THREE.ConeGeometry(fit.rx + 0.015, 0.17, 20), m(0x9a7a52, { roughness: 0.95 })); cone.position.y = 0.06; cone.scale.z = fit.rz / fit.rx; hat.add(cone);
        attach('Head', hat, new THREE.Vector3(fit.cx, fit.top - 0.07, fit.cz), [0, 0, 0]);
      } else { // diadema de ouro
        const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 5, 28), gold()); band.scale.set(fit.rx + 0.006, fit.rz + 0.006, 0.18); band.rotation.x = Math.PI / 2; hat.add(band);
        attach('Head', hat, new THREE.Vector3(fit.cx, fit.top - 0.06, fit.cz), [-0.12, 0, 0]);
      }
    }
    if (e === 'aspis') { // escudo redondo de hoplita (aspis), levado às costas
      const sh = new THREE.Group();
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 32), m(0xffffff, { map: aspisTex(o.device), metalness: 0.75, roughness: 0.35 }));
      face.rotation.x = Math.PI / 2; sh.add(face);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.022, 6, 32), bronzeG); sh.add(rim);
      const back = new THREE.Mesh(new THREE.CircleGeometry(0.4, 28), m(0x6a4a2e, { roughness: 0.8 })); back.position.z = -0.015; back.rotation.y = Math.PI; sh.add(back);
      attach('Spine2', sh, new THREE.Vector3(0.03, chest.y - 0.12, chest.z - 0.2), [0.1, Math.PI, 0.05]);
    }
    if (e === 'cuirass') { // couraça de bronze (ou de linho endurecido) e as tiras de couro (ptéryges)
      attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.158, 0.44, 28, 1, true), bronzeG), new THREE.Vector3(0, chest.y - 0.08, chest.z + 0.005), [0, 0, 0], [1, 1, 0.8]);
      attach('Spine2', new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 20, Math.PI), bronzeG), new THREE.Vector3(0, neckY - 0.03, chest.z), [Math.PI / 2, 0, 0], [1.3, 1, 1]);
      if (useCloth) cloth(clothGeometry('pteryges', [[0.172, 0.06], [0.185, 0], [0.205, -0.1], [0.214, -0.2]], 14), m(0x7a5230, { roughness: 0.8, side: THREE.DoubleSide }), -0.02, 0.6);
      for (const side of ['Left', 'Right']) { // grevas
        if (!bones[side + 'Leg'] || !bones[side + 'Foot']) continue;
        const a = bonePos(side + 'Leg'), b = bonePos(side + 'Foot'), dir = b.clone().sub(a).normalize();
        const e2 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
        attach(side + 'Leg', new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.3, 16, 1, true), bronzeG), a.clone().lerp(b, 0.5), [e2.x, e2.y, e2.z], [1, 1, 0.9]);
      }
    }
    if (e === 'lyre') handL.add(meshAt(new THREE.TorusGeometry(0.1, 0.012, 5, 14, Math.PI), m(0x8a6a44), 0, 0.12, 0.05));

    if (e === 'spear') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.014, 0.014, 2.0, 6), m(0x7a5a36), 0, 0.55, 0)); g.add(meshAt(new THREE.ConeGeometry(0.03, 0.17, 6), bronze(), 0, 1.62, 0)); handR.add(g); }
    if (e === 'shield') { // escudo egípcio de couro de boi, topo arredondado e aro de madeira, levado às costas
      const sh = new THREE.Group();
      sh.add(meshAt(shieldGeometry(0.2, 0.6, 0.018), m(0xd9b48a, { map: TEX.hide, roughness: 0.85 }), 0, 0, 0.004));
      sh.add(meshAt(shieldGeometry(0.218, 0.625, 0.012), m(0x6a4526, { roughness: 0.7 }), 0, -0.012, -0.006));
      sh.add(meshAt(new THREE.SphereGeometry(0.03, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), bronze(), 0, 0.33, 0.012, [Math.PI / 2, 0, 0]));
      attach('Spine2', sh, new THREE.Vector3(0.03, chest.y - 0.36, chest.z - 0.17), [0.12, Math.PI, 0.1]);
    }
    // ---- Roma: legionário (gálea, lorica segmentata, scutum, gládio) e gladiadores (mirmilão, trácio)
    if (e === 'galea' || e === 'murmillo' || e === 'thraex' || e === 'secutor') {
      const fit = headFitOnce(), g = new THREE.Group(), iron = m(e === 'galea' ? 0x9a9ea2 : 0xa88848, { metalness: 0.85, roughness: 0.35 });
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), iron); bowl.scale.set(fit.rx + 0.02, 0.15, fit.rz + 0.025); g.add(bowl);
      if (e === 'galea') { // capacete imperial gaulês: protetor de nuca, viseira na testa, faces e a crista vermelha
        const nape = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx + 0.08, fit.rx + 0.1, 0.03, 22, 1, false, Math.PI * 0.55, Math.PI * 0.9), iron); nape.position.set(0, -0.05, -0.02); nape.rotation.x = -0.25; g.add(nape);
        const brow = new THREE.Mesh(new THREE.TorusGeometry(fit.rx + 0.02, 0.012, 4, 18, Math.PI * 0.9), iron); brow.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); brow.position.set(0, -0.005, 0.01); g.add(brow);
        for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.08), iron); ch.position.set(sd * (fit.rx + 0.01), -0.09, 0.05); g.add(ch); }
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, fit.rz * 2), m(o.crest ?? 0xb02a20, { roughness: 0.95 })); crest.position.set(0, 0.18, 0); g.add(crest);
      } else if (e === 'murmillo') { // aba larga, grade nos olhos e a crista alta em forma de peixe
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx * 1.9, fit.rx * 2, 0.015, 26), iron); brim.position.y = -0.06; brim.scale.z = 1.1; g.add(brim);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx + 0.02, fit.rx + 0.02, 0.2, 20, 1, true, -Math.PI * 0.45, Math.PI * 0.9), iron); face.position.y = -0.14; g.add(face);
        for (let i = 0; i < 5; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.07, 0.004), m(0x1a1410)); bar.position.set(-0.04 + i * 0.02, -0.06, fit.rz + 0.02); g.add(bar); }
        const fs = new THREE.Shape(); fs.moveTo(-0.15, 0); fs.quadraticCurveTo(-0.07, 0.17, 0.1, 0.19); fs.quadraticCurveTo(0.2, 0.12, 0.14, 0); fs.lineTo(-0.15, 0);
        const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: 10 }); fg.translate(0, 0, -0.008); fg.rotateY(Math.PI / 2);
        const fin = new THREE.Mesh(fg, iron); fin.position.set(0, 0.1, 0.005); g.add(fin);
        for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.006, 0.012), iron); r.position.set(0, 0.105 + 0.012 * Math.sin(i), 0.1 - i * 0.04); g.add(r); } // (o rebite da barbatana no casco)
        const plume = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.24), m(o.plume ?? 0xb02a20, { roughness: 1 })); plume.position.set(0, 0.29, -0.04); plume.rotation.x = 0.15; g.add(plume); // penacho de crina
      } else if (e === 'secutor') { // secutor: elmo liso e redondo, fechado, com dois furinhos nos olhos (para a rede não prender)
        bowl.scale.set(fit.rx + 0.03, 0.2, fit.rz + 0.04);
        const face = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.4), iron); face.scale.set(fit.rx + 0.03, 0.22, fit.rz + 0.04); g.add(face);
        for (const sd of [-1, 1]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), m(0x0a0806)); eye.position.set(sd * 0.03, -0.07, fit.rz + 0.035); g.add(eye); }
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.05, fit.rz * 2), iron); fin.position.set(0, 0.19, -0.01); g.add(fin);
      } else { // trácio: crista com cabeça de grifo, aba e penas laterais
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx * 1.6, fit.rx * 1.7, 0.015, 24), iron); brim.position.y = -0.06; g.add(brim);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(fit.rx + 0.02, fit.rx + 0.02, 0.2, 20, 1, true, -Math.PI * 0.45, Math.PI * 0.9), iron); face.position.y = -0.14; g.add(face);
        const crest = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI * 0.9), iron); crest.rotation.y = Math.PI / 2; crest.position.set(0, 0.16, -0.02); g.add(crest);
        const griffin = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 6), iron); griffin.rotation.x = Math.PI / 2; griffin.position.set(0, 0.22, 0.09); g.add(griffin);
        for (const sd of [-1, 1]) { const fe = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.16, 0.03), m(0xf2ece0, { roughness: 1 })); fe.position.set(sd * (fit.rx + 0.03), 0.12, 0); g.add(fe); }
      }
      attach('Head', g, new THREE.Vector3(fit.cx, fit.top - 0.1, fit.cz), [0.02, 0, 0]);
    }
    if (e === 'lorica') { // couraça de placas de ferro (lorica segmentata) e os ombros
      const iron = m(0xa8acb0, { metalness: 0.8, roughness: 0.4 });
      for (let i = 0; i < 5; i++) attach('Spine2', new THREE.Mesh(new THREE.CylinderGeometry(0.17 - i * 0.002, 0.168 - i * 0.002, 0.075, 26, 1, true), iron), new THREE.Vector3(0, chest.y - 0.22 + i * 0.075, chest.z + 0.005), [0, 0, 0], [1, 1, 0.82]);
      for (const sd of [-1, 1]) attach('Spine2', new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), iron), new THREE.Vector3(sd * 0.19, neckY - 0.04, chest.z), [0, 0, -sd * 0.6], [1, 0.6, 1]);
      cord(0.06, 0x5a3a20);
    }
    if (e === 'scutum' || e === 'parmula') { // escudo na mão esquerda: o scutum curvo e grande (legião, mirmilão) ou o pequeno quadrado do trácio
      const big = e === 'scutum', sh = new THREE.Group();
      const w = big ? 0.66 : 0.42, hgt = big ? 1.05 : 0.5;
      const geo = new THREE.CylinderGeometry(big ? 0.62 : 2, big ? 0.62 : 2, hgt, 18, 1, true, -w / (big ? 1.24 : 4), w / (big ? 0.62 : 2));
      const face = new THREE.Mesh(geo, m(o.shieldColor ?? 0xa8261e, { roughness: 0.6, side: THREE.DoubleSide })); face.position.z = big ? -0.6 : -1.98; sh.add(face);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.08 : 0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m(0xc9a040, { metalness: 0.9, roughness: 0.3 })); boss.rotation.x = Math.PI / 2; boss.position.z = 0.02; sh.add(boss);
      if (big) for (const y of [-0.3, 0.3]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.025, 0.02), m(0xd8b45a, { metalness: 0.8, roughness: 0.35 })); st.position.set(0, y, 0.02); sh.add(st); }
      sh.rotation.set(0, Math.PI / 2, 0); sh.position.set(0.02, 0.05, 0.1);
      handL.add(sh);
    }
    if (e === 'gladius' || e === 'sica') { // espada curta reta (gládio) ou curva (sica do trácio) na mão direita
      const g = new THREE.Group(), steel = m(0xd8dde2, { metalness: 0.95, roughness: 0.2 });
      g.add(meshAt(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8), m(0x3a2414), 0, 0.0, 0));
      g.add(meshAt(new THREE.BoxGeometry(0.07, 0.02, 0.03), m(0xc9a040, { metalness: 0.8 }), 0, 0.06, 0));
      if (e === 'gladius') g.add(meshAt(new THREE.BoxGeometry(0.05, 0.5, 0.008), steel, 0, 0.32, 0));
      else { const bl = meshAt(new THREE.TorusGeometry(0.28, 0.018, 4, 12, Math.PI * 0.35), steel, 0.27, 0.07, 0); bl.rotation.z = Math.PI * 0.62; g.add(bl); }
      g.rotation.x = Math.PI * 0.45; // na mão, o +y aponta para o ombro: a lâmina sai do punho para a frente, não pelo braço
      handR.add(g);
    }
    if (e === 'balteus') { // o cinturão largo de couro com placas de bronze, por cima da tanga
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.11, 26, 1, true), m(0x4a2c16, { roughness: 0.6, side: THREE.DoubleSide }));
      attach('Hips', belt, new THREE.Vector3(hips.x, hips.y + 0.07, hips.z + 0.005), [0, 0, 0], [1, 1, 0.82]);
      for (let i = -4; i <= 4; i++) { const a = i * 0.3, st = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 10), m(0xd0a050, { metalness: 0.9, roughness: 0.3 })); st.rotation.set(Math.PI / 2, 0, -a); attach('Hips', st, new THREE.Vector3(hips.x + Math.sin(a) * 0.195, hips.y + 0.07, hips.z + Math.cos(a) * 0.162), [Math.PI / 2, a, 0]); }
    }
    if (e === 'ocrea') for (const side of ['LeftLeg']) { // a greva de bronze só na perna da frente (a esquerda, sob o escudo)
      if (!bones[side] || !bones[side.replace('Leg', 'Foot')]) continue;
      const a = bonePos(side), b = bonePos(side.replace('Leg', 'Foot')), dir = b.clone().sub(a).normalize();
      const e2 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      attach(side, new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.36, 16, 1, true), m(0xc8a050, { metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide })), a.clone().lerp(b, 0.45), [e2.x, e2.y, e2.z], [1, 1, 0.9]);
    }
    if (e === 'manica') for (const p of ['RightForeArm', 'RightArm']) { // braçadeira acolchoada do braço da espada
      const child = p === 'RightArm' ? 'RightForeArm' : 'RightHand'; if (!bones[p] || !bones[child]) continue;
      // ao longo do osso (na pose T o braço é horizontal: em pé, o cilindro saía pelas costas como placas soltas)
      const a = bonePos(p), b = bonePos(child), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
      const e2 = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(p === 'RightArm' ? 0.058 : 0.05, p === 'RightArm' ? 0.052 : 0.043, len * 0.86, 12, 4, true), m(0xd8ccb0, { roughness: 1, side: THREE.DoubleSide }));
      attach(p, pad, a.clone().lerp(b, 0.5), [e2.x, e2.y, e2.z]);
      for (let k = 1; k < 4; k++) attach(p, new THREE.Mesh(new THREE.TorusGeometry(p === 'RightArm' ? 0.058 : 0.049, 0.005, 4, 14), m(0x6a4a2a, { roughness: 0.8 })), a.clone().lerp(b, 0.1 + k * 0.2), [e2.x + Math.PI / 2, e2.y, e2.z]); // (as tiras de couro que amarram o acolchoado)
    }
    if (e === 'trident') { // tridente do reciário
      const g = new THREE.Group(), steel = m(0xc8cdd2, { metalness: 0.9, roughness: 0.3 });
      g.add(meshAt(new THREE.CylinderGeometry(0.014, 0.014, 1.9, 6), m(0x7a5a36), 0, 0.5, 0));
      g.add(meshAt(new THREE.BoxGeometry(0.16, 0.02, 0.02), steel, 0, 1.45, 0));
      for (const x of [-0.07, 0, 0.07]) g.add(meshAt(new THREE.ConeGeometry(0.012, 0.22, 5), steel, x, 1.56, 0));
      handR.add(g);
    }
    if (e === 'net') { // a rede pendurada na mão esquerda, pronta para ser lançada
      const net = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 12, 6, true), m(0xc8b48a, { wireframe: true, roughness: 1 }));
      net.position.set(0, -0.3, 0.05); net.rotation.x = Math.PI; handL.add(net);
    }
    if (e === 'galerus') { // ombreira alta de metal no ombro esquerdo do reciário (no lugar do elmo) e a manica no braço da rede
      attach('Spine2', new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.16), m(0xa88848, { metalness: 0.85, roughness: 0.35 })), new THREE.Vector3(0.22, neckY + 0.04, chest.z), [0, 0, 0.35]);
      for (const p of ['LeftForeArm', 'LeftArm']) { if (!bones[p]) continue; const b = bonePos(p); attach(p, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.24, 12, 1, true), m(0xd8ccb0, { roughness: 1 })), b.clone().add(new THREE.Vector3(0, -0.12, 0)), [0, 0, 0]); }
    }
    if (e === 'rudis') handR.add(meshAt(new THREE.CylinderGeometry(0.012, 0.014, 1.1, 6), m(0x6b4a2e), 0, 0.3, 0)); // bastão do juiz (summa rudis)
    if (e === 'staff') handR.add(meshAt(new THREE.CylinderGeometry(0.013, 0.017, 1.7, 6), m(0x6b4a2e), 0, 0.3, 0));
    if (e === 'crook') {
      const blue = m(0x1f4f9c, { roughness: 0.35, metalness: 0.3 });
      for (let i = 0; i < 7; i++) handR.add(meshAt(new THREE.CylinderGeometry(0.016, 0.016, 0.075, 8), i % 2 ? gold() : blue, 0, -0.08 + i * 0.075, 0)); // o cabo do cajado, em faixas
      handR.add(meshAt(new THREE.TorusGeometry(0.06, 0.016, 6, 14, Math.PI), gold(), 0.06, 0.46, 0)); // a curva
      for (let i = 0; i < 5; i++) handL.add(meshAt(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 8), i % 2 ? blue : gold(), 0, -0.04 + i * 0.07, 0)); // o cabo do mangual
      for (let k = -1; k <= 1; k++) for (let j = 0; j < 4; j++) handL.add(meshAt(new THREE.CylinderGeometry(0.012, 0.01, 0.055, 6), j % 2 ? blue : gold(), 0.03 + j * 0.035 + k * 0.006, 0.31 - j * 0.045, k * 0.022, [0, 0, 0.7])); // os três fios de contas caindo
    }
    if (e === 'flabellum') { // leque de penas de avestruz numa haste longa (os "portadores do leque" do rei)
      handR.add(meshAt(new THREE.CylinderGeometry(0.016, 0.02, 2.3, 8), m(0x6b4a2e), 0, 0.75, 0));
      handR.add(meshAt(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 10), gold(), 0, 1.9, 0));
      for (let i = 0; i < 9; i++) { const a = -1.1 + (i / 8) * 2.2; handR.add(meshAt(new THREE.PlaneGeometry(0.13, 0.62), m(i % 2 ? 0xf4efe2 : 0xe2d2b0, { side: THREE.DoubleSide, roughness: 0.95 }), Math.sin(a) * 0.3, 2.2 + Math.cos(a) * 0.28, 0, [0, 0, -a])); }
    }
    if (e === 'scroll') handL.add(meshAt(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 8), m(0xe9dcb4), 0, 0.0, 0.04, [0, 0, Math.PI / 2]));
    if (e === 'basket') { headPart(new THREE.CylinderGeometry(0.19, 0.14, 0.15, 12), m(0xb79c5c, { roughness: 1 }), [0, R * 1.4, 0]); for (let i = 0; i < 5; i++) headPart(new THREE.SphereGeometry(0.055, 7, 5), pick([m(0xa82030), m(0xc88a48), m(0x6d9a3a)]), [rr(-0.09, 0.09), R * 1.4 + 0.09, rr(-0.09, 0.09)]); }
    if (e === 'jar') { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(0.03 + Math.sin(t * Math.PI) * 0.12, t * 0.32)); } headPart(new THREE.LatheGeometry(pts, 12), m(0xa4552f), [0, R * 1.0, 0]); }
    if (e === 'tabuleiro') { const y = headFitOnce().top - HC.y + (o.hair === 'torco' ? 0.085 : 0.03), wood = m(0x7a5a3a, { roughness: 0.85 });
      headPart(new THREE.TorusGeometry(R * 0.55, R * 0.14, 6, 14), m(0xe8e0cc, { roughness: 1 }), [0, y - 0.03, 0], [Math.PI / 2, 0, 0]); // (a rodilha de pano)
      headPart(new THREE.BoxGeometry(0.52, 0.025, 0.4), wood, [0, y, 0]); for (const [w, d, x, z] of [[0.52, 0.025, 0, 0.19], [0.52, 0.025, 0, -0.19], [0.025, 0.4, 0.25, 0], [0.025, 0.4, -0.25, 0]]) headPart(new THREE.BoxGeometry(w, 0.05, d), wood, [x, y + 0.03, z]);
      headPart(new THREE.BoxGeometry(0.46, 0.008, 0.34), m(0xf2ece0, { roughness: 1 }), [0, y + 0.017, 0]);
      const goods = [m(0xc89a58, { roughness: 0.8 }), m(0xe8d8a8, { roughness: 0.8 }), m(0x8a5a2a, { roughness: 0.8 }), m(0xd8a03a, { roughness: 0.7 }), m(0x7a9a3a, { roughness: 0.7 })];
      for (let i = 0; i < 9; i++) headPart(new THREE.SphereGeometry(0.035, 8, 5), goods[i % goods.length], [-0.16 + (i % 3) * 0.16, y + 0.035, -0.11 + Math.floor(i / 3) * 0.11], [0, 0, 0], [1.2, 0.6, 1.2]); } // (os bolos, as cocadas, os pés de moleque, as frutas)
    if (e === 'pote') { const y = headFitOnce().top - HC.y + (o.hair === 'torco' ? 0.075 : 0.02); headPart(new THREE.TorusGeometry(R * 0.45, R * 0.12, 6, 14), m(0xe8e0cc, { roughness: 1 }), [0, y - 0.01, 0], [Math.PI / 2, 0, 0]); const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(t < 0.88 ? 0.045 + Math.sin(t * Math.PI * 1.05) * 0.11 : 0.055, t * 0.32)); } headPart(new THREE.LatheGeometry(pts, 14), m(0xa4552f, { roughness: 0.85 }), [0, y, 0]); }
    if (e === 'feixe') { const y = R * 1.4; for (let i = 0; i < 8; i++) headPart(new THREE.CylinderGeometry(0.022, 0.028, 1.0, 6), m(i % 2 ? 0x6a4a2a : 0x7a5a36, { roughness: 1 }), [((i % 4) - 1.5) * 0.045, y + Math.floor(i / 4) * 0.045, 0], [0, 0, Math.PI / 2]); headPart(new THREE.TorusGeometry(0.1, 0.008, 4, 10), m(0x8a7a50), [0.3, y + 0.02, 0], [0, Math.PI / 2, 0]); }
    if (e === 'trouxa') headPart(new THREE.SphereGeometry(0.2, 12, 8), m(0xf0ece2, { roughness: 1 }), [0, R * 1.5, 0], [0, 0, 0], [1.2, 0.55, 1]);
    if (e === 'bateia') handL.add(meshAt(new THREE.ConeGeometry(0.26, 0.08, 18, 1, true), m(0x5a3a22, { roughness: 0.7, side: THREE.DoubleSide }), 0, -0.02, 0.18, [Math.PI, 0, 0])); // a bateia: a gamela rasa de madeira, de bico
    if (e === 'almocafre') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.016, 0.018, 0.9, 6), m(0x7a5a3a), 0, 0.2, 0)); g.add(meshAt(new THREE.ConeGeometry(0.07, 0.24, 4), m(0x4a4644, { metalness: 0.6, roughness: 0.5 }), 0, 0.66, 0.1, [1.3, 0, 0])); handR.add(g); }
    if (e === 'chicote') { handR.add(meshAt(new THREE.CylinderGeometry(0.012, 0.016, 0.38, 6), m(0x3a2414), 0, 0.12, 0)); handR.add(meshAt(new THREE.TorusGeometry(0.11, 0.008, 4, 16), m(0x4a2e1a), 0, -0.1, 0.04, [0.3, 0, 0])); } // (o chicote do feitor, enrolado na mão)
    if (e === 'bengala') handR.add(meshAt(new THREE.CylinderGeometry(0.012, 0.014, 0.92, 6), m(0x2a1a10, { roughness: 0.5 }), 0, -0.38, 0.02));
    if (e === 'livro') handL.add(meshAt(new THREE.BoxGeometry(0.11, 0.16, 0.035), m(0x2a1a14, { roughness: 0.7 }), 0, 0.02, 0.05));
    if (e === 'espingarda') { const g = new THREE.Group(); g.add(meshAt(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 6), m(0x3a3a3c, { metalness: 0.7, roughness: 0.45 }), 0, 0.35, 0)); g.add(meshAt(new THREE.BoxGeometry(0.04, 0.95, 0.06), m(0x5a3a22, { roughness: 0.6 }), 0, -0.05, -0.012)); g.add(meshAt(new THREE.BoxGeometry(0.045, 0.28, 0.1), m(0x5a3a22, { roughness: 0.6 }), 0, -0.6, -0.03)); attach('Spine2', g, new THREE.Vector3(0, chest.y - 0.02, chest.z - 0.18), [0, 0, 0.42 * xL]); } // a espingarda de pederneira a tiracolo, nas costas
    if (e === 'pedra') { const y = headFitOnce().top - HC.y + 0.02; headPart(new THREE.TorusGeometry(R * 0.5, R * 0.14, 6, 14), m(0xe8e0cc, { roughness: 1 }), [0, y - 0.02, 0], [Math.PI / 2, 0, 0]); headPart(new THREE.BoxGeometry(0.34, 0.2, 0.26), m(0xb8aa8a, { roughness: 0.95 }), [0, y + 0.1, 0]); } // (o bloco de cantaria na rodilha, para o andaime)
    if (e === 'saco_costas') attach('Spine2', meshAt(new THREE.SphereGeometry(0.2, 10, 8), m(0xc8b890, { roughness: 1 }), 0, 0, 0, [0, 0, 0]), new THREE.Vector3(0, chest.y - 0.05, chest.z - 0.24), [0, 0, 0], [1.1, 1.4, 0.8]);
    if (e === 'khopesh') { const k = new THREE.Group(); k.add(meshAt(new THREE.CylinderGeometry(0.017, 0.017, 0.14, 6), m(0x3a2414), 0, 0.02, 0)); const bl = meshAt(new THREE.TorusGeometry(0.18, 0.016, 4, 12, Math.PI * 0.8), bronze(), 0.16, 0.25, 0); bl.rotation.z = 0.5; bl.scale.z = 0.4; k.add(bl); handR.add(k); }
  }

  // o traje do explorador (e as outras roupas dele): moldado sobre o corpo, em roupas.js
  if (br) dressMinas({ meshes, rootInv, bones, bonePos, hips, attach, headFit: headFitOnce, base: baseName }, o, outfit); // a roupa de Minas que segue o corpo
  if (isLook) dress({ meshes, rootInv, bones, bonePos, hips, chest, neckY, attach, headFit: headFitOnce, cloth: useCloth ? cloth : null, clothGeometry, PROF: { KILT, LONGKILT, CHITON, LONGROBE }, stripeTex, gold, katana: KATANA, gear: (name, opt) => gearOn(name, opt, headFitOnce, attach) }, look);

  const h = o.height || (female ? rr(1.58, 1.7) : rr(1.66, 1.8));
  const natural = headTop;
  root.scale.setScalar(h / natural);

  // recorte por visão: as malhas com pele ganham uma esfera fixa que cobre o corpo em qualquer pose (em pé, nadando,
  // sentado); fora da câmera (ou da caixa de sombra) o personagem não é desenhado nem tem o esqueleto recalculado
  model.traverse((n) => { if (n.isSkinnedMesh) { n.frustumCulled = true; n.boundingSphere = BODY_SPHERE; } });
  // camada 2: aparece na tela e nas sombras, fora do reflexo do Nilo e da oclusão (desempenho)
  root.traverse((n) => n.layers.set(2));
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  const act = (name) => {
    name = ALIAS[name] || name;
    if (!actions[name]) { const c = CLIPS[name]; if (!c) return null; actions[name] = mixer.clipAction(c); }
    return actions[name];
  };
  // junta as peças rígidas presas a cada osso (sandálias, chapéu, colares, saiote rígido...) por material
  if (tail) tail.userData.noMerge = true;
  mergeSiblings(model);
  return { root, model, mixer, act, handR, handL, armR: { hand: handR }, bones, tail, skirt, holding: false, pose: o.pose || null, walkClip: female ? 'andar_f' : 'andar', once: null };
}

// ---------------------------------------------------------------------------
// Animação: mistura por pesos, locomoção sincronizada (ver humans.js para o histórico)
// ---------------------------------------------------------------------------
const LOCO = [
  { name: 'idle', speed: 0 },
  { name: 'andar', speed: 1.4 },
  { name: 'trotar', speed: 2.5, at: 2.8 }, // "Slow Run" do Mixamo (o trote; o "Jogging" de antes andava a 1,4 m/s e o jogo achava 3,4)
  { name: 'correr', speed: 4.6, at: 4.8 }, // "Fast Run" (a corrida de sempre)
  { name: 'disparar', speed: 5.0, at: 7.5 }, // "Sprint" (Shift): o corpo inclinado e os braços bombeando (escolha do Pedro, 07/12/2026)
];
const LOCO_MODES = new Set(['idle', 'walk', 'run', 'wade']);
const MODE_CLIP = { air: 'caindo', swim: 'nadar', dive: 'nadar', swimIdle: 'boiar', talk: 'conversar', work: 'ajoelhado', sit: 'sentado', guard: 'idle', torch: 'idle', dance: 'idle', push: 'idle' };

function calibrateLocomotion() {
  // a velocidade natural de cada laço, medida pela pisada: com o quadril parado, o pé apoiado no chão corre para trás na
  // velocidade do passo. (A medida antiga, pela amplitude do pé esquerdo, errava: o trote dava 3,4 m/s e anda a 1,4 — o jogo
  // misturava os laços na velocidade errada e acelerava as pernas demais: a "formiguinha atômica")
  const probe = SkeletonUtils.clone(BASES.explorador);
  const mixer = new THREE.AnimationMixer(probe);
  const feet = []; probe.traverse((n) => { if (n.isBone && /(Left|Right)Foot$/.test(n.name)) feet.push(n); });
  if (feet.length < 2) return;
  const v = new THREE.Vector3();
  for (const l of LOCO) {
    const clip = CLIPS[l.name]; if (!clip || l.speed === 0) continue;
    const a = mixer.clipAction(clip); a.play(); const n = 120, P = feet.map(() => []);
    for (let i = 0; i <= n; i++) { a.time = (i / n) * clip.duration; mixer.update(0); probe.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(v); P[k].push(v.clone()); }); }
    a.stop();
    const sp = []; for (const L of P) { const ymin = Math.min(...L.map((q) => q.y)); for (let i = 1; i < L.length; i++) if (L[i].y <= ymin + 0.03) sp.push(Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z) / (clip.duration / n)); }
    sp.sort((p, q) => p - q); const measured = sp.length ? sp[Math.floor(sp.length / 2)] : 0;
    if (measured > 0.5 && measured < 12) l.speed = measured;
  }
  LOCO.sort((p, q) => (p.at ?? p.speed) - (q.at ?? q.speed));
  console.info('Velocidades medidas (Mixamo):', LOCO.map((l) => l.name + ' ' + l.speed.toFixed(2)).join(', '));
}

function locoTargets(speed, walkName) {
  const s = Math.abs(speed);
  const T = {};
  for (let i = 0; i < LOCO.length - 1; i++) {
    const a = LOCO[i], b = LOCO[i + 1];
    // (at: a velocidade do jogo em que o laço vale inteiro; speed: a passada natural dele, que dá o ritmo das pernas)
    const sa = a.at ?? a.speed, sb = b.at ?? b.speed;
    if (s < sb || i === LOCO.length - 2) {
      const f = Math.min(1, Math.max(0, (s - sa) / (sb - sa)));
      const na = a.name === 'andar' ? walkName : a.name, nb = b.name === 'andar' ? walkName : b.name;
      T[na] = 1 - f; T[nb] = f;
      break;
    }
  }
  return T;
}

export function playOnce(r, name, duration) {
  name = ALIAS[name] || name;
  const a = r.act(name); if (!a) return;
  a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = 1; a.enabled = true; a.play();
  r.once = { name, t: duration ?? a.getClip().duration * 0.9 };
  // entra já na conta dos pesos: se outro código apagar r.once antes do próximo quadro, a animação sai suave e para,
  // em vez de ficar ligada e congelada no último quadro, misturada com tudo (o explorador "torto" depois de desmaiar)
  (r.w ||= {}); if (!(name in r.w)) r.w[name] = 0;
}

let EYE = null; // (o olho de quem vê: a cidade o entrega uma vez, e cada pessoa escolhe sozinha a malha de perto ou a de longe)
export function setEye(camera) { EYE = camera.position; }
export function animateHumanoid(r, dt, speed, mode, t) {
  if (r.statue) return;
  if (r.person && EYE && !r.managed && r.root.visible) { const e = r.root.matrixWorld.elements; personDetail(r, (e[12] - EYE.x) ** 2 + (e[13] - EYE.y) ** 2 + (e[14] - EYE.z) ** 2, 1600); }
  r.w = r.w || {};
  let T; let fade = 6;
  if (r.once) { r.once.t -= dt; if (r.once.t <= 0) r.once = null; }
  if (r.once) { T = { [r.once.name]: 1 }; fade = 10; }
  else if (LOCO_MODES.has(mode)) { T = locoTargets(mode === 'idle' ? 0 : speed, r.walkClip);
    if (r.locoSet) { const T2 = {}; for (const [k, v] of Object.entries(T)) { const n = r.locoSet[k] && CLIPS[r.locoSet[k]] ? r.locoSet[k] : k; T2[n] = (T2[n] || 0) + v; } T = T2; } } // (outra postura de andar: com a katana em guarda)
  else if (mode[0] === '@') T = { [CLIPS[mode.slice(1)] ? mode.slice(1) : 'idle']: 1 }; // '@nome': um laço qualquer, pelo nome
  else { let mm = mode; if (mode === 'swim' && Math.abs(speed) < 0.3) mm = 'swimIdle'; T = { [MODE_CLIP[mm] || 'idle']: 1 }; fade = mode === 'air' ? 9 : 5; }
  const names = new Set([...Object.keys(r.w), ...Object.keys(T)]);
  let sum = 0;
  for (const n of names) {
    const cur = r.w[n] || 0, tgt = T[n] || 0, step = dt * fade;
    const v = tgt > cur ? Math.min(tgt, cur + step) : Math.max(tgt, cur - step);
    if (v <= 0.0001 && tgt === 0) { delete r.w[n]; const a = r.act(n); if (a) { a.stop(); a.enabled = false; } }
    else { r.w[n] = v; sum += v; }
  }
  const walkAlias = (n) => (n === r.walkClip ? 'andar' : n);
  const moving = LOCO.slice(1).filter((l) => r.w[l.name === 'andar' ? r.walkClip : l.name]);
  if (moving.length) {
    let stride = 0, wsum = 0;
    for (const l of moving) { const nm = l.name === 'andar' ? r.walkClip : l.name; const d = r.act(nm).getClip().duration; stride += r.w[nm] * l.speed * d; wsum += r.w[nm]; }
    stride /= wsum || 1;
    const vTop = LOCO[LOCO.length - 1].speed * 1.4, vEff = Math.sign(speed) * Math.min(Math.abs(speed), vTop); // (cadência humana: no máximo 1,4 vez o laço mais rápido)
    r.locoPhase = ((r.locoPhase ?? Math.random()) + (dt * vEff) / Math.max(0.3, stride * (r.stride ? r.stride + 0.08 : 1)) + 10) % 1; // (passada curta: mais passos para o mesmo chão)
  }
  for (const n in r.w) {
    const a = r.act(n); if (!a) continue;
    const isOnce = r.once && r.once.name === n;
    if (!a.isScheduled() && !isOnce) { a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.play(); }
    a.enabled = true;
    a.setEffectiveWeight(r.w[n] / (sum || 1));
    const loco = LOCO.find((l) => l.name === walkAlias(n) && l.speed > 0);
    if (loco && !isOnce) { a.timeScale = 0; a.time = r.locoPhase * a.getClip().duration; }
    else if (!isOnce && r.speeds && n in r.speeds) a.timeScale = r.speeds[n]; // (ritmo próprio, ex.: o passo de lado andado de trás para frente)
    else if (!isOnce) a.timeScale = n === 'nadar' ? Math.max(0.6, Math.min(3, Math.abs(speed) * 0.8)) : 1; // ritmo da braçada acompanha a velocidade (~1,1 m por braçada)
  }
  r.mixer.update(dt);
  if (r.stride && moving.length) shortStride(r, moving.reduce((q, l) => q + (r.w[l.name === 'andar' ? r.walkClip : l.name] || 0), 0) / (sum || 1));
}
// o vestido comprido e justo não deixa abrir a passada: as pernas balançam menos em torno do meio do passo,
// e o corpo desce o que for preciso para o pé continuar tocando o chão
const LEGS = ['LeftUpLeg', 'LeftLeg', 'RightUpLeg', 'RightLeg'], _mid = {}, _qa = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
function midStride(clip) {
  if (_mid[clip.name]) return _mid[clip.name]; const M = (_mid[clip.name] = {});
  for (const t of clip.tracks) { const m = /([A-Za-z]+)\.quaternion$/.exec(t.name), b = m && m[1].replace(/^mixamorig\d*/, ''); if (!LEGS.includes(b)) continue;
    const q = new THREE.Vector4(), v = t.values, o = new THREE.Vector4(v[0], v[1], v[2], v[3]); for (let i = 0; i < v.length; i += 4) { const p = new THREE.Vector4(v[i], v[i + 1], v[i + 2], v[i + 3]); if (p.dot(o) < 0) p.negate(); q.add(p); } q.normalize(); M[b] = new THREE.Quaternion(q.x, q.y, q.z, q.w); }
  return M;
}
function footLow(r) { // altura do pé mais baixo, a partir do quadril
  let y = 9; for (const S of ['Left', 'Right']) { const u = r.bones[S + 'UpLeg'], l = r.bones[S + 'Leg'], f = r.bones[S + 'Foot']; if (!f) return 0; _va.copy(f.position).applyQuaternion(l.quaternion).add(l.position).applyQuaternion(u.quaternion).add(u.position).applyQuaternion(r.bones.Hips.quaternion); y = Math.min(y, _va.y); } return y;
}
function shortStride(r, w) {
  const c = r.act(r.walkClip); if (!c || w < 0.01) return; const M = midStride(c.getClip()), k = (1 - r.stride) * w, a = footLow(r);
  for (const n of LEGS) if (M[n] && r.bones[n]) { _qa.copy(M[n]); r.bones[n].quaternion.slerp(_qa, k); }
  r.bones.Hips.position.y += a - footLow(r);
}

// Estátua: corpo congelado em pé, em granito escuro (ou pintado), com ouro
export function makeStatue({ h = 8 } = {}) {
  // estátua de calcário pintada, como as egípcias: pele ocre avermelhada, saiote branco, nemes e ouro
  const rig = makeHumanoid({ outfit: 'pharaoh', hair: 'nemes', extras: ['crook'], height: h, base: 'bryce', collar: 'royal' });
  const paint = (c, r = 0.88) => new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide });
  const skinP = paint(0x9c5536), white = paint(0xf0e8d6), goldP = gold();
  rig.root.traverse((n) => {
    if (!n.isMesh) return;
    n.layers.set(2);
    if (n.userData.skinPart) { n.material = skinP; return; }
    if (!n.isSkinnedMesh) { if (n.material && n.material.transparent) n.material = white; return; }
    const p = part(n.name);
    if (/Body|Shirt|Tops/.test(p)) n.material = skinP;
    else if (/Pants|Shorts|Bottoms/.test(p)) n.material = white;
    else if (/Shoes|Sneakers|Heels/.test(p)) n.material = skinP; // estátuas egípcias são descalças
  });
  const a = rig.act('idle'); a.play(); rig.mixer.update(0.3);
  rig.root.updateMatrixWorld(true);
  rig.statue = true;
  return rig.root;
}

// ---------------------------------------------------------------------------
// Cabeça humana esculpida (malha estática do modelo realista, só cabeça e pescoço)
// usada como rosto de pedra das esfinges. Origem: base do pescoço; altura ~0,3 m.
// ---------------------------------------------------------------------------
const headCache = {};
export function stoneHeadGeometry(base = 'brian') {
  if (headCache[base]) return headCache[base];
  const sc = BASES[base]; sc.updateMatrixWorld(true);
  let body = null, neck = null;
  sc.traverse((n) => { if (n.isSkinnedMesh && /Body/.test(part(n.name))) body = n; if (n.isBone && /Neck$/.test(n.name)) neck = n; });
  const ny = new THREE.Vector3().setFromMatrixPosition(neck.matrixWorld).y - 0.03;
  // as posições vêm comprimidas; a posição real sai do esqueleto em repouso (pose T)
  body.skeleton.update();
  const src = body.geometry, cnt = src.attributes.position.count;
  const real = new Float32Array(cnt * 3), v = new THREE.Vector3();
  for (let i = 0; i < cnt; i++) { v.fromBufferAttribute(src.attributes.position, i); body.applyBoneTransform(i, v); v.applyMatrix4(body.matrixWorld); real.set([v.x, v.y, v.z], i * 3); }
  const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.BufferAttribute(real, 3));
  if (src.attributes.uv) g1.setAttribute('uv', src.attributes.uv);
  if (src.index) g1.setIndex(src.index);
  const g0 = g1.index ? g1.toNonIndexed() : g1;
  const p = g0.attributes.position;
  const keep = [];
  for (let i = 0; i < p.count; i += 3) {
    let ok = true;
    for (let j = 0; j < 3; j++) if (p.getY(i + j) < ny || Math.abs(p.getX(i + j)) > 0.16) ok = false;
    if (ok) keep.push(i);
  }
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'uv']) {
    const a = g0.attributes[name]; if (!a) continue;
    const n = a.itemSize, arr = new Float32Array(keep.length * 3 * n);
    keep.forEach((i, k) => { for (let j = 0; j < 3; j++) for (let c = 0; c < n; c++) arr[(k * 3 + j) * n + c] = c === 0 ? a.getX(i + j) : c === 1 ? a.getY(i + j) : a.getZ(i + j); });
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  out.computeBoundingBox();
  const bb = out.boundingBox, c = bb.getCenter(new THREE.Vector3());
  out.translate(-c.x, -bb.min.y, -c.z);
  out.computeVertexNormals();
  out.computeBoundingBox();
  headCache[base] = out;
  return out;
}

// Cavaleiro: o Mixamo não tem animação de montaria, então parte da pose sentada e refaz as pernas por cima:
// quadril assentado no lombo, coxas abertas abraçando o animal e as canelas penduradas ao lado da barriga.
// seat = ponto do lombo (mundo); fwd = frente do animal (mundo, horizontal); width = meia-largura da barriga
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qw = new THREE.Quaternion();
function aimBone(bone, child, dir) {
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  const cur = _b.sub(_a).normalize();
  _q.setFromUnitVectors(cur, dir);
  bone.getWorldQuaternion(_qw); _qw.premultiply(_q);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(_qw));
  bone.updateMatrixWorld(true);
}
export function ridePose(r, seat, fwd, width = 0.3, shinBack = 0.22, { freeRight = false, lat: latK = null } = {}) {
  const B = r.bones; if (!B.Hips || !B.LeftUpLeg) return;
  r.root.updateMatrixWorld(true);
  // quadril em cima do lombo
  const hp = B.Hips.getWorldPosition(new THREE.Vector3());
  r.root.position.x += seat.x - hp.x; r.root.position.z += seat.z - hp.z; r.root.position.y += seat.y + 0.1 - hp.y;
  r.root.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(up, fwd).normalize(); // esquerda do animal
  const hips = B.Hips.getWorldPosition(new THREE.Vector3());
  for (const s of ['Left', 'Right']) {
    const th = B[s + 'UpLeg'], kn = B[s + 'Leg'], ft = B[s + 'Foot']; if (!th || !kn || !ft) continue;
    const H = th.getWorldPosition(new THREE.Vector3()), sg = Math.sign(H.clone().sub(hips).dot(side)) || (s === 'Left' ? 1 : -1);
    const out = side.clone().multiplyScalar(sg), L = H.distanceTo(kn.getWorldPosition(new THREE.Vector3()));
    // coxa: desce para a frente encostada no flanco (o joelho logo para fora da barriga, não espetado para o lado),
    // como se monta de verdade — o peso no assento, as pernas abraçando o animal
    const lat = latK ?? Math.min(0.22, Math.max(0.1, width * 0.55)), fw = 0.2, dn = Math.sqrt(Math.max(0.02, L * L - lat * lat - fw * fw));
    aimBone(th, kn, out.clone().multiplyScalar(lat).addScaledVector(fwd, fw).addScaledVector(up, -dn).normalize());
    // canela: desce junto à barriga, um pouco para trás (no jumento, baixo, o joelho dobra mais) e encostada nele
    aimBone(kn, ft, out.clone().multiplyScalar(-0.04).addScaledVector(fwd, -shinBack).addScaledVector(up, -1).normalize());
    // pé: calcanhar para baixo, a ponta para a frente e um pouco para fora
    const toe = B[s + 'ToeBase'];
    if (toe) aimBone(ft, toe, fwd.clone().multiplyScalar(0.92).addScaledVector(up, 0.1).addScaledVector(out, 0.22).normalize());
  }
  // as mãos nas rédeas: na frente do lombo, um palmo acima, cotovelos junto ao corpo (a direita fica livre quando
  // segura a tocha/lanterna ou alguma coisa)
  for (const s of freeRight ? ['Left'] : ['Left', 'Right']) {
    const sh = B[s + 'Arm'], el = B[s + 'ForeArm'], wr = B[s + 'Hand']; if (!sh || !el || !wr) continue;
    const sg = Math.sign(sh.getWorldPosition(new THREE.Vector3()).sub(hips).dot(side)) || (s === 'Left' ? 1 : -1);
    const tgt = hips.clone().addScaledVector(fwd, 0.36).addScaledVector(up, 0.3).addScaledVector(side, sg * 0.09);
    armIK(sh, el, wr, tgt, up.clone().multiplyScalar(-1).addScaledVector(fwd, -0.7).addScaledVector(side, sg * 0.35).normalize());
  }
}

// Remador: sobre a pose sentada, o quadril vai para o banco, o tronco se inclina para a frente e para trás com a
// remada e os braços alcançam os punhos dos remos (IK de dois ossos, cotovelo para baixo e para fora).
// seat = ponto do banco (mundo); fwd = para onde o remador olha; lean = inclinação do tronco (rad, + = para a
// frente); hands = { Left, Right } = pontos (mundo) onde cada mão segura
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _v4 = new THREE.Vector3();
export function bendSpine(bone, axis, ang) {
  bone.getWorldQuaternion(_qw); _qw.premultiply(_q.setFromAxisAngle(axis, ang));
  bone.parent.getWorldQuaternion(_qp); bone.quaternion.copy(_qp.invert().multiply(_qw));
  bone.updateMatrixWorld(true);
}
export function armIK(sh, el, wr, target, pole) {
  const S = sh.getWorldPosition(_v1), E = el.getWorldPosition(_v2), W = wr.getWorldPosition(_v3);
  const l1 = S.distanceTo(E), l2 = E.distanceTo(W);
  const to = _v4.copy(target).sub(S); const d = Math.min(l1 + l2 - 0.002, Math.max(0.05, to.length())); to.normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pv = pole.clone().addScaledVector(to, -pole.dot(to)).normalize();
  const elbow = S.clone().addScaledVector(to, a).addScaledVector(pv, h);
  aimBone(sh, el, elbow.clone().sub(S).normalize());
  el.getWorldPosition(_v2);
  aimBone(el, wr, target.clone().sub(_v2).normalize());
}
export function rowPose(r, seat, fwd, lean, hands) {
  const B = r.bones; if (!B.Hips || !B.LeftArm) return;
  r.root.updateMatrixWorld(true);
  const hp = B.Hips.getWorldPosition(new THREE.Vector3());
  r.root.position.x += seat.x - hp.x; r.root.position.z += seat.z - hp.z; r.root.position.y += seat.y + 0.1 - hp.y;
  r.root.updateMatrixWorld(true);
  const up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3().crossVectors(up, fwd).normalize(); // gira o "para cima" na direção de fwd
  // tronco: a pose sentada já vem reta; a inclinação se divide entre a lombar e o peito
  if (B.Spine) bendSpine(B.Spine, axis, lean * 0.55);
  if (B.Spine1) bendSpine(B.Spine1, axis, lean * 0.45);
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize(); // esquerda do remador
  for (const s of ['Left', 'Right']) {
    const sh = B[s + 'Arm'], el = B[s + 'ForeArm'], wr = B[s + 'Hand']; if (!sh || !el || !wr || !hands[s]) continue;
    const sg = s === 'Left' ? 1 : -1;
    armIK(sh, el, wr, hands[s], new THREE.Vector3(0, -1, 0).addScaledVector(side, sg * 0.8));
  }
}

// Detalhe pelo que se vê. Cada pessoa tem ~45 mil triângulos (corpo, cabelo, roupa) — o mesmo de perto e de longe.
// De longe (d2 = distância ao quadrado), cada malha troca por uma versão simplificada da própria geometria
// (vértices próximos juntados numa grade fina: os mesmos ossos e pesos, só menos triângulos); cílios e sobrancelhas,
// só bem de perto.
const _lod = new WeakMap();
function lodGeometry(g) {
  if (_lod.has(g)) return _lod.get(g);
  const p = g.attributes.position, idx = g.index;
  if (!idx || p.count < 1500 || (g.groups && g.groups.length > 1)) { _lod.set(g, g); return g; }
  if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox, sz = new THREE.Vector3(); b.getSize(sz); const cell = Math.max(sz.x, sz.y, sz.z) / 64;
  const rep = new Int32Array(p.count), seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = Math.floor((p.getX(i) - b.min.x) / cell) + Math.floor((p.getY(i) - b.min.y) / cell) * 4096 + Math.floor((p.getZ(i) - b.min.z) / cell) * 16777216; const r = seen.get(k); if (r === undefined) { seen.set(k, i); rep[i] = i; } else rep[i] = r; }
  const a = idx.array, out = [];
  for (let t = 0; t < a.length; t += 3) { const i0 = rep[a[t]], i1 = rep[a[t + 1]], i2 = rep[a[t + 2]]; if (i0 !== i1 && i1 !== i2 && i0 !== i2) out.push(i0, i1, i2); }
  if (out.length > a.length * 0.8) { _lod.set(g, g); return g; } // (quase nada a ganhar)
  const ng = new THREE.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); ng.setIndex(out);
  if (g.boundingSphere) ng.boundingSphere = g.boundingSphere; ng.boundingBox = g.boundingBox;
  _lod.set(g, ng); return ng;
}
export function rigDetail(rig, d2, shadowR2 = 1600) {
  if (rig.person) { rig.managed = true; personDetail(rig, d2, shadowR2); return; }
  const near = d2 < 64, far = d2 > 14 * 14, ud = rig.root.userData;
  if (!ud.parts) { ud.parts = []; ud.lashes = []; rig.root.traverse((o) => { if (!o.isSkinnedMesh) return; if (/eyelash|eyebrow|Cilios|Sobrancelha/i.test(o.name)) ud.lashes.push(o); else ud.parts.push({ o, hi: o.geometry }); }); }
  if (ud.near !== near) { ud.near = near; for (const o of ud.lashes) o.visible = near; }
  if (ud.far !== far) { ud.far = far; for (const e of ud.parts) { if (e.o.geometry !== e.hi && e.o.geometry !== _lod.get(e.hi)) e.hi = e.o.geometry; e.o.geometry = far ? lodGeometry(e.hi) : e.hi; } } // (se a roupa trocou de malha, a nova vira a de perto)
}
