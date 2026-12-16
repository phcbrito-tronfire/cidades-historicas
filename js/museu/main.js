// O Museu Nacional em ruínas (Rio de Janeiro, no tempo do viajante) — inicialização e laço principal.
// O plano (docs/PLANO-MUSEU.md): o palácio por fora e o jardim (parte 1), o saguão com o Bendegó (2), as salas (3) e o
// prólogo jogável (4, js/museu/prologo.js).
import * as THREE from 'three';
import { createPost } from '../comum/post.js';
import { upgradeSky } from '../comum/ceu.js';
import { setupAmbiente } from '../comum/ambiente.js';
import { setupWind } from '../comum/vento.js';
import { setupExtras } from '../comum/extras.js';
import { warmUp, setLateWarm, modelsSettled } from '../comum/aquecer.js';
import { skipHiddenMatrices, frameGate, distanceCull } from '../comum/desempenho.js';
import { detectQuality, applyQuality, saveQuality, qualityLabel, prFloor, PROFILE, LEVELS } from '../comum/qualidade.js';
import { isTouch, canTouch, setupTouch } from '../comum/touch.js';
import { loadHumanModel } from '../comum/mixamo.js';
import { Player } from '../comum/player.js';
import { nextFrame } from '../comum/util.js';
import { setAniso, loadPBR, toTexture } from '../ouropreto/textures.js';
import { TimeOfDay, PRESETS } from '../ouropreto/sky.js';
import { buildTerrain, buildHorizon, placeName, BOUNDS, PY } from './terreno.js';
import { buildPalacio } from './palacio.js';
import { buildSaguao } from './saguao.js';
import { buildSalas } from './salas.js';
import { buildJardim } from './jardim.js';
import { setupPrologo } from './prologo.js';
import { setupFinal } from './final.js';
import { marcarAmpulheta, lerAmpulheta } from '../comum/ampulheta.js';
import { UI } from './ui.js';

const FRAME = { n: 0 };
const FIM = new URLSearchParams(location.search).has('fim'); // o final (js/museu/final.js): ele volta com os cinco grãos
const ui = new UI();

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return toTexture(c);
}

