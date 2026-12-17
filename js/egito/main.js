// Mênfis, c. 1250 a.C. — inicialização e laço principal
import * as THREE from 'three';
import { openQuiz } from '../comum/quiz.js';
const FRAME = { n: 0 };
import { getTextures, setAniso, loadPBR, buildPhotoComposites, labelTexture } from './textures.js';
import { loadHieroFont } from './hieroglifos.js';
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
import { makeUnderwater } from '../comum/submerso.js';
import { Artifacts } from './artifacts.js';
import { isTouch, canTouch, setupTouch } from '../comum/touch.js';
import { setupAmpulheta } from '../comum/ampulheta.js';
import { pressTerrain, buildTerrain, buildVegetation, buildHorizon, riverX, LAKE, terrainHeight, groundHeight, WORLD, setPoolWater } from './terrain.js';
import { stillWater } from '../comum/aguaparada.js';
import { buildCity } from './buildings.js';
import { setCharTextures } from './characters.js';
import { placeSculptures, sculptureInstance, registerSculptures } from '../comum/sculptures.js';
// esculturas e barcos modelados (Sketchfab, CC BY): ver sculptures.js
registerSculptures('assets/models/estatuas/', {
  esfinge_giza: { yaw: Math.PI / 2, rough: 0.88 },
  esfinge_avenida: { rot: [Math.PI, 0, Math.PI], yaw: Math.PI / 2, layer: 3 },
  // fit 'y': o tamanho pedido é a altura (estátuas em pé)
  anubis: { yaw: Math.PI / 2, rough: 0.42, fit: 'y', tint: [0.8, 0.76, 0.72], env: 0.9 }, // granito preto polido, com o entalhe visível
  barco: { yaw: Math.PI / 2, rough: 0.85 }, // barquinho de papiro com toldo
  trono: { yaw: Math.PI / 2, rough: 0.4, fit: 'y', keepMetal: true },
  navio: { yaw: Math.PI / 2 },
  navio2: { yaw: 0 },
  anubis_deitado: { rot: [Math.PI / 2, 0, 0], yaw: Math.PI, rough: 0.6, tint: [1.5, 1.45, 1.4] },
});
import { Festivals } from './festas.js';
import { loadAvenue, buildAvenue, avenueHeight, loadHouses, buildHouses, loadPlants, buildPlants } from './avenida.js';
import { loadCity, dressGround } from './cidade_alta.js';
import { loadPeople } from '../comum/gente.js';
import { CAST, cast } from './elenco.js';
import { loadHumanModel, makeHumanoid, animateHumanoid, playOnce, makeStatue } from '../comum/mixamo.js';
import { Actors } from './npcs.js';
import { Player } from '../comum/player.js';
import { Quests, OBJECTIVES } from './quests.js';
import { setupWardrobe } from '../comum/roupas.js';
import { TimeOfDay, PRESETS } from './sky.js';
import { Items } from './items.js';
import { UI } from './ui.js';
import { AudioFX } from './audio.js';
import { GUARD_LINES } from './dialogues.js';
import { buildNile } from './nilo.js';
import { SonsFeras } from '../comum/sons-feras.js';
import { Melee } from '../comum/luta.js';
import { Seasons } from './estacoes.js';
import { buildNileRuins } from './ruinas.js';
import { Health, faint } from '../comum/vida.js';
import { Mount } from '../comum/montaria.js';
import { nextFrame, pick, rr, rand } from '../comum/util.js';
import { groundAt, waterAt, addBox, setTerrain } from '../comum/collision.js';

const ui = new UI();
const audio = new AudioFX();

