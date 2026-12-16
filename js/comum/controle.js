// Controle (gamepad) de Xbox, PlayStation e parecidos, pela Gamepad API do navegador:
//   analógico esquerdo  andar (empurrado até o fim, corre)      analógico direito  câmera (apertar: 1ª/3ª pessoa)
//   A / ✕ pular, mergulhar · nos menus, escolher                B / ○ voltar, fechar
//   X / □ a ação do aviso da tela (falar, pegar, montar...)     Y / △ diário
//   gatilhos (LT, RT) correr       LB a segunda ação do aviso   RB golpe
//   setas: ↑ mapa  ↓ passar o tempo  ← próximo objetivo  → montaria        Start pausa · Select coleção
// Os botões viram as mesmas teclas do teclado (como no toque, touch.js): nada nas cidades precisa saber do controle.
import { press, release, tap, codeOf } from './touch.js';
import { OPT, cycleOption } from './opcoes.js';

const DEAD = 0.16;
const axis = (v) => { const a = Math.abs(v); return a < DEAD ? 0 : Math.sign(v) * ((a - DEAD) / (1 - DEAD)); };
// telas que recebem as setas e o A, da de cima para a de baixo
const MENUS = ['#opcoes', '#quiz', '#ending', '#pause', '#art-card', '#art-col', '#amp-page', '#dia-card', '#dialog', '#intro'];

export function setupGamepad(player, { ui, pads = () => (navigator.getGamepads ? navigator.getGamepads() : []) } = {}) {
  let prev = [], used = false, runHeld = false, spaceHeld = false, navT = 0, last = performance.now();
  const visible = (el) => el && !el.hidden && el.getClientRects().length > 0;
  const menu = () => MENUS.map((s) => document.querySelector(s)).find(visible) || null;
  const items = (m) => [...m.querySelectorAll('button, a[href], input[type=range]')].filter((b) => !b.disabled && visible(b));
  const focusAt = (m, dir) => { const L = items(m); if (!L.length) return; const i = L.indexOf(document.activeElement), el = L[i < 0 ? (dir < 0 ? L.length - 1 : 0) : (i + dir + L.length) % L.length]; el.focus({ focusVisible: true }); el.scrollIntoView({ block: 'nearest' }); };
  // a n-ésima ação do aviso da tela ("<kbd>E</kbd> Falar com ... · <kbd>P</kbd> Pegar ...")
  const promptKey = (n) => { const p = document.getElementById('prompt'); if (!visible(p)) return null; const c = [...p.querySelectorAll('kbd')].map((k) => codeOf(k.textContent)).filter((x) => x && x !== 'Space'); return c[n] || null; };
  const set = (want, held, code) => { if (want !== held) (want ? press : release)(code); return want; };

  function update() {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    let gp = null; for (const p of pads() || []) if (p && p.connected && p.axes.length >= 2) { gp = p; break; }
    if (!gp) { if (used) { used = false; player.touch = { x: 0, y: 0 }; runHeld = set(false, runHeld, 'ShiftLeft'); spaceHeld = set(false, spaceHeld, 'Space'); document.body.classList.remove('pad-on'); } return; }
    const B = gp.buttons.map((b) => b.pressed || b.value > 0.4), hit = (i) => B[i] && !prev[i];
    const lx = axis(gp.axes[0] || 0), ly = axis(gp.axes[1] || 0), rx = axis(gp.axes[2] || 0), ry = axis(gp.axes[3] || 0);
    if (!used && (B.some(Boolean) || lx || ly || rx || ry)) { used = true; document.body.classList.add('pad-on'); ui?.toast?.('Controle conectado: X (ou □) faz a ação do aviso, Y (ou △) abre o diário, Start pausa.', '', 6000); }
    if (!used) { prev = B; return; }
    const m = menu();
    if (m) {
      // menus e conversas: setas (ou analógico) escolhem, A confirma, B volta
      if (player.touch && (player.touch.x || player.touch.y)) player.touch = { x: 0, y: 0 };
      runHeld = set(false, runHeld, 'ShiftLeft'); spaceHeld = set(false, spaceHeld, 'Space');
      const dir = B[13] || ly > 0.5 ? 1 : B[12] || ly < -0.5 ? -1 : 0, act = document.activeElement;
      navT -= dt; if (!dir) navT = 0; else if (navT <= 0) { focusAt(m, dir); navT = 0.22; }
      if (act?.type === 'range' && (hit(14) || hit(15))) { act[hit(15) ? 'stepUp' : 'stepDown'](); act.dispatchEvent(new Event('input')); }
      if (hit(0)) { if (m.id === 'dialog' && ui?.dialogState?.typing) ui.dialogState.finish(); else if (m.contains(act) && act !== m) act.click(); else { const L = items(m); if (L.length === 1 || m.id === 'intro') (m.querySelector('#btn-start') || L[0])?.click(); else focusAt(m, 1); } }
      if (hit(1) && m.id !== 'intro') { if (m.id === 'quiz' || m.id === 'ending') { const L = items(m); L[L.length - 1]?.click(); } else tap('Escape'); }
      if (hit(9) && m.id === 'pause') tap('Escape');
      prev = B; return;
    }
    // andar e correr
    const l = Math.hypot(lx, ly), k = l > 1 ? 1 / l : 1; player.touch = { x: lx * k, y: ly * k };
    runHeld = set(l > 0.97 || B[6] || B[7], runHeld, 'ShiftLeft'); spaceHeld = set(!!B[0], spaceHeld, 'Space');
    // câmera (curva suave: movimento pequeno é fino, empurrado até o fim gira rápido)
    if ((rx || ry) && !player.locked) player.turnCamera(-rx * Math.abs(rx) * 2.9 * dt * OPT.sens, ry * Math.abs(ry) * 1.9 * dt * OPT.sens);
    if (hit(1) && document.querySelector('#bigmap:not([hidden])')) tap('Escape'); // (B fecha o mapa; andando, não faz nada)
    if (hit(2)) tap(promptKey(0) || 'KeyE');
    if (hit(4)) tap(promptKey(1) || 'KeyP');
    if (hit(3)) tap('KeyJ'); if (hit(5)) tap('KeyF');
    if (hit(12)) tap('KeyM'); if (hit(13)) tap('KeyC'); if (hit(14)) tap('KeyN'); if (hit(15)) tap('KeyH');
    if (hit(8)) tap('KeyK'); if (hit(9)) tap('Escape');
    if (hit(11)) cycleOption('view');
    prev = B;
  }
  return { update, get active() { return used; } };
}
