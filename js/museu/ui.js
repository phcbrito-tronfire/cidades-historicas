// A interface do museu: só o essencial (carregamento, a página de chegada, avisos e o nome do lugar).
import { startLoadingScreen } from '../comum/carregando.js';

const $ = (s) => document.querySelector(s);
const TIPS = [
  'O Paço de São Cristóvão foi a casa da família real portuguesa a partir de 1808, e depois dos imperadores do Brasil.',
  'Em 1892, três anos depois do fim do Império, o Museu Nacional se mudou para o palácio, na Quinta da Boa Vista.',
  'O Museu Nacional foi criado por D. João VI em 1818, com o nome de Museu Real. É o museu mais antigo do Brasil.',
  'Na noite de 2 de setembro de 2018, um incêndio destruiu quase todo o acervo do Museu Nacional. O meteorito Bendegó, de ferro, ficou inteiro.',
];

export class UI {
  constructor() { this.toastsEl = $('#toasts'); this.stopLoadingScreen = startLoadingScreen(TIPS); }
  progress(frac, text) { $('#load-fill').style.width = `${Math.round(frac * 60)}%`; if (text) $('#load-step').textContent = text; }
  progressEnd(frac, text) { $('#load-fill').style.width = `${Math.round(60 + frac * 40)}%`; if (text) $('#load-step').textContent = text; }
  doneLoading() { $('#loading').hidden = true; this.stopLoadingScreen?.(); }
  showIntro(onStart) { $('#intro').hidden = false; $('#btn-start').onclick = () => { $('#intro').hidden = true; $('#hud').hidden = false; onStart(); }; }
  fail(msg) { $('#loading').hidden = true; $('#fallback').hidden = false; if (msg) $('#fallback-text').textContent = msg; }
  toast(text, kind = '', ms = 4200) {
    const el = document.createElement('div'); el.className = `toast ${kind}`; el.textContent = text; this.toastsEl.appendChild(el);
    while (this.toastsEl.children.length > 4) this.toastsEl.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 600); }, ms);
  }
  prompt(html) { const el = $('#prompt'); if (!html) { el.hidden = true; return; } if (el.innerHTML !== html) el.innerHTML = html; el.hidden = false; }
  setPlace(name) { const el = $('#loc-place'); if (el.textContent !== name) el.textContent = name; }
  setTime(label) { $('#loc-time').textContent = label; }
}