async function main() {
  // ---------------- renderizador ----------------
  let renderer;
  // nível de gráfico pela placa de vídeo (ou o que o jogador escolheu antes); desce sozinho se ficar pesado
  const Q = detectQuality();
  let quality = Q.level;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch (e) { ui.fail(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, PROFILE[quality].pr));
  { const qb = document.querySelector('#pause [data-act=quality]'); if (qb) qb.textContent = `Gráficos: ${qualityLabel(quality)}`; }
  if (isTouch) {
    document.querySelector('#intro .controls').innerHTML = '<div><b>Joystick</b> (esquerda): mover</div><div><b>Arrastar</b> (direita): girar a câmera</div><div><b>Pinça</b>: zoom</div><div><b>Pular · Correr</b></div><div><b>Falar · Pegar · Usar</b></div><div><b>Clima · Diário · Artefatos · Mapa · Menu</b> (no topo)</div>';
  }
  if (isTouch) document.getElementById('load-tip').textContent = 'No celular, prefira o Wi-Fi: o primeiro acesso baixa cerca de 45 MB. Jogue com o celular deitado.';
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !PROFILE[quality].noShadow; // (no mínimo, sem sombra do sol: a sombra redesenha a cena inteira a cada quadro, e é o que mais pesa num computador fraco)
  renderer.shadowMap.type = PROFILE[quality].soft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  // a sombra do sol é calculada uma vez por quadro (antes, o reflexo do Nilo e a oclusão refaziam o mapa a cada render)
  renderer.shadowMap.autoUpdate = false;
  document.getElementById('game').appendChild(renderer.domElement);
  setAniso(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const scene = new THREE.Scene();
  skipHiddenMatrices();
  // as matrizes da cena são atualizadas uma vez por quadro, no laço (o reflexo do Nilo e a oclusão renderizam a cena
  // de novo e, com a atualização automática, recalculavam ~9 mil objetos a cada passada)
  scene.matrixWorldAutoUpdate = false;
  // o esqueleto de cada personagem também é calculado uma vez por quadro, não em cada passada
  const skelUpdate = THREE.Skeleton.prototype.update;
  THREE.Skeleton.prototype.update = function () { if (this._frame === FRAME.n) return; this._frame = FRAME.n; skelUpdate.call(this); };
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.15, 20000);
  setLateWarm(renderer, scene, camera); // modelos que carregam depois compilam em segundo plano
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); // sombras nítidas num raio bem maior
  const sc = sun.shadow.camera; sc.left = -140; sc.right = 140; sc.top = 140; sc.bottom = -140; sc.near = 10; sc.far = 700;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  sun.shadow.camera.layers.enable(2); // personagens projetam sombra
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x9c7a52, 1);
  scene.add(hemi);

  const step = async (f, t) => { ui.progress(f, t); await nextFrame(); await nextFrame(); };

  // ---------------- mundo ----------------
  await step(0.03, 'Trazendo pedras, areia e linho de verdade...');
  let pbr = null;
  try { pbr = await loadPBR('assets/textures', (f) => ui.progress(0.03 + f * 0.12)); }
  catch (e) { console.warn('Texturas fotográficas indisponíveis, usando as procedurais', e); }
  await loadHieroFont('assets/fonts/NotoSansEgyptianHieroglyphs-Regular.ttf'); // os hieróglifos de verdade das paredes
  const tex = getTextures(!!pbr);
  tex.pbr = pbr;
  if (pbr) buildPhotoComposites(tex, pbr);
  setCharTextures(tex);
  await step(0.15, 'Despertando o povo de Mênfis...');
  // (gráfico alto: cenário e moradores detalhados começam a baixar já, enquanto o resto é montado)
  const fineCity = quality === 'alto' && pbr ? Promise.all([loadAvenue(), loadHouses(), loadPlants(), loadCity()]) : null, finePeople = quality === 'alto' ? loadPeople(CAST) : null; fineCity?.catch(() => {}); finePeople?.catch(() => {});
  await loadHumanModel('assets/models/humano.glb', tex, (f) => ui.progress(0.15 + f * 0.05));
  await step(0.18, 'Escavando o leito do Nilo...');
  const world = buildTerrain(scene, tex);
  // reflexo do Nilo: com o jogador longe do rio (> 90 m) ele é refeito em quadros alternados — de longe o reflexo é
  // uma faixa fina no horizonte e a diferença não se vê; perto do rio, todo quadro
  { const w = world.water, rb = w.onBeforeRender; w.onBeforeRender = function (...a) { const ev = PROFILE[quality].reflEvery; if (FRAME.n % (FRAME.far ? ev + 1 : ev)) return; rb.apply(this, a); }; } // reflexo a cada 2 quadros (3 longe da água; mais espaçado nos gráficos leves): com a ondulação, não se nota
  const horizon = buildHorizon(scene, tex);
  await step(0.35, 'Erguendo o templo de Ptah e as pirâmides de Gizé...');
  if (fineCity) try { const [av, hs, pl, ci] = await fineCity; tex.avenue = av; av.city = ci; dressGround(world.terrain.material, av); av.houses = hs; av.plants = { ...pl, stone: av.stone, earth: av.earth }; } catch (e) { console.warn('Sem o chão detalhado da avenida; segue o comum', e); }
  const city = buildCity(scene, tex);
  const avenueY = tex.avenue ? avenueHeight(tex.avenue, groundHeight) : null;
  if (avenueY) { buildAvenue(scene, tex.avenue, groundHeight); setTerrain(avenueY); buildHouses(scene, tex.avenue.houses, { planks: pbr.weathered_planks, ground: avenueY, addBox }); }
  { const n = pressTerrain(world.terrain, city.floors); console.info('lajes de piso:', city.floors.length, '· vértices do chão rebaixados:', n); }
  const ruins = buildNileRuins(scene, city);
  if (city.pool) { const pw = world.calmWater.clone(); pw.transparent = true; pw.opacity = 0.72; pw.color.set(0x2a8a96); pw.depthWrite = false; stillWater(pw, { scale: 0.5, strength: 0.35 }); city.pool.children.forEach((m) => (m.material = pw)); scene.add(city.pool); setPoolWater(city.poolRects); } // (água de verdade: vê-se o fundo de azulejos)
  await step(0.55, 'Plantando palmeiras, papiros e campos de cevada...');
  const veg = buildVegetation(scene, tex, city.exclusions, city.plants);
  if (tex.avenue) buildPlants(scene, tex.avenue.plants, tex.avenue.houses, { ...veg.avenue, pedestals: city.pedestals || [], ground: avenueY });
  await placeSculptures(scene, city.sculptures);
  for (const st of city.statues) { const o = makeStatue({ h: st.h, painted: st.painted }); o.position.set(st.x, st.y, st.z); o.rotation.y = st.ry; scene.add(o); }
  const flags = makeFlags(scene, city.flags);
  const boats = makeBoats(scene, city);
  // montaria (H): jumento — o animal de montaria e de carga do Egito do Novo Império (o camelo só se espalha no Egito séculos depois)
  const mount = new Mount(scene, 'jumento', { toast: (m) => ui.toast(m) });
  const health = new Health({ onDeath: () => onDeath(), onHurt: () => player.hurt() });
  // sem a khopesh: correr (Shift) é a saída; quem já ganhou a roupa de soldado é lembrado de vesti-la (V)
  const semArma = (m) => { let has = false; try { has = JSON.parse(localStorage.getItem('cidades-historicas:roupas') || '[]').includes('egito'); } catch (e) { /* */ } return `${m} ${has ? 'Para lutar, vista a roupa de soldado (V): com a khopesh dá para enfrentar e vencer o bicho. Agora, corra (Shift)!' : 'Sem arma, o jeito é correr (Shift) para longe da água.'}`; };
  const nile = await buildNile(scene, city, {
    onWarn: () => ui.toast('Um crocodilo! Saia da água — e fique longe da margem.', 'quest', 5000),
    // vestido de soldado (khopesh e escudo), a mordida pode ser aparada no escudo ou esquivada (Espaço); senão, dói inteira
    // sem a roupa de soldado não há arma: o jeito é fugir (correndo, Shift); com ela, dá para lutar e matar o bicho
    onBite: (k) => { const r = melee.active ? melee.receive(20, k.pos, { heavy: true, knock: 1.6 }) : (health.damage(20), 'hit'); audio.splash(); if (r === 'hit') ui.toast(melee.active ? 'O crocodilo mordeu! Golpeie (F), erga o escudo (Q) ou esquive (Espaço).' : semArma('O crocodilo mordeu!')); },
    onHippoWarn: () => ui.toast('Um hipopótamo! Ele defende o seu pedaço do rio — saia de perto.', 'quest', 5000),
    onHippo: (k) => { const r = melee.active ? melee.receive(22, k.pos, { heavy: true, knock: 2.4 }) : (health.damage(22), 'hit'); audio.splash(); if (r === 'hit') ui.toast(melee.active ? 'O hipopótamo mordeu! Saia de lado (Espaço) e golpeie (F).' : semArma('O hipopótamo mordeu!')); },
    sons: new SonsFeras(audio, () => ({ pos: player.pos, yaw: player.camYawW })),
  });

  await step(0.68, 'Chamando o povo de Mênfis...');
  if (finePeople) try { await finePeople; } catch (e) { console.warn('Sem as pessoas detalhadas; seguem as comuns', e); } // (piloto: avenida das esfinges)
  const actors = new Actors(scene, city);
  actors.camera = camera;
  actors.spawnKeyNPCs();
  actors.spawnAmbient();
  actors.spawnAnimals();
  const items = new Items(scene, tex.glow); items.goods = city.goods;
  spawnItems(items, city);

  await step(0.8, 'Preparando o explorador...');
  const player = new Player(scene, camera);
  // a luta do soldado egípcio (a roupa conquistada em Mênfis): khopesh na mão e escudo de couro, contra os crocodilos e os
  // hipopótamos do Nilo (o mesmo sistema de Roma: F golpeia, Q ergue o escudo, Espaço esquiva, G arremessa, P pega de volta)
  const melee = new Melee(scene, player, { health, audio, toast: (m, k, ms) => ui.toast(m, k, ms) });
  melee.targets = () => [...nile.crocs.list, ...nile.hippos.list].filter((k) => k.hit && k.alive);
  player.events.swoosh = () => audio?.swoosh?.(); // (o golpe de katana)
  player.bounds = [-WORLD, WORLD, -WORLD, WORLD];
  player.makeTorch(tex.glow);
  player.place(84, 0, -Math.PI / 2);
  const fx = makeWaterFX(scene);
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

  await step(0.88, 'Acendendo as tochas e afinando as harpas...');
  const sky = new TimeOfDay({ scene, renderer, sunLight: sun, hemi, water: world.water, materials: city.M, torches: city.torches, glowTex: tex.glow, lightsDef: city.lights });
  sky.horizon = horizon; upgradeSky(sky, { cover: 0.22, glow: 0.7, haze: [20, 200, 0.8], leve: quality !== 'alto' }); sky.apply(sky.state); // céu, nuvens e ar novos (comum/ceu.js)
  setupAmbiente(sky, PRESETS, { fill: { manha: 2.6 }, env: { manha: 4.6 }, tint: { manha: [0.54, 1.05, 1.45], tarde: [0.86, 0.99, 1.12] } }); // ambiente por horário, contraluz e preenchimento (comum/ambiente.js)
  const quests = new Quests(scene, city, city.M.gold, tex.glow, ui, audio);
  const amp = setupAmpulheta({ cidade: 'egito', quests, player, final: 'farao' }); // (a ampulheta do viajante: os grãos, os pensamentos dele, o partir)
  setupWardrobe({ player, city: 'egito', quests, objectives: OBJECTIVES, toast: (m, k, ms) => ui.toast(m, k, ms) }); // roupas do explorador (V)
  if (quests.pharaohUnlocked()) actors.openGate(true);
  quests.listeners.push(() => { if (quests.pharaohUnlocked() && !actors.gateOpen) actors.openGate(true); });
  const artifacts = new Artifacts(scene, city, ui, audio, () => quests.complete('artefatos'));
  // os dias de Mênfis: a procissão da barca de Ptah, o touro Ápis (muda a cada manhã nova)
  const festas = new Festivals(scene, city, { renderer, toast: (m, k, ms) => ui.toast(m, k, ms), info: (c) => artifacts.showInfo(c), quality });
  festas.lastPhase = sky.current;
  quests.artifactCount = artifacts.count;
  // placas sobre as portas das casas visitáveis
  const seenHouses = new Set();
  for (const h of city.visitHouses) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(h.name, 'Pode entrar'), transparent: true, depthWrite: false }));
    sp.scale.set(3.2, 0.8, 1); sp.position.copy(h.door).add(new THREE.Vector3(0, 3.9, 0)); sp.layers.set(1); scene.add(sp); h.sign = sp;
  }

  await step(0.95, 'Desenhando o mapa da cidade...');
  const mapJob = ui.buildMapBackground();
  ui.renderObjectives(quests);
  // as três estações do Nilo: a cheia, a germinação e a colheita (o trigo brota, cresce, amarela e é ceifado)
  const seasons = new Seasons(scene, { wheat: veg.wheat, water: world.water, toast: (m, k, ms) => ui.toast(m, k, ms), info: (c) => artifacts.showInfo(c) });
  let timeLabel = 'Tarde', seasonShown = '';
  const showTime = () => { seasonShown = seasons.label(); ui.setTime(`${timeLabel} · ${seasonShown}`); };
  showTime();
  const post = await createPost(renderer, scene, camera);
  // mergulho no Nilo: água barrenta, enxerga-se pouco
  const underwater = makeUnderwater(scene, world.water, { color: 0x3f6e4c, near: 1.5, far: 24 }); // turvo, mas dá para ver as ruínas e o barco afundado
  post.grade.uniforms.uUnderCol.value.setRGB(0.26, 0.42, 0.26);
  // camada 3: aparece na tela e projeta sombra, mas fica fora do reflexo do Nilo e da oclusão (desempenho)
  camera.layers.enable(3); sun.shadow.camera.layers.enable(3);
  applyQuality(quality, { renderer, sun, post, actors });
  scene.traverse((o) => { if ((o.isInstancedMesh && (o.material.alphaTest > 0 || o.material.flatShading || o.count > 300) && o.count !== undefined) || o === sky.clouds) o.layers.set(3); });
  // objetos "flutuantes" fora da oclusão de ambiente; reflexo do céu mais suave nos materiais foscos
  scene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial && o.material.metalness < 0.5 && !o.material.userData.keepEnv) o.material.envMapIntensity = 0.55;
    if ((o.isSprite && o !== sky.moon && o !== sky.moonGlow) || (o.isMesh && o.material && o.material.transparent && !o.isSkinnedMesh && o.material.depthWrite === false)) o.layers.set(1);
  });
  // viagem rápida: pontos azuis no mapa (M); clicou, o explorador vai até lá numa coluna de luz (antes do aquecimento: a luz já compilada)
  const travel = makeTravel({ scene, player, toast: (m) => ui.toast(m), points: [
    { name: 'Templo de Ptah', sub: 'o portão do grande templo do deus de Mênfis', x: 15, z: city.spots.santuario.z, lx: city.spots.santuario.x, lz: city.spots.santuario.z },
    { name: 'Mercado', sub: 'as bancas da beira do rio', x: city.spots.merit.x - 4, z: city.spots.merit.z - 6, lx: city.spots.merit.x, lz: city.spots.merit.z },
    { name: 'Cais do Nilo', sub: 'os barcos e o rio', x: city.spots.quay.x - 3, z: city.spots.quay.z + 3, lx: city.spots.quay.x + 30, lz: city.spots.quay.z },
    { name: 'Palácio Real', sub: 'a porta do palácio de Ramsés II', x: city.spots.gate.x + 8, z: city.spots.gate.z, lx: city.spots.gate.x, lz: city.spots.gate.z },
    { name: 'Esfinge', sub: 'a Grande Esfinge e a Estela do Sonho', x: city.spots.sphinx.x + 14, z: city.spots.sphinx.z, lx: city.spots.sphinx.x - 30, lz: city.spots.sphinx.z },
    { name: 'Pirâmides de Gizé', sub: 'a Grande Pirâmide e as pirâmides das rainhas', x: -180, z: -112, lx: city.pyramids.khufu.x, lz: city.pyramids.khufu.z },
    { name: 'Sacara', sub: 'a pirâmide de degraus e o túmulo de Tia', x: city.spots.tia.x + 3, z: city.spots.tia.z, lx: city.spots.tiaTomb.x, lz: city.spots.tiaTomb.z },
    { name: 'Campos de Tiy', sub: 'a lavoura de cevada e linho', x: city.spots.farm.x, z: city.spots.farm.z, lx: city.spots.farm.x + 30, lz: city.spots.farm.z },
    { name: 'Bairro Norte', sub: 'as casas do povo de Mênfis', x: city.spots.nofret.x, z: city.spots.nofret.z - 5, lx: city.spots.nofret.x, lz: city.spots.nofret.z + 30 },
  ],
    close: () => { mapOpen = ui.toggleBigMap(player, hints(), city.pyramids); }, before: (p) => { if (mount.state === 'riding') mount.dismount(player); return true; } });
  ui.onMapDrawn = (ctx, toPx) => travel.draw(ctx, toPx);
  ui.progress(1, 'Recebendo os últimos modelos...');
  await modelsSettled(); // barcos, peixes, golfinhos... todos em cena antes de compilar (senão travava na beira do mar)
  const wind = setupWind(scene); // folhas, capim e palmeiras ao vento (comum/vento.js)
  setupGround([-WORLD, WORLD, -WORLD, WORLD], [0.74, 0.64, 0.52, 0.7]); // sujeira no pé das paredes (comum/superficie.js)
  const extras = setupExtras({ city: 'egito', scene, camera, player, ui, quests, audio, health, post, renderer, sky, objectives: OBJECTIVES, finalId: 'farao', fight: () => melee.right, artifacts, M: city.M, glowMap: tex.glow, actorsOf: () => actors.key, side }); // opções, controle, 1ª pessoa, bússola e marcador do objetivo (comum/extras.js)
  await warmUp(renderer, scene, camera, () => post.render(0.016, 0, 0), (f, t) => ui.progressEnd(f, t)); await mapJob; // compila e sobe tudo agora (inclusive o que só aparece à noite): nada trava depois
  const cull = distanceCull(scene, camera, renderer, player.rig.root); cull.set(PROFILE[quality].px, PROFILE[quality].maxD);
  ui.progressEnd(1, 'Pronto!'); await nextFrame();
  ui.doneLoading();

  // ---------------- estado de jogo ----------------
  let started = false, paused = false, mapOpen = false, ended = quests.isDone('farao');
  const seenItems = new Set();

  ui.showIntro(() => {
    started = true; health.show(true); health.render();
    if (Q.software) ui.toast('Seu navegador está sem aceleração de vídeo, por isso o jogo fica pesado. No Chrome: Configurações › Sistema › ligue "Usar aceleração de gráficos" e reinicie o navegador.', 'quest', 14000);
    const TOQUE = { menu: [['KeyJ', 'Diário de viagem'], ['KeyM', 'Mapa'], ['KeyK', 'Artefatos'], ['KeyC', 'Mudar a hora'], ['KeyR', 'Usar o que segura'], ['KeyP', 'Largar o que segura'], ['KeyH', 'Chamar o jumento'], ['KeyV', 'Trocar de roupa'], ['Escape', 'Pausa e opções']] }; // (o ☰ no celular)
    if (isTouch) { setupTouch(player, TOQUE); ui.toggleJournal(); }
    else if (canTouch) addEventListener('touchstart', () => setupTouch(player, TOQUE), { once: true, passive: true });
    audio.start();
    if (quests.done.size === 0) ui.toast('Fale com Nebamun, o escriba, logo à frente na avenida.', 'quest', 6000);
  });

  // ---------------- conversas ----------------
  const conversation = (k) => {
    const def = k.def;
    k.talking = true; player.locked = true;
    k.read = k.read || new Set();
    ui.openDialog(def);
    audio.talk();
    const close = () => {
      ui.closeDialog(); k.talking = false; player.locked = false;
      if (def.id === 'ramses' && k.read.size > 0) {
        quests.complete('farao');
        if (!ended) { ended = true; setTimeout(showEnding, 900); }
      }
    };
    const bye = () => ui.say(def.bye, [{ label: '(Despedir-se)', cb: close }]);
    const topic = (i, page) => {
      const tp = def.topics[i];
      k.read.add(i);
      if (def.objective && def.objective !== 'farao') quests.complete(def.objective);
      const last = page >= tp.a.length - 1;
      ui.say(tp.a[page], [{ label: last ? 'Voltar às perguntas' : 'Continuar...', cb: () => (last ? menu(false) : topic(i, page + 1)) }]);
    };
    const menu = (first) => {
      const opts = def.topics.map((tp, i) => ({ label: tp.q, read: k.read.has(i), cb: () => topic(i, 0) }));
      if (def.id === 'hori' && player.holding?.type === 'cerveja' && !quests.isDone('cerveja')) {
        opts.unshift({
          label: 'Entregar o jarro de cerveja de Merit', special: true, cb: () => {
            items.remove(player.holding); player.holding = null; ui.setHand(null);
            quests.complete('cerveja');
            ui.say('Cerveja da Merit?! Que os deuses o abençoem, viajante! Ei, turma, pausa para a cerveja! ...Sabia que é assim que pagamos os trabalhadores? Pão, cerveja e cebola. Esta você ganhou por conta própria.', [{ label: 'Voltar às perguntas', cb: () => menu(false) }]);
          },
        });
      }
      opts.unshift(...extras.missions.options(def, () => menu(false))); // (missões secundárias, comum/missoes.js)
      opts.push({ label: 'Até logo.', cb: bye });
      let text = first ? extras.missions.greet(def, def.greet) : pick(['O que mais você quer saber?', 'Pergunte, viajante.', 'Mais alguma curiosidade?']);
      if (first && def.id === 'ramses' && player.holding?.type === 'khopesh') text = 'Um estrangeiro armado diante do rei?! ...Bem, ao menos é uma bela khopesh. ' + text;
      if (first && def.id === 'merit' && player.holding?.food) text = 'Já está comendo, é? Então prove também o meu pão! ' + text;
      ui.say(text, opts);
    };
    menu(true);
  };

  const quickLine = (o, name, title, text) => {
    o.talking = true; player.locked = true;
    ui.openDialog({ name, title });
    audio.talk();
    ui.say(text, [{ label: '(Seguir caminho)', cb: () => { ui.closeDialog(); o.talking = false; player.locked = false; } }]);
  };
  const NAMES = { villager: ['Morador de Mênfis', 'Moradora de Mênfis'], soldier: ['Soldado'], worker: ['Operário'], farmer: ['Lavrador'], child: ['Criança'] };
  const talkTo = (target) => {
    const o = target.o;
    if (target.type === 'npc') return conversation(o);
    if (target.type === 'guard') {
      const open = quests.pharaohUnlocked();
      if (open && !actors.gateOpen) actors.openGate(true);
      return quickLine(o, 'Guarda do palácio', 'Sherden da guarda real', open ? GUARD_LINES.open : `${GUARD_LINES.locked} (${quests.count()}/8 objetivos)`);
    }
    const title = NAMES[target.type] ? NAMES[target.type][o.rig && target.type === 'villager' ? (rand() < 0.5 ? 0 : 1) : 0] : 'Morador';
    quickLine(o, title, '', pick(o.lines || ['...']));
  };

  // ---------------- itens ----------------
  const pickOrDrop = () => {
    const near = items.nearest(player.pos);
    if (player.holding && !near) {
      const it = player.holding; const f = player.frontPoint(0.8);
      const wl = waterAt(f.x, f.z), g = groundAt(f.x, f.z, player.pos.y + 0.3);
      if (wl > g) { ui.toast('Melhor não deixar isso cair no rio!'); return; }
      items.drop(it, f.x, g, f.z, player.facing);
      player.holding = null; ui.setHand(null); audio.drop();
      return;
    }
    if (!near) return;
    if (player.swimming) { ui.toast('Saia da água para pegar objetos.'); return; }
    if (player.holding) { const it = player.holding; items.drop(it, player.pos.x, player.pos.y, player.pos.z, player.facing); }
    items.attach(near, player.rig.armR.hand);
    player.holding = near; ui.setHand(near); audio.pickup(); player.pickT = 1;
    if (!seenItems.has(near.type)) { seenItems.add(near.type); ui.itemCard(near); }
  };
  const useItem = () => {
    const it = player.holding; if (!it) return;
    if (it.food) {
      items.remove(it); player.holding = null; ui.setHand(null); audio.pickup();
      const healed = health.eat(it.type); player.drink();
      ui.toast(it.eat + (healed ? ` (+${healed} de vida)` : ''));
      // a comida volta à banca depois de um tempo
      const h = it.home; if (h) setTimeout(() => items.spawn(it.type, h.x, h.y, h.z, rand() * 6), 90000);
      return;
    }
    switch (it.type) {
      case 'khopesh': case 'lanca': player.swingT = 0.45; audio.swoosh(); break;
      case 'sistro': audio.sistrum(); ui.toast('Tchk-tchk-tchk! O som sagrado do sistro ecoa.'); break;
      case 'lotus': ui.toast('Você sente o perfume doce do lótus azul.'); break;
      default: ui.itemCard(it);
    }
  };

  // ---------------- teclado ----------------
  addEventListener('keydown', (e) => {
    if (!started || e.repeat) return;
    if (!ui.dialogOpen && !paused && artifacts.key(e)) return;
    if (e.code === 'Escape') { if (mapOpen) { mapOpen = ui.toggleBigMap(player, hints(), city.pyramids); return; } togglePause(); return; }
    if (paused || ui.dialogOpen) return;
    switch (e.code) {
      case 'KeyE': { const t = actors.nearestInteractable(player.pos); if (t) talkTo(t); break; }
      case 'KeyP': pickOrDrop(); break;
      case 'KeyR': useItem(); break;
      case 'KeyC': { const p = sky.next(); if (sky.current === 'manha') seasons.newDay(); timeLabel = p.label; showTime(); ui.toast(p.msg); festas.onTime(sky.current); break; }
      case 'KeyJ': ui.toggleJournal(); break;
      case 'KeyH': mount.key(player); break;
      case 'KeyM': mapOpen = ui.toggleBigMap(player, hints(), city.pyramids); break;
    }
  });
  const pauseEl = document.getElementById('pause');
  document.getElementById('btn-quiz-end')?.addEventListener('click', () => { const en = document.getElementById('ending'); if (en) en.hidden = true; openQuiz('egito', () => { if (en) en.hidden = false; }); });
  const togglePause = () => { paused = !paused; pauseEl.hidden = !paused; player.keys.clear(); };
  pauseEl.addEventListener('click', (e) => {
    const act = e.target.dataset?.act; if (!act) return;
    if (act === 'resume') togglePause();
    if (act === 'quiz') { pauseEl.hidden = true; openQuiz('egito', () => { pauseEl.hidden = !paused; }); } // (perguntas sobre a cidade, com o jogo parado)
    if (act === 'sound') { audio.setEnabled(!audio.enabled); e.target.textContent = `Som: ${audio.enabled ? 'ligado' : 'desligado'}`; }
    if (act === 'music') { audio.setMusic(!audio.musicOn); e.target.textContent = `Música: ${audio.musicOn ? 'ligada' : 'desligada'}`; }
    if (act === 'quality') {
      quality = LEVELS[(LEVELS.indexOf(quality) + 1) % LEVELS.length]; saveQuality(quality, true);
      applyQuality(quality, { renderer, sun, post, actors, cull });
      prMax = renderer.getPixelRatio(); prMin = prFloor(prMax); // a resolução adaptativa passa a valer para o novo nível
      e.target.textContent = `Gráficos: ${qualityLabel(quality)}`;
    }
    if (act === 'reset') { if (confirm('Apagar o progresso e recomeçar a jornada?')) { quests.reset(); travel.reset(); location.reload(); } }
  });

  function showEnding() {
    const n = quests.done.size;
    amp.fim(`Nesta viagem: ${n} de ${OBJECTIVES.length} objetivos e ${quests.scarabsFound.size} de 5 escaravelhos dourados.`);
    document.getElementById('ending').hidden = false;
    audio.chime();
  }
  document.getElementById('btn-continue').onclick = () => (document.getElementById('ending').hidden = true);

  const hints = () => {
    const h = [];
    // reta final dos artefatos: os que faltam (até 5) aparecem no mapa e no minimapa, os mais perto primeiro
    if (!quests.isDone('artefatos')) {
      const left = artifacts.items.filter((a) => a.g.visible);
      if (left.length <= 5) {
        const p = player.pos, d = (a) => (a.g.position.x - p.x) ** 2 + (a.g.position.z - p.z) ** 2;
        for (const a of left.sort((u, v) => d(u) - d(v)).slice(0, 2)) h.push([a.g.position.x, a.g.position.z]);
      }
    }
    for (const o of OBJECTIVES) {
      if (quests.isDone(o.id)) continue;
      if ((o.id === 'farao' || o.id === 'isetnofret') && !quests.pharaohUnlocked()) continue;
      const hh = quests.hintFor(o); if (hh) h.push(hh);
      if (h.length >= 3) break;
    }
    return h;
  };

  // ---------------- nome do lugar ----------------
  const placeName = () => {
    const p = player.pos, x = p.x, z = p.z;
    const inR = (a) => x > a[0] && x < a[1] && z > a[2] && z < a[3];
    const dR = x - riverX(z);
    if (player.swimming && Math.abs(dR) < 46) return 'Rio Nilo';
    for (const h of city.visitHouses) if (inR(h.rect)) return h.name;
    if (inR([-84, -66, -9, 9])) return 'Santuário de Ptah';
    if (inR([-67, -41, -21, 21])) return 'Sala Hipostila';
    if (inR([-41, -3, -21, 21])) return 'Pátio do Templo de Ptah';
    if (inR([LAKE.x0 - 2, LAKE.x1 + 2, LAKE.z0 - 2, LAKE.z1 + 2])) return 'Lago Sagrado';
    if (inR([-3, 118, -9, 9])) return 'Avenida das Esfinges';
    if (inR(city.zones.trono)) return 'Sala do Trono';
    if (inR(city.zones.palacio)) return 'Palácio Real';
    if (inR(city.zones.quartel)) return 'Quartel da Divisão de Ptah';
    if (inR(city.zones.mercado)) return 'Mercado';
    if (inR(city.zones.ilha)) return player.swimming ? 'Rio Nilo — junto à ilha de Hapi' : 'Ruínas do santuário de Hapi';
    if (inR(city.zones.cais)) return 'Cais do Nilo';
    if (dR > 40) return 'Margem Leste — Campos de Tiy';
    if (Math.abs(dR) < 46) return 'Margem do Nilo';
    for (const l of city.landmarks || []) if (inR(l.rect)) return l.name;
    if (Math.hypot(x + 155, z - 22) < 30) return 'A Grande Esfinge';
    if (x < -175 && z < -150) return 'Sacara';
    if (x < -175) return 'Planalto de Gizé';
    if (Math.hypot(x - city.spots.nofret.x, z - city.spots.nofret.z) < 14) return 'Praça de Nofret';
    if (z > 25) return 'Bairro Norte';
    if (z < -30) return 'Bairro Sul';
    return 'Mênfis';
  };

  // atalho de depuração (console): __game.tp(x, z)
  const onDeath = () => {
    player.locked = true; player.collapse();
    faint('Você desmaiou... e acordou de volta diante do templo de Ptah.', () => {
      player.diving = false; player.swimming = false; player.breath = 60;
      player.place(84, 0, -Math.PI / 2); health.revive(70); player.rig.once = null; nile.crocs.reset(); player.locked = false;
    });
  };

  window.__game = { cull, extras, amp, seasons, melee, festas, mount, player, quests, sky, actors, items, post, renderer, scene, camera, artifacts, health, nile, city, tp: (x, z, f) => player.place(x, z, f) };

  // ---------------- laço ----------------
  const clock = new THREE.Clock();
  let t = 0, miniT = 0;
  const keyNpcDots = () => actors.key.map((k) => ({ x: k.pos.x, z: k.pos.z, done: quests.isDone(k.def.objective) }));
  // resolução adaptativa: só baixa a resolução interna se o quadro passar de ~24 ms por um tempo (e volta quando sobra
  // folga). Em máquina que aguenta, fica sempre na resolução máxima.
  let prMax = renderer.getPixelRatio(), prMin = prFloor(prMax);
  let frameAvg = 16, adaptT = 0;
  const adaptRes = (raw) => {
    if (document.hidden || raw > 0.25) return; // aba em segundo plano ou travada por outro motivo
    frameAvg += (raw * 1000 - frameAvg) * 0.05;
    adaptT += raw;
    if (adaptT < 2) return;
    adaptT = 0;
    const pr = renderer.getPixelRatio();
    let next = pr;
    if (frameAvg > 24 && pr > prMin) next = Math.max(prMin, pr - 0.1);
    else if (frameAvg < 15 && pr < prMax) next = Math.min(prMax, pr + 0.1);
    if (next !== pr) { renderer.setPixelRatio(next); post.resize(); }
  };
  // ficou pesado neste computador: desce um nível de gráfico e avisa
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
    FRAME.far = Math.abs(player.pos.x - riverX(player.pos.z)) > 90 + 46;
    if (!idle) { adaptRes(raw); if (started && !ui.dialogOpen) slow(raw); } // parado a 30 fps não é lentidão
    if (paused) { scene.updateMatrixWorld(); post.render(dt, sky.state.night); return; }
    t += dt;
    player.night = sky.state.night;
    travel.update(dt, started && !paused); // (a viagem, e os lugares que se liberam ao chegar)
    if (mount.state === 'riding') mount.update(dt, t, player);
    else { if (started) melee.tick(); /* (liga a luta antes do explorador se mexer) */ if (started && !mapOpen && !artifacts.open) player.update(dt, t); else player.updateCamera(dt); mount.update(dt, t, player); }
    if (started) {
      for (const h of city.visitHouses) {
        const r = h.rect, pp = player.pos;
        h.sign.visible = (pp.x - h.door.x) ** 2 + (pp.z - h.door.z) ** 2 < 40 * 40;
        if (!seenHouses.has(h.name) && pp.x > r[0] + 0.6 && pp.x < r[1] - 0.6 && pp.z > r[2] + 0.6 && pp.z < r[3] - 0.6 && pp.y < h.door.y + 2) {
          seenHouses.add(h.name);
          artifacts.showInfo({ tag: h.tag, name: h.name, era: 'Mênfis, Novo Império', story: h.text, foot: 'Explore os cômodos: entrada, sala principal, quarto e cozinha. A escada leva ao terraço.' });
        }
      }
    }
    if (started) for (const l of city.landmarks || []) { const r = l.rect, pp = player.pos; if (!seenHouses.has(l.name) && pp.x > r[0] && pp.x < r[1] && pp.z > r[2] && pp.z < r[3]) { seenHouses.add(l.name); artifacts.showInfo({ tag: l.tag, name: l.name, era: 'Gizé — visto em c. 1250 a.C.', story: l.text, foot: l.foot }); } } // (os lugares de Gizé: nome e história ao entrar)
    if (started) { ruins.update(player, (c) => artifacts.showInfo(c)); artifacts.update(dt, t, player); if (quests.artifactCount !== artifacts.count) { quests.artifactCount = artifacts.count; ui.renderObjectives(quests); } }
    actors.update(dt, t, player, quests, sky.state.night);
    festas.update(dt, t, player, sky.state.night);
    if (festas.seen.size >= 2) quests.complete('festas');
    nile.update(dt, t, player);
    seasons.update(dt); if (seasons.label() !== seasonShown) showTime();
    if (started) health.update(dt, player);
    items.update(t, player.pos);
    quests.update(dt, t, player);
    sky.update(dt, t, player.pos); wind.update(t);
    world.water.material.uniforms.time.value += dt * 0.6;
    { const u = world.water.material.uniforms.uSwim.value; u.set(player.pos.x, 0, player.pos.z, player.swimming ? Math.min(1, u.w + dt * 2) : Math.max(0, u.w - dt * 2)); }
    fx.update(dt);
    flags.update(t);
    boats.update(dt, t);
    for (const a of city.animated) a.update(t);

    if (started) {
      // dicas de interação
      const tgt = !ui.dialogOpen && actors.nearestInteractable(player.pos);
      const it = !ui.dialogOpen && !player.swimming && items.nearest(player.pos);
      const parts = [];
      if (tgt) {
        const nm = tgt.type === 'npc' ? tgt.o.def.name : tgt.type === 'guard' ? 'o guarda' : tgt.type === 'soldier' ? 'o soldado' : tgt.type === 'child' ? 'a criança' : 'o morador';
        parts.push(`<kbd>E</kbd> Falar com ${nm}`);
      }
      if (it) parts.push(`<kbd>P</kbd> Pegar ${it.name}`);
      { const mh = mount.state !== 'riding' && melee.hint(); if (mh) parts.push(mh); }
      if (mount.state === 'riding') parts.push('<kbd>Shift</kbd> Galopar · <kbd>H</kbd> Desmontar');
      else if (mount.state !== 'none' && mount.pos.distanceTo(player.pos) < 3.2) parts.push('<kbd>H</kbd> Montar no jumento');
      ui.prompt(parts.join(' &nbsp;·&nbsp; '));
      ui.setPlace(placeName());
      miniT -= dt;
      if (miniT <= 0) { ui.drawMinimap(player, keyNpcDots(), hints(), city.pyramids); miniT = 0.1; }
      const dR = Math.abs(player.pos.x - riverX(player.pos.z));
      const m = city.zones.mercado;
      const dm = Math.max(0, Math.max(m[0] - player.pos.x, player.pos.x - m[1], m[2] - player.pos.z, player.pos.z - m[3]));
      audio.update(dt, { nearWater: Math.max(0, Math.min(1, 1 - (dR - 36) / 40)), night: sky.state.night > 0.5, market: Math.max(0, 1 - dm / 30) });
    }
    post.setFocus(ui.dialogOpen ? camera.position.distanceTo(player.pos) + 1 : 0); // (nas conversas, o fundo desfoca)
    const under = underwater.update(dt, camera, player);
    scene.updateMatrixWorld(); // uma vez por quadro (a cena não se atualiza sozinha a cada render; ver acima)
    cull.update();
    post.render(dt, sky.state.night, under);
  }
  loop();
}

