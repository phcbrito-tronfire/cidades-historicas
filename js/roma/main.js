// Roma, c. 117 d.C. (Trajano) — inicialização e laço principal. Primeira etapa: o relevo, o Tibre até o mar e o
// Coliseu inteiro explorável (arquibancada, arena, hipogeu); a gente, os eventos da arena e o resto da cidade vêm depois.
import * as THREE from 'three';
import { openQuiz } from '../comum/quiz.js';
const FRAME = { n: 0 };
import { getTextures, setAniso, loadPBR, retint } from './textures.js';
import { createPost } from '../comum/post.js';
import { upgradeSky } from '../comum/ceu.js';
import { setupAmbiente } from '../comum/ambiente.js';
import { setupWind } from '../comum/vento.js';
import { setupExtras } from '../comum/extras.js';
import * as side from './secundarias.js';
import { setupGround } from '../comum/superficie.js';
import { warmUp, setLateWarm, modelsSettled } from '../comum/aquecer.js';
import { makeTravel } from '../comum/viagem.js';
import { skipHiddenMatrices, frameGate, distanceCull } from '../comum/desempenho.js';
import { detectQuality, applyQuality, saveQuality, slowWatch, qualityLabel, prFloor, PROFILE, LEVELS } from '../comum/qualidade.js';
import { makeWaterFX } from '../comum/waterfx.js';
import { makeWater } from '../comum/agua.js';
import { makeUnderwater } from '../comum/submerso.js';
import { Artifacts } from './artifacts.js';
import { isTouch, canTouch, setupTouch } from '../comum/touch.js';
import { setupAmpulheta } from '../comum/ampulheta.js';
import { FB, pressTerrain, buildTerrain, buildHorizon, terrainHeight, coastC, inRiver, WATER_Y, BOUNDS, FORUM, CIRCUS, PALATINE, CAPITOL, NAUMACHIA, ISOLA } from './terrain.js';
import { COL, dOf } from './coliseu.js';
import { buildCity } from './buildings.js';
import { loadRome, dressPaving } from './cidade_alta.js';
import { loadPeople } from '../comum/gente.js';
import { CAST } from './elenco.js';
import { placeColossus } from './forum.js';
import { placeLandmarks } from './domus.js';
import { registerSculptures } from '../comum/sculptures.js';
import { loadHumanModel, setEye } from '../comum/mixamo.js';
import { Actors } from './npcs.js';
import { Player } from '../comum/player.js';
import { Quests, OBJECTIVES } from './quests.js';
import { setupWardrobe } from '../comum/roupas.js';
import { TimeOfDay, PRESETS } from './sky.js';
import { Items } from './items.js';
import { UI } from './ui.js';
import { AudioFX } from './audio.js';
import { Boats } from './barcos.js';
import { buildSea } from './mar.js';
import { Health, faint } from '../comum/vida.js';
import { Mount } from '../comum/montaria.js';
import { nextFrame } from '../comum/util.js';
import { Games } from './jogos.js';
import { Legion } from './legiao.js';
import { buildNaumachia } from './naumaquia.js';
import { Races } from './circo.js';
import { Melee } from '../comum/luta.js';
import { Arena } from './arena.js';
import { Daily } from './cotidiano.js';
import { MARKET } from './mercado.js';

// modelos do Sketchfab já usados em Atenas (o naufrágio no mar de Óstia)
registerSculptures('assets/models/gregos/', {
  tambor: { fit: 'y', rough: 0.85, tint: [0.82, 0.9, 0.8] }, coluna_jonica: { fit: 'y', rough: 0.85, tint: [0.84, 0.92, 0.82] },
  capitel_jonico: { rough: 0.85, tint: [0.82, 0.9, 0.8] },
  trirreme: { yaw: Math.PI, rough: 0.7 }, quadrirreme: { yaw: Math.PI, rough: 0.7 }, liburna: { yaw: Math.PI, rough: 0.7 }, mercante: { yaw: 0, rough: 0.8 }, barco_remo: { yaw: Math.PI / 2, rough: 0.85 },
  doryphoros: { yaw: Math.PI / 2, fit: 'y', rough: 0.4, tint: [0.7, 0.5, 0.33], metal: 0.8 }, // o Colosso (bronze) // as galeras da naumaquia
  kyrenia: { rough: 0.95, tint: [0.36, 0.4, 0.3], hide: ['Object_2', 'Object_3', 'Object_4', 'Object_5', 'Object_12', 'Object_13'] },
});
const ui = new UI();
const audio = new AudioFX();

