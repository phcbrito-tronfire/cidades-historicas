// Níveis de gráfico. O jogo foi feito num notebook com placa de vídeo dedicada, mas a maioria dos alunos joga em
// computadores com vídeo integrado (Intel/AMD no processador) ou no Chrome sem aceleração. Na primeira visita o nível
// é escolhido pela placa de vídeo; depois, se o jogo ficar lento, ele desce sozinho. A escolha fica guardada.
// Quem escolhe o nível no menu (Esc) manda: daí em diante o jogo não mexe mais nem no nível nem na resolução.
//   alto   — tudo ligado (placa dedicada)
//   leve   — sem oclusão de ambiente e sem brilho, sombra menor, resolução 1x, reflexo da água mais espaçado,
//            gente e objetos pequenos de longe somem antes (vídeo integrado, celular)
//   minimo — sombra pequena só em volta do jogador e resolução reduzida (navegador sem aceleração de vídeo)
import { isTouch } from './touch.js';

const KEY = 'ch-graficos', MANUAL = 'ch-graficos-manual';
// (no celular, os níveis são o leve e o celular: o "celular" desenha só a vizinhança, sem sombra, e com isso pode ter
// mais resolução — antes o celular caía no mínimo, com a imagem pela metade, e ainda desenhava a cidade inteira)
export const LEVELS = isTouch ? ['leve', 'celular'] : ['alto', 'leve', 'minimo'];
// (alto: resolução 1,25x com 4 amostras por pixel nas bordas — MSAA. Medido em 09/11/2026 num notebook com RTX 3050, em
// 1920x1080: custa o mesmo que os 1,5x sem antisserrilhado de antes, e as bordas ficam lisas; 1,5x com MSAA custava
// 3 a 5 ms a mais por quadro e derrubava de 72 para 48 quadros por segundo em vários pontos)
export const PROFILE = {
  alto: { pr: 1.25, aa: true, msaa: 4, shadow: 4096, shadowR: 140, soft: true, ao: true, bloom: true, dof: true, refl: 512, reflEvery: 2, npcR: 60, px: 3, npcShadow: 40 }, // (px 3: vaso ou tocha com menos de 3 pixels na tela não é desenhado — em Roma são 1000 desenhos e 3 ms a menos por quadro)
  leve: { pr: 1, aa: false, msaa: 0, shadow: 2048, shadowR: 80, soft: false, ao: false, bloom: false, refl: 256, reflEvery: 4, npcR: 36, px: 10, npcShadow: 18 },
  minimo: { pr: 0.7, aa: false, msaa: 0, shadow: 512, shadowR: 45, soft: false, ao: false, bloom: false, refl: 128, reflEvery: 6, npcR: 28, px: 18, npcShadow: 12, noShadow: true },
  celular: { pr: 0.85, aa: false, msaa: 0, shadow: 512, shadowR: 30, soft: false, ao: false, bloom: false, refl: 128, reflEvery: 8, npcR: 24, px: 16, npcShadow: 0, noShadow: true, maxD: 190 },
};

// nome da placa de vídeo (num contexto descartável, antes de criar o do jogo)
function gpuName() {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name || '');
  } catch (e) { return ''; }
}

// resolução do reflexo da água (lida pelo agua.js na hora de criar o mar e o Nilo)
export const QS = { refl: 512, level: 'alto' };

export function detectQuality() {
  const gpu = gpuName();
  const software = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(gpu);
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* navegação privada */ }
  if (isTouch && !manual) { QS.refl = PROFILE.celular.refl; QS.level = 'celular'; return { level: 'celular', gpu, software, saved: false }; } // (celular e tablet: o nível próprio, salvo se a pessoa escolheu outro no menu)
  if (saved && PROFILE[saved]) { QS.refl = PROFILE[saved].refl; QS.level = saved; return { level: saved, gpu, software, saved: true }; }
  let level;
  if (software) level = 'minimo';
  else if (isTouch) level = 'leve';
  else if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|apple m\d/i.test(gpu) && !/intel/i.test(gpu)) level = 'alto';
  else level = 'leve'; // Intel UHD/Iris, Radeon integrada, ou placa desconhecida
  if (level === 'alto' && navigator.deviceMemory && navigator.deviceMemory <= 4) level = 'leve';
  QS.refl = PROFILE[level].refl; QS.level = level;
  return { level, gpu, software, saved: false };
}

let manual = false; try { manual = localStorage.getItem(MANUAL) === '1'; } catch (e) { /* navegação privada */ }
export const isManualQuality = () => manual;
// byUser: a escolha veio do menu (Esc), e não da descida automática
export function saveQuality(level, byUser = false) { if (byUser) manual = true; try { localStorage.setItem(KEY, level); if (byUser) localStorage.setItem(MANUAL, '1'); } catch (e) { /* sem armazenamento */ } }
// o piso da resolução adaptativa: no nível escolhido à mão a resolução não cai (o piso é o próprio teto)
export const prFloor = (prMax) => (manual ? prMax : Math.max(0.5, prMax * 0.7));
export const qualityLabel = (l) => ({ alto: 'alto', leve: 'leve', minimo: 'mínimo', celular: 'celular' }[l] || l);

// aplica um nível com o jogo rodando (o tipo de sombra só muda ao recarregar)
export function applyQuality(level, { renderer, sun, post, actors, cull }) {
  const P = PROFILE[level];
  renderer.setPixelRatio(Math.min(devicePixelRatio, P.pr));
  // a sombra nunca é desligada: isso obrigaria a recompilar todos os materiais (o jogo congelaria por segundos);
  // no mínimo ela só fica pequena e perto do jogador
  const c = sun.shadow.camera;
  if (sun.shadow.mapSize.x !== P.shadow) { sun.shadow.mapSize.set(P.shadow, P.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  c.left = -P.shadowR; c.right = P.shadowR; c.top = P.shadowR; c.bottom = -P.shadowR; c.updateProjectionMatrix();
  if (post) post.setPostQuality(level); // (oclusão, brilho, foco e antisserrilhado do nível: post.js)
  if (actors) { actors.viewR = P.npcR; actors.shadowR = P.npcShadow; } // (a sombra redesenha o boneco inteiro: nos leves, só de quem está perto)
  if (cull) cull.set(P.px, P.maxD || 0); // objetos pequenos e longe deixam de ser desenhados (no celular, tudo o que passa da vizinhança)
  return P;
}

// vigia de lentidão: nos primeiros segundos de jogo mede o tempo médio do quadro; se passar do limite, desce um nível
export function slowWatch(onSlow) {
  let acc = 0, n = 0, warm = 2, big = 0;
  return (raw) => {
    // um quadro de mais de meio segundo sozinho é a aba voltando do segundo plano; vários seguidos é um computador
    // que não aguenta (ex.: navegador sem aceleração de vídeo)
    if (window.__noSlow || manual) return; // (testes no painel do app, que roda a ~1,5 fps; ou o nível foi escolhido à mão)
    if (raw > 0.5) { if (++big >= 3) { big = 0; onSlow(raw * 1000); } return; }
    big = 0;
    if (warm > 0) { warm -= raw; return; } // o começo sempre tem algum tranco
    acc += raw; n++;
    if (acc >= 4) { const ms = (acc / n) * 1000; acc = 0; n = 0; if (ms > 32) onSlow(ms); }
  };
}