// ---------------------------------------------------------------------------
function spawnItems(items, city) {
  const map = { bread: 'pao', fruit: ['figo', 'roma', 'tamaras'], fish: 'peixe', onion: 'cebola', pottery: 'agua', beer: 'cerveja' };
  for (const s of city.stalls) {
    let tp = map[s.type];
    if (!tp) continue;
    const list = Array.isArray(tp) ? tp : [tp];
    list.forEach((type, i) => items.spawn(type, s.x - 0.9 + i * 0.9 + rr(-0.1, 0.1), s.y + 0.9, s.z - 0.15, rand() * 6));
  }
  // banca de Merit: cerveja garantida
  items.spawn('cerveja', 59.0, terrainHeight(59, 50) + 0.9, 49.85);
  items.spawn('cerveja', 61.0, terrainHeight(61, 50) + 0.9, 49.85);
  const Q = city.spots.quartel;
  items.spawn('khopesh', Q.x + 1.2, 1.95, Q.z - 8.5, 0);
  items.spawn('khopesh', Q.x + 2.8, 1.95, Q.z - 8.5, 0);
  items.spawn('lanca', Q.x + 5.2, groundAt(Q.x + 5.2, Q.z - 7.6, 2.5), Q.z - 7.6, Math.PI / 2);
  items.spawn('lotus', -22.7, 1.2 + 1.1, -0.45, 0);
  items.spawn('sistro', -21.4, 1.2 + 1.1, 0.5, 0);
  items.spawn('papiro', 66.2, 1.15, 5.4, 0.3);
  const N = city.spots.nofret;
  items.spawn('ankh', N.x + 2.5, groundAt(N.x + 2.5, N.z - 1.5, 2.5), N.z - 1.5, 0);
  const F = city.spots.farm;
  items.spawn('tamaras', F.x + 3.5, groundAt(F.x + 3.5, F.z, 2.5) + 0.05, F.z, 0);
  items.spawn('agua', city.spots.tiy.x + 3, groundAt(city.spots.tiy.x + 3, city.spots.tiy.z - 3, 2.5), city.spots.tiy.z - 3, 0);
  items.spawn('peixe', city.spots.pier.x - 6, 1.25, city.spots.pier.z + 1.6, 1);
}

