// Controles por toque (celular/tablet). Enxutos de propósito (07/12/2026: a versão antiga, com uma fileira de botões em
// cima e outra embaixo, era confusa):
// - à esquerda, o joystick: empurrado até a beira, o explorador corre sozinho;
// - à direita, "Pular" e, só quando há o que fazer ali, os botões de ação com o nome dela ("Falar com o tropeiro",
//   "Entrar na galeria", "Pegar a ânfora") — as mesmas ações do aviso da tela, cada uma com a sua tecla;
// - em cima, um botão ☰ que abre o resto (diário, mapa, coleção, a hora, a montaria, as roupas, o menu do jogo).
// Arrastar o dedo no lado direito gira a câmera; pinça com dois dedos = zoom.

// celular/tablet de verdade: o ponteiro principal é o dedo, ou o navegador se identifica como móvel.
// (notebooks com tela de toque têm mouse como ponteiro principal e não entram aqui)
export const isTouch = (() => {
  try { return matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); } catch (e) { return false; }
})();
// aparelhos com tela de toque que não foram detectados: liga os controles no primeiro toque
export const canTouch = (() => { try { return 'ontouchstart' in window || navigator.maxTouchPoints > 0; } catch (e) { return false; } })();

const press = (code, key) => dispatchEvent(new KeyboardEvent('keydown', { code, key: key || code }));
const release = (code, key) => dispatchEvent(new KeyboardEvent('keyup', { code, key: key || code }));
const tap = (code) => { const k = code === 'Escape' ? 'Escape' : undefined; press(code, k); setTimeout(() => release(code, k), 120); };

// o que o ☰ abre, se a cidade não disser outra coisa
const MENU = [['KeyJ', 'Diário de viagem'], ['KeyM', 'Mapa'], ['KeyK', 'Artefatos'], ['KeyC', 'Mudar a hora'], ['KeyH', 'Chamar a montaria'], ['KeyV', 'Trocar de roupa'], ['Escape', 'Pausa e opções']];
// a tecla que o aviso da tela mostra (E, H, P...) → o código dela
const codeOf = (k) => { k = (k || '').trim(); if (/^[A-Z]$/i.test(k)) return 'Key' + k.toUpperCase(); if (/^espa/i.test(k)) return 'Space'; if (/^enter/i.test(k)) return 'Enter'; return null; };

