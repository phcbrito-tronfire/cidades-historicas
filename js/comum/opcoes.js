// Opções do jogador (câmera, controles, orientação e acessibilidade): guardadas no navegador (localStorage 'ch-opcoes')
// e mudadas no painel "Opções e acessibilidade" do menu de pausa, igual em todas as cidades. O nível dos gráficos, o som
// e a música continuam nos botões próprios do menu. Quem usa uma opção lê OPT.<nome>; quem precisa reagir na hora da
// mudança usa onOption().
const KEY = 'ch-opcoes';

// cada opção: valor inicial, valores aceitos (lista ou [mín, máx, passo]) e como aparece no painel
const DEF = {
  sens: { v: 1, range: [0.3, 2.5, 0.1], label: 'Sensibilidade da câmera', show: (v) => `${Math.round(v * 100)}%`, group: 'Câmera e controles' },
  view: { v: 'terceira', list: { terceira: 'terceira pessoa', primeira: 'primeira pessoa' }, label: 'Visão (tecla X)', group: 'Câmera e controles' },
  freeMouse: { v: false, label: 'Mouse livre (clique prende o mouse, Esc solta)', group: 'Câmera e controles' },
  invertY: { v: false, label: 'Inverter cima e baixo', group: 'Câmera e controles' },
  radar: { v: 'mapa', list: { mapa: 'minimapa', bussola: 'bússola', nada: 'escondido' }, label: 'Orientação (tecla Z)', group: 'Orientação' },
  guide: { v: true, label: 'Seta e distância do objetivo', group: 'Orientação' },
  beacon: { v: true, label: 'Coluna de luz no objetivo', group: 'Orientação' },
  textSpeed: { v: 'normal', list: { lento: 'devagar', normal: 'normal', rapido: 'rápido', direto: 'inteiro de uma vez' }, label: 'Texto das conversas', group: 'Acessibilidade' },
  bigText: { v: false, label: 'Letras maiores', group: 'Acessibilidade' },
  contrast: { v: false, label: 'Alto contraste (telas e mundo)', group: 'Acessibilidade' },
  soundText: { v: false, label: 'Legendas dos sons', group: 'Acessibilidade' },
  flashes: { v: true, label: 'Clarões e tremor da tela', group: 'Acessibilidade' },
};

const ok = (k, v) => { const d = DEF[k]; if (d.range) return typeof v === 'number' && v >= d.range[0] && v <= d.range[1]; if (d.list) return Object.hasOwn(d.list, v); return typeof v === 'boolean'; };
export const OPT = Object.fromEntries(Object.entries(DEF).map(([k, d]) => [k, d.v]));
try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in DEF) if (s && k in s && ok(k, s[k])) OPT[k] = s[k]; } catch (e) { /* sem armazenamento, ou guardado com defeito: valores de fábrica */ }

const listeners = [];
// fn(nome, valor) a cada mudança; com now, é chamada logo para todas as opções
export function onOption(fn, now = true) { listeners.push(fn); if (now) for (const k in OPT) fn(k, OPT[k]); }
export function setOption(k, v) {
  if (!DEF[k] || !ok(k, v)) return;
  OPT[k] = v; try { localStorage.setItem(KEY, JSON.stringify(OPT)); } catch (e) { /* sem armazenamento */ }
  for (const f of listeners) f(k, v);
}
// passa para o próximo valor (botões do painel e teclas de atalho); devolve o nome do valor novo
export function cycleOption(k) {
  const d = DEF[k]; if (!d.list) { setOption(k, !OPT[k]); return OPT[k] ? 'ligado' : 'desligado'; }
  const L = Object.keys(d.list); setOption(k, L[(L.indexOf(OPT[k]) + 1) % L.length]); return d.list[OPT[k]];
}
const valueText = (k) => { const d = DEF[k], v = OPT[k]; return d.range ? d.show(v) : d.list ? d.list[v] : v ? 'ligado' : 'desligado'; };

// letras por passo (14 ms) do texto das conversas
export const textStep = () => ({ lento: 0.6, normal: 2, rapido: 5, direto: 1e6 }[OPT.textSpeed]);

// o painel: um botão novo no menu de pausa abre a folha; Esc ou "Voltar" devolve ao menu
export function optionsPanel(hidden = []) {
  const pause = document.getElementById('pause'); if (!pause || document.getElementById('opcoes')) return null;
  const el = document.createElement('div'); el.id = 'opcoes'; el.hidden = true;
  const box = document.createElement('div'); box.className = 'scroll small'; el.append(box);
  const h = document.createElement('h2'); h.textContent = 'Opções'; box.append(h);
  const rows = {}; let group = '';
  for (const [k, d] of Object.entries(DEF)) {
    if (hidden.includes(k)) continue;
    if (d.group !== group) { group = d.group; const t = document.createElement('div'); t.className = 'op-grupo'; t.textContent = group; box.append(t); }
    if (d.range) {
      const l = document.createElement('label'); l.className = 'op-linha'; const s = document.createElement('span'), i = document.createElement('input');
      i.type = 'range'; [i.min, i.max, i.step] = d.range; i.oninput = () => setOption(k, +(+i.value).toFixed(2)); l.append(s, i); box.append(l); rows[k] = () => { s.textContent = `${d.label}: ${valueText(k)}`; i.value = OPT[k]; };
    } else {
      const b = document.createElement('button'); b.className = 'ghost-btn op'; b.onclick = () => cycleOption(k); box.append(b); rows[k] = () => { b.textContent = `${d.label}: ${valueText(k)}`; b.classList.toggle('on', OPT[k] === true); };
    }
  }
  onOption((k) => rows[k]?.());
  const back = document.createElement('button'); back.className = 'gold-btn'; back.textContent = 'Voltar'; box.append(back);
  document.body.append(el);
  const open = (v) => { el.hidden = !v; pause.hidden = v; };
  back.onclick = () => open(false);
  // (na fase de captura: com a folha aberta, o Esc volta ao menu em vez de retomar o jogo)
  addEventListener('keydown', (e) => { if (el.hidden) return; if (e.code === 'Escape') { open(false); e.preventDefault(); } if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space' && !e.code.startsWith('Arrow')) e.stopImmediatePropagation(); }, true);
  const b = document.createElement('button'); b.className = 'ghost-btn'; b.textContent = 'Opções e acessibilidade'; b.onclick = () => open(true);
  const at = pause.querySelector('[data-act=quality]'); if (at) at.after(b); else pause.firstElementChild.append(b);
  return { open, el };
}