function makeFlags(scene, defs) {
  const list = defs.map((d) => {
    const g = new THREE.PlaneGeometry(3.4, 0.9, 14, 1);
    g.translate(1.7, 0, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: d.color, side: THREE.DoubleSide, roughness: 0.9 }));
    m.position.set(d.x, d.y, d.z);
    m.castShadow = true;
    scene.add(m);
    return { m, base: g.attributes.position.array.slice(), seed: d.z };
  });
  return {
    update(t) {
      for (const f of list) {
        const p = f.m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = f.base[i * 3];
          p.setZ(i, Math.sin(x * 1.8 - t * 5 + f.seed) * 0.12 * x);
          p.setY(i, f.base[i * 3 + 1] - x * 0.06);
        }
        p.needsUpdate = true;
      }
    },
  };
}

function makeBoats(scene, city) {
  const boats = [];
  const skiff = (x, z, ry) => {
    const g = new THREE.Group();
    // barquinho de papiro modelado (sculptures.js); chega assim que o modelo carregar
    sculptureInstance('barco', 5).then((o) => { o.position.y = -0.18; g.add(o); });
    g.position.set(x, 0.05, z); g.rotation.y = ry; scene.add(g);
    boats.push({ g, bob: rand() * 6, y: 0.05 });
    return g;
  };
  const ship = (x, z, ry, sailUp, crew) => {
    const g = new THREE.Group();
    // calado: o casco do navio a remo é alto, então afunda ~1 m (carregado); DECK = convés de cada modelo
    const SINK = sailUp ? -0.55 : -1.05, DECK = sailUp ? 0.43 : 2.78 + SINK + 0.35;
    // navio modelado (sculptures.js): à vela, o de casco de madeira e vela de linho; a remo, o de vela listrada e remos
    const oars = [];
    const people = [];
    sculptureInstance(sailUp ? 'navio' : 'navio2', 15).then((o) => {
      o.position.y = SINK; g.add(o);
      // cada tripulante no piso de verdade embaixo dele (um raio de cima para baixo): o convés fixo deixava a gente
      // do navio a remo flutuando acima do casco
      g.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), inv = g.matrixWorld.clone().invert();
      for (const r of people) {
        const p = r.root.position.clone();
        ray.set(new THREE.Vector3(p.x, DECK + 1.2, p.z).applyMatrix4(g.matrixWorld), new THREE.Vector3(0, -1, 0)); ray.far = 6;
        const h = ray.intersectObject(o, true).find((h) => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.5);
        if (h) r.root.position.y = h.point.clone().applyMatrix4(inv).y;
      }
    });
    for (let i = 0; i < crew; i++) {
      const r = makeHumanoid(cast({ outfit: 'worker', hair: pick(['short', 'khat', 'bald']), collar: null }));
      r.root.position.set(-1 + i * 1.6, DECK, (i % 2 ? -0.6 : 0.6)); r.root.rotation.y = Math.PI / 2 * (i % 2 ? 1 : -1);
      g.add(r.root); people.push(r);
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.position.set(x, 0.1, z); g.rotation.y = ry; scene.add(g);
    return { g, oars, people, bob: rand() * 6, y: 0.1 };
  };
  // atracados
  const pz = city.pierZ, p2 = city.pier2Z;
  skiff(riverX(pz) - 28, pz - 4.2, 0.05);
  skiff(riverX(pz) - 33, pz + 4.2, -0.1);
  const cargo = ship(riverX(p2) - 30, p2 + 6, 0, false, 2); boats.push(cargo);
  // amarra do navio de carga ao cais
  {
    const a = new THREE.Vector3(riverX(p2) - 33, 1.15, p2 + 1.9), b = new THREE.Vector3(riverX(p2) - 34, 2.0, p2 + 3.6);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -0.35, 0)), b), 12, 0.025, 5), new THREE.MeshStandardMaterial({ color: 0x8a7350, roughness: 1 }));
    scene.add(rope);
  }
  // navegando
  const sailing = [];
  const s1 = ship(0, -150, 0, true, 3); s1.dir = 1; s1.off = 12; s1.speed = 3.2; sailing.push(s1);
  const s2 = ship(0, 200, 0, false, 4); s2.dir = -1; s2.off = -6; s2.speed = 2.2; sailing.push(s2);
  const sk = skiff(0, 60, 0); const s3 = { g: sk, dir: -1, off: 20, speed: 1.4, oars: [], people: [], bob: 1, y: 0.05 }; sailing.push(s3);
  boats.push(...sailing);
  return {
    update(dt, t) {
      for (const b of boats) {
        b.g.position.y = b.y + Math.sin(t * 1.2 + b.bob) * 0.06;
        b.g.rotation.z = Math.sin(t * 0.9 + b.bob) * 0.015;
        if (b.oars) b.oars.forEach((o) => { o.piv.rotation.y = Math.sin(t * 1.6) * 0.5 * o.s; });
        if (b.people) b.people.forEach((p) => animateHumanoid(p, dt, 0, b.oars?.length ? 'sit' : 'idle', t));
      }
      for (const s of sailing) {
        let z = s.g.position.z + s.dir * s.speed * dt;
        if (z > 420) z = -420; if (z < -420) z = 420;
        const x = riverX(z) + s.off;
        const ahead = riverX(z + s.dir * 2) + s.off;
        s.g.position.set(x, s.g.position.y, z);
        s.g.rotation.y = Math.atan2(-s.dir * 2, ahead - x); // proa (+x do casco) na direção do movimento
      }
    },
  };
}

main().catch((e) => { console.error(e); ui.fail('Algo deu errado ao carregar Mênfis: ' + e.message); });
void terrainHeight;