async function main() {
  let renderer;
  const Q = detectQuality();
  let quality = Q.level;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); } catch (e) { ui.fail(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, PROFILE[quality].pr));
  { const qb = document.querySelector('#pause [data-act=quality]'); if (qb) qb.textContent = `Gráficos: ${qualityLabel(quality)}`; }
  if (isTouch) {
    document.querySelector('#intro .controls').innerHTML = '<div><b>Joystick</b> (esquerda): mover</div><div><b>Arrastar</b> (direita): girar a câmera</div><div><b>Pinça</b>: zoom</div><div><b>Pular · Correr</b> (na água: mergulhar)</div><div><b>Clima · Diário · Mapa · Menu</b> (no topo)</div>';
    document.getElementById('load-tip').textContent = 'No celular, prefira o Wi-Fi: o primeiro acesso baixa bastante coisa. Jogue com o celular deitado.';
  }
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !PROFILE[quality].noShadow; // (no mínimo, sem sombra do sol: a sombra redesenha a cena inteira a cada quadro, e é o que mais pesa num computador fraco)
  renderer.shadowMap.type = PROFILE[quality].soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  document.getElementById('game').appendChild(renderer.domElement);
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  skipHiddenMatrices();
  scene.matrixWorldAutoUpdate = false;
  const skelUpdate = THREE.Skeleton.prototype.update;
  THREE.Skeleton.prototype.update = function () { if (this._frame === FRAME.n) return; this._frame = FRAME.n; skelUpdate.call(this); };
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 20000);
  setLateWarm(renderer, scene, camera); // modelos que carregam depois compilam em segundo plano
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera; sc.left = -140; sc.right = 140; sc.top = 140; sc.bottom = -140; sc.near = 10; sc.far = 700;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  sun.shadow.camera.layers.enable(2);
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e6f4, 0xb8a078, 1);
  scene.add(hemi);

  const step = async (f, t) => { ui.progress(f, t); await nextFrame(); await nextFrame(); };
  await step(0.03, 'Cortando travertino nas pedreiras de Tívoli...');
  // gráfico alto: as superfícies de Roma no padrão de Mênfis (cidade_alta.js), baixadas junto com as fotos comuns
  const fineRome = quality === 'alto' ? loadRome() : null, finePeople = quality === 'alto' ? loadPeople(CAST, { wool: true }) : null; fineRome?.catch(() => {}); finePeople?.catch(() => {});
  const pbr = await loadPBR('assets/textures', (f) => ui.progress(0.03 + f * 0.15));
  retint(pbr.marble_01.map, { desat: 0.88, gain: 1.22, tint: [1, 1, 1.02] }); // mármore branco de Carrara, não cor de areia
  retint(pbr.pedra_clara.map, { desat: 0.6, gain: 1.12, tint: [1.02, 1, 0.97] }); // travertino: claro, quase branco
  retint(pbr.clay_roof_tiles_02.map, { desat: 0.08, gain: 1.2, tint: [1.04, 1, 0.94] }); // telhas de barro alaranjadas e vivas
  const tex = getTextures(); tex.pbr = pbr;
  if (fineRome) try { tex.fine = await fineRome; } catch (e) { console.warn('Sem as superfícies do gráfico alto; seguem as comuns', e); }
  await step(0.18, 'Chamando o povo de Roma...');
  await loadHumanModel(null, tex, (f) => ui.progress(0.18 + f * 0.07));
  await step(0.26, 'Moldando as sete colinas e o Tibre...');
  const world = buildTerrain(scene, tex);
  if (tex.fine) dressPaving(world.mat, tex.fine, { FORUM, COL, FB });
  // o Tibre e o mar Tirreno: um plano d'água só (o rio é mais barrento perto da cidade, o mar mais azul)
  const water = makeWater({
    width: 7000, height: 7000, x: -350, z: 250, y: WATER_Y, normals: tex.waterNormals, waterColor: 0x1b6a8a, shallowColor: 0x6fb8a4, tint: 0.3, tintDepth: 12, reflect: 0.5, bright: 0.45,
    clarity: 4, foam: 0.8, farDepth: 26, distortion: 3.0, size: 1.4, box: [-1060, -500, 380, 1060], res: [560, 600],
    depthAt: (x, z) => WATER_Y - terrainHeight(x, z),
  });
  scene.add(water);
  { const rb = water.onBeforeRender; water.onBeforeRender = function (...a) { const ev = PROFILE[quality].reflEvery; if (FRAME.n % (FRAME.far ? ev + 1 : ev)) return; rb.apply(this, a); }; }
  const horizon = buildHorizon(scene, tex);
  await step(0.42, 'Erguendo o Anfiteatro Flávio, arco por arco...');
  tex.quality = quality; // (as copas das árvores têm mais ou menos tufos conforme os gráficos)
  const city = buildCity(scene, tex);
  { const n = pressTerrain(world.terrain, city.floors); console.info('lajes de piso:', city.floors.length, '· vértices do chão rebaixados:', n); }
  await placeColossus(scene, city);
  await placeLandmarks(scene, city); // as estátuas de bronze (Trajano, jardim da domus)
  const fx = makeWaterFX(scene);
  const boats = new Boats(scene, city, fx, tex.glow);
  // montaria (H): cavalo — o da cavalaria romana (sem estribos, que ainda não existiam)
  const mount = new Mount(scene, 'cavalo', { toast: (m) => ui.toast(m), roman: true }); // cavalo castanho com a sela de quatro cornos da cavalaria romana
  const health = new Health({ onDeath: () => onDeath(), onHurt: () => player.hurt() });
  const sea = await buildSea(scene, tex, { onSting: () => { health.damage(12); ui.toast('Ai! Uma água-viva — queima como fogo.'); } });

  await step(0.68, 'Abrindo os portões do Coliseu...');
  if (finePeople) try { await finePeople; } catch (e) { console.warn('Sem as pessoas detalhadas; seguem as comuns', e); }
  const actors = new Actors(scene, city);
  actors.camera = camera;
  actors.spawnRome(); // povo de Roma pelas ruas, no Fórum e em volta do Coliseu
  actors.spawnRomeKey(COL); // personagens com conversa
  const items = new Items(scene, tex.glow);

  await step(0.82, 'Preparando o explorador...');
  const player = new Player(scene, camera);
  player.events.swoosh = () => audio?.swoosh?.(); // (o golpe de katana)
  player.bounds = BOUNDS;
  player.makeTorch(tex.glow);
  const start = city.spots.start;
  player.place(start.x, start.z, Math.PI / 2);
  player.events.swim = (p, f, sp, dt, t) => fx.swim(p, f, sp, dt, t);
  player.events.stopSwim = () => fx.stopSwim();
  player.events.handIn = (p, f, pw) => fx.handIn(p, f, pw);
  player.events.handOut = (p) => fx.handOut(p);
  player.events.kick = (p, f) => fx.kick(p, f);
  player.events.drip = (p) => fx.drip(p);
  player.events.ripple = (p, s) => fx.ripple(p, s);
  player.events.splash = (p, s = 1) => { fx.splash(p, s); audio.splash(); };
  player.events.step = (jump, run, built) => audio.step(jump, run, built);
  player.events.wadeStep = (p, run) => { fx.ripple(p, run ? 1.1 : 0.8); fx.splash(p, run ? 0.22 : 0.14); audio.wade(run); }; // (andando com água pelas canelas)
  mount.onHoof = (o) => { audio.hoof(o); if (o.wet) fx.ripple(new THREE.Vector3(o.at.x, o.wl + 0.02, o.at.z), 1.2); };

  await step(0.9, 'Acendendo as tochas do ambulacro...');
  if (tex.fine) { PRESETS.tarde.hemiGround = 0xa89a88; PRESETS.manha.hemiGround = 0x7c7168; PRESETS.tarde.hemiSky = 0xe2e1de; } // (o chão agora é pedra e terra: a claridade que volta dele não é mais esverdeada)
  const sky = new TimeOfDay({ scene, renderer, sunLight: sun, hemi, water, materials: city.M, torches: city.torches, glowTex: tex.glow, lightsDef: city.lights });
  sky.horizon = horizon; upgradeSky(sky, { cover: 0.42, leve: quality !== 'alto' }); sky.apply(sky.state); // céu, nuvens e ar novos (comum/ceu.js)
  setupAmbiente(sky, PRESETS, { fill: { manha: 1.7 }, env: { manha: 4.8 }, tint: { manha: [0.8, 1.04, 1.1], ...(tex.fine && { tarde: [1.18, 1.01, 0.82] }) } }); // (a pedra clara na sombra ficava azul) // ambiente por horário, contraluz e preenchimento (comum/ambiente.js)
  const quests = new Quests(scene, city, tex.glow, ui, audio);
  const amp = setupAmpulheta({ cidade: 'roma', quests, player, final: 'prefeito' }); // (a ampulheta do viajante: os grãos, os pensamentos dele, o partir)
  const extraLooks = []; // (a roupa de gladiador: entra na lista quando o resto de Roma estiver pronto, logo abaixo)
  const wardrobe = setupWardrobe({ player, city: 'roma', quests, objectives: OBJECTIVES, toast: (m, k, ms) => ui.toast(m, k, ms), extra: extraLooks }); // roupas do explorador (V)
  const artifacts = new Artifacts(scene, city, ui, audio, () => quests.complete('artefatos'));
  quests.artifactCount = artifacts.count;
  // os jogos do Coliseu: o programa muda a cada novo dia (gladiadores, caçada, desfile, batalha naval)
  const games = new Games(scene, city, { toast: (m, k, ms) => ui.toast(m, k, ms), info: (c) => artifacts.showInfo(c), audio, quality, renderer });
  games.lastPhase = sky.current;
  setEye(camera); // (a centúria, as tripulações, o circo: de longe, cada pessoa numa malha só)
  const legion = new Legion(scene); // uma centúria marchando em volta do Coliseu
  const naumachia = buildNaumachia(scene, city.M, games.crowd.geometry, games.crowd.material, { fx, toast: (m, k, ms) => ui.toast(m, k, ms), quality });
  const races = new Races(scene, { crowdGeo: games.crowd.geometry, crowdMat: games.crowd.material, quality, toast: (m, k, ms) => ui.toast(m, k, ms), excite: () => { games.excite = 1; } }); // bigas no Circo Máximo
  const daily = new Daily(scene, city, { quality });
  quests.refs = { boats, mount, sea }; // objetivos que dependem do barco, da montaria e do naufrágio
  races.onWin = () => quests.complete('circo');
  // os jogos de Roma (lutar no Coliseu, caçar na arena, correr no Circo) só se abrem para quem concluiu a cidade inteira
  const romeDone = () => OBJECTIVES.every((o) => quests.isDone(o.id)) && artifacts.count >= artifacts.total;
  games.canFight = romeDone;
  // a luta (legionário e gladiador) e a arena do Coliseu: o guarda, os combates, a caçada e os prêmios
  const melee = new Melee(scene, player, { health, audio, toast: (m, k, ms) => ui.toast(m, k, ms), blood: games.blood });
  const arena = new Arena(scene, { games, player, melee, health, ui, audio, artifacts, toast: (m, k, ms) => ui.toast(m, k, ms), eligible: romeDone, faint });
  races.onPlayerFinish = (place) => { if (place === 1 && !arena.has('auriga')) setTimeout(() => arena.award('auriga'), 1500); };
  extraLooks.push({ id: 'gladiador', ok: romeDone, msg: 'Você conheceu Roma inteira: todos os objetivos e todos os artefatos! Ganhou a roupa de gladiador (mirmilão). Vestido com ela (V), procure o guarda na entrada oeste do Coliseu; e no Circo Máximo, o organizador das corridas.' });
  wardrobe.check(); // jumentos, pombos, barcaças no Tibre, bois no mercado

  await step(0.96, 'Desenhando o mapa de Roma...');
  const mapJob = ui.buildMapBackground([
    ['Coliseu', 0, -COL.B - 10], ['Fórum Romano', FORUM.x, FORUM.z], ['Palatino', PALATINE.x, PALATINE.z], ['Capitólio', CAPITOL.x, CAPITOL.z],
    ['Circo Máximo', CIRCUS.x, CIRCUS.z], ['Fórum Boário', MARKET.x, MARKET.z], ['Tibre', -600, -150], ['Ilha Tiberina', ISOLA.x - 40, ISOLA.z], ['Naumaquia de Trajano', NAUMACHIA.x, NAUMACHIA.z - 75],
    ['Campo de Marte', -420, -330], ['Panteão', -330, -290], ['Fórum de Trajano', -243, -150], ['Termas de Trajano', 120, -230], ['Aqueduto (Aqua Claudia)', 200, 290], ['Aventino', -330, 400], ['Célio', 95, 205], ['Esquilino', 210, -60], ['Mar Tirreno', -860, 780], ['Portus de Trajano', city.spots.portus.x, city.spots.portus.z - 70], ['Óstia', city.spots.ostia.x - 40, city.spots.ostia.z - 30],
  ]);
  ui.renderObjectives(quests);
  ui.setTime('Tarde');
  const post = await createPost(renderer, scene, camera);
  const underwater = makeUnderwater(scene, water, { color: 0x2a8a8a, near: 0.8, far: 30 });
  post.grade.uniforms.uUnderCol.value.setRGB(0.18, 0.55, 0.55);
  post.grade.uniforms.uWarm.value = 0.3; post.grade.uniforms.uSat.value = 1.2; // Roma de mármore branco e cores vivas: sem o filtro dourado que deixava tudo bege
  camera.layers.enable(3); sun.shadow.camera.layers.enable(3);
  applyQuality(quality, { renderer, sun, post, actors });
  scene.traverse((o) => { if ((o.isInstancedMesh && (o.material.alphaTest > 0 || o.count > 300 || o.userData.many) && o.count !== undefined) || o === sky.clouds) o.layers.set(3); });
  scene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.metalness < 0.5 && !o.material.userData.keepEnv) o.material.envMapIntensity = 0.55;
    if ((o.isSprite && o !== sky.moon && o !== sky.moonGlow) || (o.isMesh && o.material && o.material.transparent && !o.isSkinnedMesh && o.material.depthWrite === false)) o.layers.set(1);
  });
  water.layers.set(1);
  // viagem rápida: pontos azuis no mapa (M); clicou, o explorador vai até lá numa coluna de luz (antes do aquecimento: a luz já compilada)
  const travel = makeTravel({ scene, player, toast: (m) => ui.toast(m), points: [
    { name: 'Coliseu', sub: 'a entrada norte do anfiteatro', x: 0, z: -COL.B - 14, lx: 0, lz: 0 },
    { name: 'Fórum Romano', sub: 'templos, basílicas e a Via Sacra', x: FORUM.x, z: FORUM.z, lx: FORUM.x - 50, lz: FORUM.z },
    { name: 'Palatino', sub: 'os palácios dos imperadores', x: PALATINE.x, z: PALATINE.z, lx: PALATINE.x, lz: PALATINE.z + 50 },
    { name: 'Capitólio', sub: 'o templo de Júpiter', x: CAPITOL.x + 25, z: CAPITOL.z, lx: CAPITOL.x, lz: CAPITOL.z },
    { name: 'Circo Máximo', sub: 'a pista das corridas de bigas', x: CIRCUS.x - 60, z: CIRCUS.z + 14, lx: CIRCUS.x + 100, lz: CIRCUS.z + 14 },
    { name: 'Panteão', sub: 'o templo de todos os deuses', x: -330, z: -290, lx: -330, lz: -260 },
    { name: 'Ilha Tiberina', sub: 'o templo de Esculápio no meio do Tibre', x: ISOLA.x, z: ISOLA.z, lx: ISOLA.x + 30, lz: ISOLA.z },
    { name: 'Naumaquia de Trajano', sub: 'as batalhas navais', x: NAUMACHIA.x, z: NAUMACHIA.z - 75, lx: NAUMACHIA.x, lz: NAUMACHIA.z },
    { name: 'Portus de Trajano', sub: 'o porto hexagonal', x: city.spots.portus.x, z: city.spots.portus.z, lx: city.spots.portus.x, lz: city.spots.portus.z + 40 },
    { name: 'Óstia', sub: 'a cidade portuária na foz do Tibre', x: city.spots.ostia.x, z: city.spots.ostia.z, lx: city.spots.ostia.x + 30, lz: city.spots.ostia.z },
  ],
    close: () => { mapOpen = ui.toggleBigMap(player, hints()); }, before: (p) => { if (boats.riding) boats.leave(player, city.spots.quay); if (mount.state === 'riding') mount.dismount(player); return true; } });
  ui.onMapDrawn = (ctx, toPx) => travel.draw(ctx, toPx);
  ui.progress(1, 'Recebendo os últimos modelos...');
  await modelsSettled(); // barcos, peixes, golfinhos... todos em cena antes de compilar (senão travava na beira do mar)
  const wind = setupWind(scene); // folhas, capim e palmeiras ao vento (comum/vento.js)
  setupGround(BOUNDS, [0.6, 0.55, 0.47, 0.75]); // sujeira no pé das paredes (comum/superficie.js)
  const extras = setupExtras({ city: 'roma', scene, camera, player, ui, quests, audio, health, post, renderer, sky, objectives: OBJECTIVES, finalId: 'prefeito', fight: () => melee.right || arena.running || races.driving, artifacts, M: city.M, glowMap: tex.glow, actorsOf: () => actors.key, side }); // opções, controle, 1ª pessoa, bússola e marcador do objetivo (comum/extras.js)
  await warmUp(renderer, scene, camera, () => post.render(0.016, 0, 0), (f, t) => ui.progressEnd(f, t)); await mapJob;
  const cull = distanceCull(scene, camera, renderer, player.rig.root); cull.set(PROFILE[quality].px, PROFILE[quality].maxD);
  ui.progressEnd(1, 'Pronto!'); await nextFrame();
  ui.doneLoading();

  // ---------------- estado de jogo ----------------
  let started = false, paused = false, mapOpen = false;
  ui.showIntro(() => {
    started = true; health.show(true); health.render();
    if (Q.software) ui.toast('Seu navegador está sem aceleração de vídeo, por isso o jogo fica pesado. No Chrome: Configurações › Sistema › ligue "Usar aceleração de gráficos" e reinicie o navegador.', 'quest', 14000);
    const TOQUE = { menu: [['KeyJ', 'Diário de viagem'], ['KeyM', 'Mapa'], ['KeyK', 'Artefatos'], ['KeyC', 'Mudar a hora'], ['KeyH', 'Chamar o cavalo'], ['KeyV', 'Trocar de roupa'], ['Escape', 'Pausa e opções']] }; // (o ☰ no celular)
    if (isTouch) { setupTouch(player, TOQUE); ui.toggleJournal(); }
    else if (canTouch) addEventListener('touchstart', () => setupTouch(player, TOQUE), { once: true, passive: true });
    audio.start();
    if (quests.done.size === 0) ui.toast('À sua frente, o Coliseu. Entre por qualquer um dos arcos do térreo.', 'quest', 6500);
  });

  // ---------------- conversas ----------------
  let ended = quests.isDone('prefeito');
  const conversation = (k) => {
    const def = k.def;
    if (def.id === 'macro' && !quests.finalUnlocked()) return quickLine(k, def.name, `${def.locked} (${quests.count()}/10 objetivos)`);
    k.talking = true; player.locked = true; k.read = k.read || new Set();
    ui.openDialog(def); audio.talk();
    const close = () => {
      ui.closeDialog(); k.talking = false; player.locked = false;
      if (def.id === 'macro' && k.read.size > 0 && !ended) { ended = true; setTimeout(showEnding, 900); } // (a audiência: o grão da ampulheta)
    };
    const topic = (i, page) => {
      const tp = def.topics[i]; k.read.add(i);
      if (def.objective) quests.complete(def.objective);
      const last = page >= tp.a.length - 1;
      ui.say(tp.a[page], [{ label: last ? 'Voltar às perguntas' : 'Continuar...', cb: () => (last ? menu(false) : topic(i, page + 1)) }]);
    };
    const menu = (first) => {
      const opts = def.topics.map((tp, i) => ({ label: tp.q, read: k.read.has(i), cb: () => topic(i, 0) }));
      opts.unshift(...extras.missions.options(def, () => menu(false))); // (missões secundárias, comum/missoes.js)
      opts.push({ label: 'Até logo.', cb: () => ui.say(def.bye, [{ label: '(Despedir-se)', cb: close }]) });
      ui.say(first ? extras.missions.greet(def, def.greet) : ['O que mais você quer saber?', 'Pergunte, viajante.', 'Mais alguma curiosidade?'][Math.floor(Math.random() * 3)], opts);
    };
    menu(true);
  };
  const quickLine = (o, name, text) => {
    o.talking = true; player.locked = true; ui.openDialog({ name, title: '' }); audio.talk();
    ui.say(text, [{ label: '(Seguir caminho)', cb: () => { ui.closeDialog(); o.talking = false; player.locked = false; } }]);
  };
  const NAMES = { villager: 'Romano', soldier: 'Legionário', worker: 'Trabalhador', child: 'Criança' };
  const talkTo = (target) => { if (target.type === 'npc') return conversation(target.o); const o = target.o; quickLine(o, NAMES[target.type] || 'Romano', (o.lines || ['...'])[Math.floor(Math.random() * (o.lines || ['...']).length)]); };

  // ---------------- teclado ----------------
  addEventListener('keydown', (e) => {
    if (!started || e.repeat) return;
    if (!ui.dialogOpen && !paused && artifacts.key(e)) return;
    if (e.code === 'Escape') { if (mapOpen) { mapOpen = ui.toggleBigMap(player, hints()); return; } togglePause(); return; }
    if (paused || ui.dialogOpen) return;
    switch (e.code) {
      case 'KeyE': {
        if (boats.riding) { boats.leave(player, city.spots.quay); ui.toast('Você desembarcou.'); break; }
        if (races.driving || arena.running) break;
        if (arena.nearGuard(player.pos, sky.state.night > 0.5)) { arena.talk(sky.state.night > 0.5); break; }
        if (races.nearOrganizer?.(player.pos)) { races.talk({ ui, audio, player, eligible: romeDone(), night: sky.state.night > 0.5 }); break; }
        const tgt = actors.nearestInteractable(player.pos); if (tgt) { talkTo(tgt); break; }
        const b = boats.nearestBoardable(player.pos); if (b) { boats.board(player, b); ui.toast('↑ remar · ↓ ré · ← → leme · E: descer', '', 5000); }
        break;
      }
      case 'KeyC': { const p = sky.next(); ui.setTime(p.label); ui.toast(p.msg); games.onTime(sky.current); break; }
      case 'KeyJ': ui.toggleJournal(); break;
      case 'KeyH': mount.key(player); break;
      case 'KeyM': mapOpen = ui.toggleBigMap(player, hints()); break;
    }
  });
  const pauseEl = document.getElementById('pause');
  document.getElementById('btn-quiz-end')?.addEventListener('click', () => { const en = document.getElementById('ending'); if (en) en.hidden = true; openQuiz('roma', () => { if (en) en.hidden = false; }); });
  const togglePause = () => { paused = !paused; pauseEl.hidden = !paused; player.keys.clear(); };
  pauseEl.addEventListener('click', (e) => {
    const act = e.target.dataset?.act; if (!act) return;
    if (act === 'resume') togglePause();
    if (act === 'quiz') { pauseEl.hidden = true; openQuiz('roma', () => { pauseEl.hidden = !paused; }); } // (perguntas sobre a cidade, com o jogo parado)
    if (act === 'sound') { audio.setEnabled(!audio.enabled); e.target.textContent = `Som: ${audio.enabled ? 'ligado' : 'desligado'}`; }
    if (act === 'music') { audio.setMusic(!audio.musicOn); e.target.textContent = `Música: ${audio.musicOn ? 'ligada' : 'desligada'}`; }
    if (act === 'quality') {
      quality = LEVELS[(LEVELS.indexOf(quality) + 1) % LEVELS.length]; saveQuality(quality, true);
      applyQuality(quality, { renderer, sun, post, actors, cull });
      prMax = renderer.getPixelRatio(); prMin = prFloor(prMax);
      e.target.textContent = `Gráficos: ${qualityLabel(quality)}`;
    }
    if (act === 'reset') { if (confirm('Apagar o progresso e recomeçar a jornada?')) { quests.reset(); travel.reset(); location.reload(); } }
  });
  function showEnding() {
    amp.fim(`Nesta viagem: ${quests.count()} de ${OBJECTIVES.length - 1} objetivos.`);
    document.getElementById('ending').hidden = false; audio.chime();
  }
  const hints = () => { const h = []; for (const o of OBJECTIVES) { if (quests.isDone(o.id) || (o.id === 'prefeito' && !quests.finalUnlocked())) continue; const hh = quests.hintFor(o); if (hh) h.push(hh); if (h.length >= 3) break; }
    if (!h.length && romeDone()) { h.push([arena.guardPos.x, arena.guardPos.z]); if (races.org) h.push([races.org.rig.root.position.x, races.org.rig.root.position.z]); } // (Roma concluída: os pontos amarelos levam ao guarda do Coliseu e ao organizador das corridas)
    return h; };

  // ---------------- nome do lugar ----------------
  const placeName = () => {
    const p = player.pos, x = p.x, z = p.z, d = dOf(x, z), Y = COL.y;
    if (d < COL.D + COL.amb + COL.wall) {
      if (d < 0) return p.y < Y - 1.5 ? 'Coliseu — hipogeu' : 'Coliseu — arena';
      if (d < COL.podium && p.y > Y + 2) return 'Coliseu — pódio dos senadores';
      if (d < COL.D && p.y > Y + 2) return 'Coliseu — arquibancada';
      return 'Coliseu — ambulacro';
    }
    if (boats.riding) return coastC(x, z) > 0 ? 'De barco no mar Tirreno' : 'De barco no Tibre';
    if (player.swimming) return coastC(x, z) > 0 ? 'Mar Tirreno' : 'Rio Tibre';
    { const m = city.zones.mercado; if (m && x > m[0] && x < m[1] && z > m[2] && z < m[3] && !inRiver(x, z, 0)) return 'Fórum Boário — mercado'; }
    if (inRiver(x, z, 20)) return 'Margem do Tibre';
    if (Math.abs(x - FORUM.x) < FORUM.hw && Math.abs(z - FORUM.z) < FORUM.hd) return 'Fórum Romano';
    { const t2 = city.zones.trajano; if (t2 && x > t2[0] && x < t2[1] && z > t2[2] && z < t2[3]) return 'Fórum de Trajano'; }
    if (Math.abs(x - CIRCUS.x) < CIRCUS.hw && Math.abs(z - CIRCUS.z) < CIRCUS.hd) return 'Circo Máximo';
    { const z2 = city.zones.termas; if (z2 && x > z2[0] && x < z2[1] && z > z2[2] && z < z2[3]) return 'Termas de Trajano'; }
    if (Math.hypot(x + 330, z + 250) < 40) return 'Panteão (em obras)';
    if (Math.hypot(x - FORUM.x, z - FORUM.z) > 400 && Math.hypot(x, z) < 120) return 'Vale do Coliseu';
    if (Math.hypot(x - PALATINE.x, z - PALATINE.z) < 110) return 'Palatino';
    if (Math.hypot(x - CAPITOL.x, z - CAPITOL.z) < 70) return 'Capitólio';
    { const o = city.zones.portus; if (o && x > o[0] && x < o[1] && z > o[2] && z < o[3]) return 'Portus — o porto de Trajano'; }
    { const o = city.zones.ostia; if (o && x > o[0] && x < o[1] && z > o[2] && z < o[3]) return 'Porto de Óstia'; }
    if (coastC(x, z) > -150) return 'Litoral de Óstia';
    return 'Roma';
  };

  // ---------------- vida ----------------
  const onDeath = () => {
    if (arena.playerDown()) return; // (na arena, quem decide é a plateia)
    player.locked = true; player.collapse();
    faint('Você desmaiou... e acordou junto ao Coliseu, com a cabeça doendo.', () => {
      player.diving = false; player.swimming = false; player.breath = 60;
      player.place(start.x, start.z, Math.PI / 2); health.revive(70); player.rig.once = null; player.locked = false;
    });
  };

  window.__game = { cull, extras, amp, melee, arena, naumachia, games, legion, races, daily, mount, player, quests, sky, actors, items, post, renderer, scene, camera, artifacts, boats, city, health, sea, tp: (x, z, f) => player.place(x, z, f) };

  // ---------------- laço ----------------
  const clock = new THREE.Clock();
  let t = 0, miniT = 0, wardT = 0;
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
  const slow = slowWatch(() => {
    const i = LEVELS.indexOf(quality); if (i >= LEVELS.length - 1) return;
    quality = LEVELS[i + 1]; saveQuality(quality); applyQuality(quality, { renderer, sun, post, actors, cull });
    prMax = renderer.getPixelRatio(); prMin = prFloor(prMax);
    const qb = document.querySelector('#pause [data-act=quality]'); if (qb) qb.textContent = `Gráficos: ${qualityLabel(quality)}`;
    ui.toast(`O jogo estava pesado neste computador: gráficos no modo ${qualityLabel(quality)}. Dá para trocar no menu (Esc).`, 'quest', 7000);
  });
  const gate = frameGate();
  function loop(now = performance.now()) {
    requestAnimationFrame(loop);
    const idle = !started || paused || mapOpen || artifacts.open;
    if (!gate(now, idle)) return;
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    renderer.shadowMap.needsUpdate = true;
    FRAME.n++;
    FRAME.far = !inRiver(player.pos.x, player.pos.z, 120) && coastC(player.pos.x, player.pos.z) < -260;
    if (!idle) { adaptRes(raw); if (started && !ui.dialogOpen) slow(raw); }
    if (paused) { scene.updateMatrixWorld(); post.render(dt, sky.state.night, underwater.amount); return; }
    t += dt;
    player.night = sky.state.night;
    boats.night = sky.state.night;
    boats.update(dt, t, player);
    travel.update(dt, started && !paused); // (a viagem, e os lugares que se liberam ao chegar)
    if (started) melee.tick(); // (liga a luta antes do explorador se mexer: o Espaço vira esquiva, o passo encurta no golpe)
    if (boats.riding) { /* o barco posiciona o explorador */ }
    else if (races.driving) { /* a biga posiciona o explorador (races.update) */ }
    else if (mount.state === 'riding') mount.update(dt, t, player);
    else { if (started && !mapOpen && !artifacts.open) player.update(dt, t); else player.updateCamera(dt); mount.update(dt, t, player); }
    if (started) artifacts.update(dt, t, player);
    if (quests.artifactCount !== artifacts.count) { quests.artifactCount = artifacts.count; ui.renderObjectives(quests); }
    if (started && sky.state.night < 0.5 && Math.hypot(player.pos.x / COL.A, player.pos.z / COL.B) < 1.2) { quests.seenEvents.add(games.event.id === 'naumachia' ? null : games.event.id); quests.seenEvents.delete(null); if (quests.seenEvents.size >= 3) quests.complete('jogos'); }
    actors.update(dt, t, player, quests, sky.state.night);
    games.cam = camera.position; games.update(dt, t, player, sky.state.night);
    arena.update(dt, t, sky.state.night > 0.5);
    if ((wardT = (wardT || 0) - dt) <= 0) { wardT = 2; wardrobe.check(); } /* (a roupa de gladiador chega quando o último artefato é achado) */
    legion.update(dt, t, player);
    races.update(dt, t, player, sky.state.night);
    daily.update(dt, t, player);
    naumachia.update(dt, t, player, games.event.id === 'naumachia' && sky.state.night < 0.5);
    sea.update(dt, t, player);
    if (started) health.update(dt, player);
    items.update(t, player.pos);
    quests.update(dt, t, player);
    sky.update(dt, t, player.pos); wind.update(t);
    water.material.uniforms.time.value += dt * 0.6;
    { const u = water.material.uniforms.uSwim.value; u.set(player.pos.x, 0, player.pos.z, player.swimming ? Math.min(1, u.w + dt * 2) : Math.max(0, u.w - dt * 2)); }
    world.mat.userData.U.uTime.value = t;
    fx.update(dt);
    if (started) {
      const parts = [];
      if (!ui.dialogOpen && !races.driving && races.nearOrganizer?.(player.pos)) parts.push('<kbd>E</kbd> Falar com o organizador das corridas');
      if (!ui.dialogOpen && !arena.running && arena.nearGuard(player.pos, sky.state.night > 0.5)) parts.push('<kbd>E</kbd> Falar com o guarda do Coliseu');
      { const ah = arena.hint(); if (ah) parts.push(ah); const mh = !races.driving && melee.hint(); if (mh) parts.push(mh); }
      const tgt = !ui.dialogOpen && !races.driving && !arena.running && actors.nearestInteractable(player.pos);
      if (tgt) parts.push(`<kbd>E</kbd> Falar com ${tgt.type === 'npc' ? tgt.o.def.name : (tgt.type === 'child' ? 'a ' : 'o ') + (NAMES[tgt.type] || 'romano').toLowerCase()}`);
      { const bt = !tgt && !boats.riding && boats.nearestBoardable(player.pos); if (bt) parts.push('<kbd>E</kbd> Embarcar no ' + (bt.name || 'barco')); if (boats.riding) parts.push('<kbd>↑</kbd> Remar · <kbd>↓</kbd> Ré · <kbd>←→</kbd> Leme · <kbd>E</kbd> Descer'); }
      if (mount.state === 'riding') parts.push('<kbd>Shift</kbd> Galopar · <kbd>H</kbd> Desmontar');
      else if (mount.state !== 'none' && mount.pos.distanceTo(player.pos) < 3.2) parts.push('<kbd>H</kbd> Montar no cavalo');
      ui.prompt(parts.join(' &nbsp;·&nbsp; '));
      ui.setPlace(placeName());
      miniT -= dt;
      if (miniT <= 0) { ui.drawMinimap(player, actors.key.map((k) => ({ x: k.pos.x, z: k.pos.z, done: quests.isDone(k.def.objective) })), hints()); miniT = 0.1; }
      const cc = coastC(player.pos.x, player.pos.z);
      audio.update(dt, { nearWater: 0, night: sky.state.night > 0.5, market: 0, sea: Math.max(0, Math.min(1, 1 - -cc / 90)) });
    }
    post.setFocus(ui.dialogOpen ? camera.position.distanceTo(player.pos) + 1 : 0); // (nas conversas, o fundo desfoca)
    const under = underwater.update(dt, camera, player);
    scene.updateMatrixWorld();
    cull.update();
    post.render(dt, sky.state.night, under);
  }
  loop();
}

main().catch((e) => { console.error(e); ui.fail('Algo deu errado ao carregar Roma: ' + e.message); });