async function main() {
  let renderer;
  const Q = detectQuality();
  let quality = Q.level;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { ui.fail(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, PROFILE[quality].pr));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !PROFILE[quality].noShadow;
  renderer.shadowMap.type = PROFILE[quality].soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.getElementById('game').appendChild(renderer.domElement);
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  skipHiddenMatrices();
  scene.matrixWorldAutoUpdate = false;
  const skelUpdate = THREE.Skeleton.prototype.update;
  THREE.Skeleton.prototype.update = function () { if (this._frame === FRAME.n) return; this._frame = FRAME.n; skelUpdate.call(this); };
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 24000);
  setLateWarm(renderer, scene, camera);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera; sc.left = -140; sc.right = 140; sc.top = 140; sc.bottom = -140; sc.near = 10; sc.far = 900;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  sun.shadow.camera.layers.enable(2);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e2ee, 0x6a7a5a, 1);
  scene.add(hemi);

  const step = async (f, t) => { ui.progress(f, t); await nextFrame(); await nextFrame(); };
  await step(0.03, 'Abrindo caminho no mato...');
  const pbr = await loadPBR('assets/textures', (f) => ui.progress(0.03 + f * 0.17));
  const tex = { pbr, quality, glow: glowTexture() };
  await step(0.2, 'Preparando o viajante...');
  await loadHumanModel(null, tex, (f) => ui.progress(0.2 + f * 0.08));
  await step(0.3, 'Levantando a colina da Quinta...');
  const world = buildTerrain(scene, tex);
  const horizon = buildHorizon(scene);
  await step(0.45, 'Erguendo o palácio...');
  const palacio = buildPalacio(scene, tex);
  const saguao = buildSaguao(scene, tex, palacio);
  const salas = buildSalas(scene, tex, palacio);
  palacio.B.build(scene);
  await step(0.62, 'Deixando o mato crescer...');
  const jardim = buildJardim(scene, tex, quality, palacio);
  console.info('jardim:', jardim.counts);

  await step(0.82, 'Chegando à Quinta...');
  const player = new Player(scene, camera);
  player.bounds = BOUNDS;
  player.makeTorch(tex.glow);
  player.setLook('futuro'); // (a roupa do futuro: o chapéu e a jaqueta ele acha no museu)
  const start = FIM ? { x: -47.4, z: 6.4, f: Math.PI / 2 } : { x: 0, z: -150, f: 0 }; // no meio da alameda, de frente para o palácio (que fica para +z); no final, na sala da ampulheta, de frente para a porta
  player.place(start.x, start.z, start.f);
  if (FIM) { player.pos.y = PY + 0.6; player.vy = 0; }
  player.events.step = () => {};
  const prologo = FIM ? setupFinal({ scene, player, palacio, salas, ui }) : setupPrologo({ scene, player, palacio, salas, ui });
  if (FIM) { // o cartão de chegada e os botões do final
    const intro = document.getElementById('intro');
    intro.querySelector('.eyebrow').textContent = 'Museu Nacional · de volta'; intro.querySelector('h2').textContent = 'De volta ao museu';
    intro.querySelectorAll('p.diario').forEach((p) => p.remove());
    intro.querySelector('h2').insertAdjacentHTML('afterend', '<p class="diario">A ampulheta me trouxe de volta à mesma sala. A vitrine continua inteira, e vazia: a ampulheta está comigo.</p><p class="diario">Antes de ir embora, quero escrever nas etiquetas o que eu vi.</p>');
    document.getElementById('btn-start').textContent = 'Voltar às salas';
    for (const a of document.querySelectorAll('[data-pular]')) a.textContent = a.id === 'btn-home' ? 'Voltar às cidades →' : a.closest('#pause') ? 'Voltar às cidades' : 'Voltar às cidades →';
    document.querySelector('#intro .controls div:last-child').innerHTML = '<kbd>E</kbd> escrever e sentar';
  }

  await step(0.9, 'Acertando o céu do Rio...');
  const sky = new TimeOfDay({ scene, renderer, sunLight: sun, hemi, water: null, materials: palacio.M, torches: [], glowTex: tex.glow, lightsDef: [] });
  sky.horizon = horizon; upgradeSky(sky, { cover: 0.45, haze: [40, 420, 0.85], leve: quality !== 'alto' }); sky.apply(sky.state);
  setupAmbiente(sky, PRESETS); // ambiente por horário, contraluz e preenchimento (comum/ambiente.js)

  ui.setTime('Rio de Janeiro · muito tempo depois');
  const post = await createPost(renderer, scene, camera);
  post.grade.uniforms.uWarm.value = 0.12; post.grade.uniforms.uSat.value = 0.96; // (o ar úmido do Rio, a cor um pouco gasta)
  camera.layers.enable(3); sun.shadow.camera.layers.enable(3);
  applyQuality(quality, { renderer, sun, post });
  scene.traverse((o) => { if ((o.isInstancedMesh && (o.material.alphaTest > 0 || o.count > 300) && o.count !== undefined) || o === sky.clouds) o.layers.set(3); });
  scene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.metalness < 0.5 && !o.material.userData.keepEnv) o.material.envMapIntensity = 0.55;
    if ((o.isSprite && o !== sky.moon && o !== sky.moonGlow) || (o.isMesh && o.material && o.material.transparent && !o.isSkinnedMesh && o.material.depthWrite === false)) o.layers.set(1);
  });
  ui.progress(1, 'Quase pronto...');
  await modelsSettled();
  const wind = setupWind(scene); // folhas, capim e palmeiras ao vento (comum/vento.js)
  const extras = setupExtras({ city: 'museu', scene, camera, player, ui, post, renderer, fight: () => prologo.busy }); // opções, controle, 1ª pessoa, bússola e marcador do objetivo (comum/extras.js)
  await warmUp(renderer, scene, camera, () => post.render(0.016, 0, 0), (f, t) => ui.progressEnd(f, t));
  const cull = distanceCull(scene, camera, renderer, player.rig.root); cull.set(PROFILE[quality].px, PROFILE[quality].maxD);
  ui.progressEnd(1, 'Pronto!'); await nextFrame();
  ui.doneLoading();

  let started = false, paused = false;
  ui.showIntro(() => {
    started = true;
    const TOQUE = { menu: [['Escape', 'Menu']] };
    if (isTouch) setupTouch(player, TOQUE);
    else if (canTouch) addEventListener('touchstart', () => setupTouch(player, TOQUE), { once: true, passive: true });
  });
  const pauseEl = document.getElementById('pause');
  const togglePause = () => { paused = !paused; pauseEl.hidden = !paused; player.keys.clear(); };
  addEventListener('keydown', (e) => { if (!started || e.repeat || prologo.busy) return; if (e.code === 'Escape') togglePause(); });
  // "Pular o começo": o canto da tela, o cartão de chegada e o menu de pausa levam direto às cinco cidades
  for (const a of document.querySelectorAll('[data-pular]')) a.addEventListener('click', () => { if (!lerAmpulheta().prologo) marcarAmpulheta({ prologo: 'pulou' }); });
  pauseEl.addEventListener('click', (e) => {
    const act = e.target.dataset?.act; if (!act) return;
    if (act === 'resume') togglePause();
    if (act === 'quality') {
      quality = LEVELS[(LEVELS.indexOf(quality) + 1) % LEVELS.length]; saveQuality(quality, true);
      applyQuality(quality, { renderer, sun, post, cull });
      prMax = renderer.getPixelRatio(); prMin = prFloor(prMax);
      e.target.textContent = `Gráficos: ${qualityLabel(quality)}`;
    }
  });
  { const qb = document.querySelector('#pause [data-act=quality]'); if (qb) qb.textContent = `Gráficos: ${qualityLabel(quality)}`; }

  window.__game = { extras, player, sky, post, renderer, scene, camera, world, palacio, saguao, salas, jardim, cull, prologo, tp: (x, z, f) => player.place(x, z, f), PY };

  const clock = new THREE.Clock();
  let t = 0;
  let prMax = renderer.getPixelRatio(), prMin = prFloor(prMax);
  let frameAvg = 16, adaptT = 0;
  const adaptRes = (raw) => {
    if (document.hidden || raw > 0.25) return;
    frameAvg += (raw * 1000 - frameAvg) * 0.05;
    adaptT += raw; if (adaptT < 2) return; adaptT = 0;
    const pr = renderer.getPixelRatio(); let next = pr;
    if (frameAvg > 24 && pr > prMin) next = Math.max(prMin, pr - 0.1);
    else if (frameAvg < 15 && pr < prMax) next = Math.min(prMax, pr + 0.1);
    if (next !== pr) { renderer.setPixelRatio(next); post.resize(); }
  };
  const gate = frameGate();
  function loop(now = performance.now()) {
    requestAnimationFrame(loop);
    const idle = !started || paused;
    if (!gate(now, idle)) return;
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    renderer.shadowMap.needsUpdate = true;
    FRAME.n++;
    if (!idle) adaptRes(raw);
    if (paused) { scene.updateMatrixWorld(); post.render(dt, sky.state.night, 0); return; }
    t += dt;
    player.night = sky.state.night;
    if (started) { if (!prologo.controla?.(dt, t)) player.update(dt, t); } else player.updateCamera(dt);
    sky.update(dt, t, player.pos); wind.update(t);
    jardim.update(dt, t); salas.update(dt, t); prologo.update(dt, t, started);
    if (started) ui.setPlace(placeName(player.pos.x, player.pos.z));
    post.setFocus(ui.dialogOpen ? camera.position.distanceTo(player.pos) + 1 : 0); // (nas conversas, o fundo desfoca)
    scene.updateMatrixWorld();
    cull.update();
    post.render(dt, sky.state.night, 0);
  }
  loop();
}

main().catch((e) => { console.error(e); ui.fail('Algo deu errado ao carregar o museu: ' + e.message); });