// opts.menu: [[tecla, rótulo], ...] — os itens do ☰ desta cidade
export function setupTouch(player, opts = {}) {
  const css = document.createElement('style');
  css.textContent = `
    html, body, #game, #game canvas { touch-action: none; -webkit-user-select: none; user-select: none; overscroll-behavior: none; -webkit-touch-callout: none; }
    #touch { position: fixed; inset: 0; z-index: 15; pointer-events: none; font-family: Cinzel, Georgia, serif; }
    #touch .cam { position: absolute; top: 0; right: 0; width: 62%; height: 100%; pointer-events: auto; }
    #touch .stick { position: absolute; left: max(3vw, env(safe-area-inset-left)); bottom: 5vh; width: 132px; height: 132px; border-radius: 50%; pointer-events: auto;
      background: radial-gradient(circle, rgba(30,20,8,.18), rgba(30,20,8,.45)); border: 2px solid rgba(232,184,74,.55); }
    #touch .stick.run { border-color: rgba(255,210,110,.95); box-shadow: 0 0 0 4px rgba(232,184,74,.25); }
    #touch .knob { position: absolute; left: 50%; top: 50%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffe39a, #c8902e); box-shadow: 0 3px 10px rgba(0,0,0,.5); }
    #touch button { border: 1px solid rgba(232,184,74,.7); color: #ffe7b0; background: rgba(28,18,8,.66); font-family: inherit; font-weight: 700;
      border-radius: 14px; padding: 0 16px; height: 48px; font-size: .85rem; pointer-events: auto; }
    #touch button:active { background: rgba(200,140,40,.85); color: #2a1806; }
    #touch .jump { position: absolute; right: max(3vw, env(safe-area-inset-right)); bottom: 5vh; width: 78px; height: 78px; border-radius: 50%; padding: 0; font-size: .8rem; }
    #touch .acts { position: absolute; right: calc(max(3vw, env(safe-area-inset-right)) + 92px); bottom: 5vh; display: flex; flex-direction: column-reverse; align-items: flex-end; gap: 8px; max-width: 46vw; pointer-events: none; }
    #touch .acts button { height: auto; min-height: 48px; padding: 8px 16px; text-align: right; line-height: 1.2; background: rgba(60,38,10,.84); border-color: #e8b84a; color: #fff1c8; }
    #touch .menu-btn { position: absolute; top: max(8px, env(safe-area-inset-top)); right: max(10px, env(safe-area-inset-right)); width: 48px; height: 48px; padding: 0; font-size: 1.4rem; line-height: 1; }
    #touch-sheet { position: fixed; inset: 0; z-index: 40; display: none; place-items: center; background: rgba(8,5,2,.55); touch-action: none; }
    #touch-sheet.on { display: grid; }
    #touch-sheet .box { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; width: min(560px, 92vw); max-height: 92vh; overflow: auto; padding: 16px; border-radius: 16px;
      background: radial-gradient(ellipse at 20% 0%, #f8eed6, #efe0bd 55%, #e2cc9c); border: 1px solid #b8914c; }
    #touch-sheet button { min-height: 52px; border-radius: 12px; border: 1px solid #8a5a14; background: rgba(255,255,255,.45); color: #2a1a0c; font: 700 .95rem Cinzel, Georgia, serif; }
    #touch-sheet button.x { grid-column: 1 / -1; background: linear-gradient(180deg, #ffe39a, #e8b84a 60%, #b8832a); }
    #rotate-hint { position: fixed; inset: 0; z-index: 60; display: none; place-items: center; text-align: center; padding: 24px;
      background: rgba(10,7,4,.92); color: #ffe3a0; font-family: Cinzel, Georgia, serif; font-size: 1.2rem; }
    @media (orientation: portrait) { body.touch-on #rotate-hint { display: grid; } }
    body.touch-on #keys, body.touch-on #btn-home, body.touch-on #prompt { display: none !important; } /* (o aviso vira os botões de ação; volta-se às cidades pelo menu) */
    body.touch-on #journal { top: 64px; width: 230px; max-height: 40vh; font-size: .85rem; }
    body.touch-on #mini-wrap { width: 96px; height: 96px; top: 64px; bottom: auto; right: 10px; }
    body.touch-on #loc { top: 8px; }
    body.touch-on #loc-place { font-size: .95rem; }
    body.touch-on #art-count { top: 92px; font-size: .8rem; }
    body.touch-on #toasts { top: 64px; width: min(420px, 56vw); }
    body.touch-on .toast { font-size: .85rem; padding: 6px 12px; }
    body.touch-on .d-box { padding: 12px 14px; }
    body.touch-on #d-text { font-size: 1.05rem; min-height: 0; }
    body.touch-on #d-options button { font-size: 1rem; padding: 10px 12px; }
    body.touch-on .bm-box { padding: 8px 10px; width: min-content; } /* (na largura do mapa: a legenda quebra embaixo dele) */
    body.touch-on .bm-title { font-size: 1rem; margin-bottom: 4px; }
    body.touch-on #bigmap { padding: 6px; }
    body.touch-on #bigmap-canvas { width: min(90vw, calc(100vh - 84px)); height: min(90vw, calc(100vh - 84px)); }
    body.touch-on .bm-foot { margin-top: 2px; font-size: .8rem; }
  `;
  document.head.appendChild(css);
  document.body.classList.add('touch-on');

  const root = document.createElement('div'); root.id = 'touch';
  root.innerHTML = '<div class="cam"></div><div class="stick"><div class="knob"></div></div><button class="menu-btn" aria-label="Menu">☰</button><div class="acts"></div><button class="jump">Pular</button>';
  document.body.appendChild(root);
  const hint = document.createElement('div'); hint.id = 'rotate-hint';
  hint.innerHTML = '<div>↻<br>Gire o celular para jogar na horizontal</div>';
  document.body.appendChild(hint);
  const on = (el, ev, fn) => el.addEventListener(ev, (e) => { e.preventDefault(); fn(e); }, { passive: false });

  // ☰: a folha com o resto
  const sheet = document.createElement('div'); sheet.id = 'touch-sheet';
  const items = [...(opts.menu || MENU)];
  if (document.getElementById('btn-home')?.dataset.amp) { const i = items.findIndex(([k]) => k === 'Escape'); items.splice(i < 0 ? items.length : i, 0, ['Ampulheta', 'Virar a ampulheta (partir)']); } // (js/comum/ampulheta.js ouve essa "tecla")
  sheet.innerHTML = `<div class="box">${items.map(([k, l]) => `<button data-k="${k}">${l}</button>`).join('')}<button class="x">Voltar ao jogo</button></div>`;
  document.body.appendChild(sheet);
  on(root.querySelector('.menu-btn'), 'touchstart', () => sheet.classList.add('on'));
  sheet.addEventListener('touchend', (e) => { const b = e.target.closest('button'); if (!b && e.target !== sheet) return; e.preventDefault(); sheet.classList.remove('on'); if (b && b.dataset.k) setTimeout(() => tap(b.dataset.k), 60); }, { passive: false });

  // o mapa grande: cabe na altura da tela; toque fora dele fecha (o toque no mapa é da viagem rápida)
  for (const f of document.querySelectorAll('.bm-foot')) f.textContent = 'Toque fora do mapa para fechar';
  { const bm = document.getElementById('bigmap'); if (bm) bm.addEventListener('touchend', (e) => { if (e.target.tagName === 'CANVAS') return; e.preventDefault(); tap('KeyM'); }, { passive: false }); }

  // pular (segurar = ficar embaixo d'água no mergulho)
  const jump = root.querySelector('.jump');
  on(jump, 'touchstart', () => press('Space')); for (const ev of ['touchend', 'touchcancel']) on(jump, ev, () => release('Space'));

  // os botões de ação: cada parte do aviso da tela ("<kbd>E</kbd> Falar com ...") vira um botão com o nome da ação
  const acts = root.querySelector('.acts'), prompt = document.getElementById('prompt'); let lastHTML = null;
  const syncActs = () => {
    const html = prompt && !prompt.hidden ? prompt.innerHTML : '';
    if (html === lastHTML) return; lastHTML = html; acts.textContent = '';
    for (const part of html ? html.split(/&nbsp;·&nbsp;| · | · /) : []) {
      const p = document.createElement('div'); p.innerHTML = part; const kbd = p.querySelector('kbd'), code = codeOf(kbd && kbd.textContent); if (!code) continue;
      kbd.remove(); const label = p.textContent.replace(/\s+/g, ' ').trim(); if (!label) continue;
      const b = document.createElement('button'); b.textContent = label; on(b, 'touchstart', () => tap(code)); acts.appendChild(b);
    }
  };
  if (prompt) { new MutationObserver(syncActs).observe(prompt, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] }); syncActs(); }

  // joystick: empurrado até a beira, corre
  const stick = root.querySelector('.stick'), knob = root.querySelector('.knob');
  let stickId = null, cx = 0, cy = 0, running = false;
  const R = 52;
  const setRun = (v) => { if (v === running) return; running = v; stick.classList.toggle('run', v); if (v) press('ShiftLeft'); else release('ShiftLeft'); };
  const setStick = (dx, dy) => {
    const l = Math.hypot(dx, dy), k = l > R ? R / l : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    player.touch = { x: (dx * k) / R, y: (dy * k) / R };
    setRun(l > R * 1.05);
  };
  on(stick, 'touchstart', (e) => {
    const t = e.changedTouches[0]; stickId = t.identifier;
    const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    setStick(t.clientX - cx, t.clientY - cy);
  });
  addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === stickId) setStick(t.clientX - cx, t.clientY - cy); }, { passive: false });
  const endStick = (e) => { for (const t of e.changedTouches) if (t.identifier === stickId) { stickId = null; knob.style.transform = ''; player.touch = { x: 0, y: 0 }; setRun(false); } };
  addEventListener('touchend', endStick); addEventListener('touchcancel', endStick);

  // câmera: arrastar com um dedo; pinça com dois dedos = zoom
  const cam = root.querySelector('.cam');
  const pts = new Map();
  let pinch = 0;
  on(cam, 'touchstart', (e) => {
    for (const t of e.changedTouches) pts.set(t.identifier, { x: t.clientX, y: t.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  on(cam, 'touchmove', (e) => {
    if (player.locked) return;
    if (pts.size >= 2) {
      for (const t of e.changedTouches) if (pts.has(t.identifier)) pts.set(t.identifier, { x: t.clientX, y: t.clientY });
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      player.camTargetDist = Math.max(2.2, Math.min(16, player.camTargetDist - (d - pinch) * 0.03));
      pinch = d;
      return;
    }
    for (const t of e.changedTouches) {
      const p = pts.get(t.identifier); if (!p) continue;
      player.camYawW -= (t.clientX - p.x) * 0.008;
      player.camPitch = Math.max(-0.25, Math.min(1.3, player.camPitch + (t.clientY - p.y) * 0.005));
      player.lastMouse = performance.now() / 1000;
      pts.set(t.identifier, { x: t.clientX, y: t.clientY });
    }
  });
  const endCam = (e) => { for (const t of e.changedTouches) pts.delete(t.identifier); };
  cam.addEventListener('touchend', endCam); cam.addEventListener('touchcancel', endCam);

  return {
    show(v) { root.style.display = v ? '' : 'none'; },
  };
}
