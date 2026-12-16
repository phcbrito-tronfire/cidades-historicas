// O ponto único de ligação dos recursos comuns a todas as cidades: opções e acessibilidade, controle (gamepad), primeira
// pessoa, mouse livre e orientação. Cada main.js chama setupExtras(...) uma vez, antes do aquecimento (o marcador do
// objetivo compila junto com o resto); daí em diante isto tem o próprio laço e só lê o jogo pelo que já é público.
import { OPT, onOption, optionsPanel, cycleOption } from './opcoes.js';
import { setupGamepad } from './controle.js';
import { setupNavigation } from './navegacao.js';
import { createGameState } from './estado.js';
import { setupInteractions } from './interacao.js';
import { setupMissions } from './missoes.js';
import { setupEffects } from './efeitos.js';

const shown = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };

// g: { city, scene, camera, player, ui, quests, audio, health, post, objectives, finalId, fight,
//      artifacts, M (materiais da cidade), glowMap, actorsOf (quem conversa), side: { PLACES, DATA } de js/<cidade>/secundarias.js }
export function setupExtras(g) {
  const { player, ui, quests } = g, body = document.body.classList;
  const hasMap = !!ui.drawMinimap && !!document.getElementById('minimap');
  const panel = optionsPanel(hasMap ? [] : ['radar', 'guide', 'beacon', 'textSpeed']);
  // em jogo = nada aberto por cima (menu, mapa, conversa, cartão)
  const playing = () => !shown('loading') && !shown('intro') && !shown('pause') && !shown('opcoes') && !shown('bigmap') && !shown('quiz') && !shown('ending') && !shown('art-card') && !shown('art-col') && !shown('amp-page') && !ui.dialogOpen;

  onOption((k, v) => {
    if (k === 'sens') player.sens = v;
    if (k === 'invertY') player.invertY = v;
    if (k === 'view') player.firstPerson = v === 'primeira';
    if (k === 'bigText') document.documentElement.classList.toggle('letra-grande', v);
    if (k === 'contrast') body.toggle('contraste', v);
  });
  // com arma na mão (ou na arena) a câmera fica por trás: em primeira pessoa não se veria o golpe
  player.fpBlocked = () => !!g.fight?.();

  // ---- objetivos em aberto com lugar conhecido (na ordem do diário)
  const main = () => (g.objectives || []).filter((o) => !quests.isDone(o.id) && (o.id !== g.finalId || (quests.finalUnlocked || quests.pharaohUnlocked).call(quests)))
    .map((o) => { const h = quests.hintFor(o); return h && { id: o.id, text: o.text, x: h[0], z: h[1] }; }).filter(Boolean);
  const sources = [main];
  // ---- as escolhas guardadas, as coisas com que se interage e as missões secundárias (estado.js, interacao.js, missoes.js)
  let state = null, interactions = null, missions = null;
  if (g.side) {
    state = createGameState(g.city);
    interactions = setupInteractions({ ...g, state, places: g.side.PLACES }); interactions.playing = playing;
    missions = setupMissions({ ...g, state, data: g.side.DATA, interactions });
    interactions.objects.build(); sources.push(missions.source);
  }
  const nav = hasMap && quests ? setupNavigation({ ...g, sources }) : null;

  const effects = g.scene ? setupEffects({ ...g, interactions, missions }) : null;

  // ---- teclas: X visão, Z orientação, N próximo objetivo
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !playing()) return;
    if (e.code === 'KeyX') ui.toast(`Visão em ${cycleOption('view')}`);
    if (e.code === 'KeyZ') nav?.toggleRadar();
    if (e.code === 'KeyN') nav?.next();
  });

  // ---- mouse livre (pointer lock): clique no jogo prende, Esc solta; em primeira pessoa vale sempre
  const wantLock = () => (OPT.freeMouse || player.inFirst) && playing() && !player.locked;
  addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.target.tagName !== 'CANVAS' || document.pointerLockElement || !wantLock()) return;
    try { e.target.requestPointerLock?.()?.catch?.(() => {}); } catch (err) { /* o navegador recusou: continua arrastando */ }
  });

  // a pose de parado antes do primeiro quadro: com um cartão aberto na chegada, o explorador ficava de braços abertos, com
  // o clarão da tocha aceso na mão
  for (let i = 0; i < 4; i++) player.update(0.1, i * 0.1);

  const pad = setupGamepad(player, { ui });
  const game = { nav, pad, panel, audio: g.audio, sources, playing, state, interactions, missions, effects, updaters: [interactions?.update, effects?.update].filter(Boolean), get opt() { return OPT; } };
  let last = performance.now(), t = 0;
  const loop = () => {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
    const on = playing();
    pad.update();
    if (document.pointerLockElement && (!on || player.locked)) document.exitPointerLock();
    nav?.update(dt, t, on);
    for (const f of game.updaters) f(dt, t, on);
  };
  requestAnimationFrame(loop);
  return game;
}
