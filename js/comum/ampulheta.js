// A ampulheta do viajante (a história que liga as cidades — docs/HISTORIA.md, decidida com o Pedro em 08/12/2026).
// O viajante vem de um futuro que perdeu a memória no "grande apagão"; uma ampulheta antiga, de areia dourada que
// sobe, o leva de época em época. Aqui:
// - o ícone da ampulheta no canto (no lugar do "← Cidades"), com os cinco grãos: os que ele já ganhou brilham;
// - "virar a ampulheta" para partir (o ícone, o menu de pausa, o ☰ do celular): abre a página de partida do diário;
// - o grão da cidade: ao cumprir o objetivo final (a audiência), um grão de areia dourada fica com ele, e a tela do
//   fim vira a última página dele naquela cidade;
// - os pensamentos: ao cumprir certos objetivos, uma frase curta dele aparece na tela, como quem pensa alto.
// Os grãos ficam salvos no navegador e a página inicial também os mostra (js/home.js lê a mesma chave).
//
// Uso (main.js de cada cidade, depois de criar quests e player):
//   const amp = setupAmpulheta({ cidade: 'egito', quests, player, final: 'farao' });
//   e na tela do fim: amp.fim(linhaDeNumeros)

const KEY = 'cidades-historicas:ampulheta';
export const CIDADES = ['egito', 'atenas', 'roma', 'japao', 'ouropreto'];

export function lerAmpulheta() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { graos: Array.isArray(s.graos) ? s.graos : [], primeira: !!s.primeira, prologo: s.prologo || null, final: s.final || null }; }
  catch { return { graos: [], primeira: false, prologo: null, final: null }; }
}
function salvar(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* navegador sem espaço: segue sem salvar */ } }
// grava só os campos dados (o prólogo do museu: prologo 'visto' ou 'pulou', primeira = a primeira página já lida)
export function marcarAmpulheta(campos) { salvar({ ...lerAmpulheta(), ...campos }); }

// ---- as palavras dele, por cidade
const TEXTO = {
  egito: {
    nome: 'Mênfis', de: 'de Mênfis', em: 'em Mênfis',
    pensamentos: {
      piramides: 'No meu tempo, eram montes de pedra amarela. Ninguém me disse que eram brancas.',
      djehuty: 'Pão por um cesto, cerveja por um pano. Ninguém aqui conhece a coruja de prata.',
      nilo: 'Um rio que dá a comida, a estrada e o calendário. Entendo por que rezavam para ele.',
      templo: 'Alguém aqui pinta olhos nas paredes. Talvez o meu caco tenha saído de uma casa como esta.',
    },
    partida: [
      'O faraó me recebeu. Achei que fosse ter medo; tive foi vergonha de saber tão pouco.',
      'O olho pintado do caco do museu é o olho de Hórus, que protege quem o leva. Agora sei. Vou escrever isso na etiqueta.',
    ],
  },
  atenas: {
    nome: 'Atenas', de: 'de Atenas', em: 'em Atenas',
    pensamentos: {
      partenos: 'Colorido. Também nunca me disseram que era colorido.',
      socrates: 'Ele não responde nada. Só pergunta. E eu saio sabendo menos e pensando mais.',
      calias: 'Barro laranja, figuras vermelhas num fundo preto. Cada vaso conta uma história que alguém achou que valia contar.',
      sofocles: 'Milhares de pessoas sentadas na pedra para ouvir uma história. No meu tempo não sobrou uma peça inteira.',
    },
    partida: [
      'Péricles falou na Pnyx, e milhares de homens votaram com a mão levantada. Mulheres, estrangeiros e escravos não votavam. Anoto as duas coisas, porque as duas são verdade.',
      'A coruja da moedinha do museu é Atena, a deusa da cidade. Vai na etiqueta.',
    ],
  },
  roma: {
    nome: 'Roma', de: 'de Roma', em: 'em Roma',
    pensamentos: {
      jogos: 'Cinquenta mil pessoas gritando. Escrevo o que vejo, mas não consigo achar bonito.',
      hipogeu: 'Embaixo da festa, os homens e os bichos esperando no escuro.',
      aqueduto: 'Água trazida de longe por uma ponte de pedra. Essa é a parte de Roma que eu queria no meu tempo.',
      tacito: 'Ele escreve a história de Roma. Os livros dele vão atravessar dois mil anos, e depois se apagar no meu.',
    },
    partida: [
      'O imperador não está. Está longe, no Oriente, numa guerra, e dizem que doente. Quem me recebeu foi o prefeito da cidade, Bébio Macro, um homem cansado, com cartas do Senado empilhadas na mesa. Perguntou de onde eu vinha. Disse que de muito longe. Era verdade.',
      'Sei uma coisa que ele não sabe: Trajano não volta. Morre no caminho, ainda este verão.',
      'A parede vermelha do museu vai ter etiqueta: "pintura da parede de uma casa romana, do tempo em que Roma tinha um milhão de habitantes".',
    ],
  },
  japao: {
    nome: 'o Japão de Edo', de: 'do Japão de Edo', em: 'no Japão de Edo',
    pensamentos: {
      vila: 'Casas que só existem para receber quem vem rezar no alto da montanha.',
      santuario: 'Aqui a montanha é uma deusa. Sobe-se devagar, por respeito.',
      arvores: 'As árvores acabam de repente. Daqui para cima, só a montanha.',
      sensei: 'Quase duzentos anos sem guerra, e eles ainda treinam todo dia.',
    },
    partida: [
      'O oficial do xogum me recebeu na sala de audiências, sobre o tatame, e me ensinou a fazer a reverência direito. Ele cobra o imposto em arroz, cuida das estradas e da montanha, e quis saber se eu tinha vindo para subir o Fuji. Respondi que sim. Ele disse que a montanha recebe todo mundo, mas não perdoa quem sobe sem respeito.',
      'A gravura do museu vai ter etiqueta: "o Fuji, a montanha sagrada, que os peregrinos subiam a pé".',
    ],
  },
  ouropreto: {
    nome: 'Vila Rica', de: 'de Vila Rica', em: 'em Vila Rica',
    pensamentos: {
      lavras: 'Um morro inteiro desmontado com água. Por um pó amarelo.',
      mina: 'Quem carrega o ouro não fica com ele. Anoto o nome de quem consigo, porque quase ninguém anotou.',
      saofrancisco: 'Pedra-sabão e ouro. Uma beleza feita por mãos que ninguém pagou direito.',
      praca: 'Falam baixo da derrama. Alguns falam baixo de outra coisa.',
    },
    partida: [
      'O governador mora numa casa de campo, a três léguas da vila, e desce só para despachar. Recebeu-me no gabinete, com o mapa da capitania na parede. Falou da derrama medindo cada palavra, como quem sabe mais do que diz.',
      'Sei como isso termina. Daqui a três anos, o alferes Tiradentes vai ser enforcado no Rio, a poucos quilômetros de onde, séculos depois, eu acharia a ampulheta. Eu não posso contar a ninguém. Anoto.',
      'A bateia do museu vai ter etiqueta: "bateia de madeira, Minas Gerais, século XVIII; quem garimpava era, na maior parte, gente escravizada".',
    ],
  },
};

// a linha do grão, conforme quantos ele já tem
function linhaDoGrao(n) {
  if (n <= 1) return 'A ampulheta deixou cair um grão na minha mão. Quente, como areia ao meio-dia.';
  if (n < 5) return `Mais um grão na minha mão. Já são ${n}.`;
  return 'O quinto grão. A areia parou de subir. Acho que ela quer me levar de volta para casa.';
}

const CSS = `
#btn-home.amp { display: flex; align-items: center; gap: 7px; padding: 5px 11px 5px 7px; }
#btn-home.amp svg { width: 22px; height: 30px; flex: none; }
#btn-home.amp .amp-g { display: flex; gap: 3px; }
#btn-home.amp .amp-g i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255,255,255,0.18); box-shadow: inset 0 0 0 1px rgba(255,220,140,0.5); }
#btn-home.amp .amp-g i.on { background: radial-gradient(circle at 35% 35%, #fff4c8, #e8b440 60%, #a87418); box-shadow: 0 0 6px rgba(255,200,90,0.9); }
#btn-home.amp .amp-l { font: 600 0.82rem Cinzel, Georgia, serif; letter-spacing: 0.04em; }
#btn-home.amp.pulse svg { animation: amp-pulse 1.4s ease 3; }
@keyframes amp-pulse { 50% { filter: drop-shadow(0 0 10px rgba(255,210,110,1)); transform: scale(1.18); } }
#amp-pensa { position: fixed; left: 50%; bottom: 29%; transform: translateX(-50%); z-index: 25; pointer-events: none; max-width: min(560px, 86vw);
  padding: 0.55em 1.1em 0.6em; border-radius: 8px; background: rgba(20, 13, 6, 0.62); color: #fbf0d8; text-align: center;
  font: italic 500 1.32rem/1.35 'Cormorant Garamond', Georgia, serif; text-shadow: 0 1px 2px rgba(0,0,0,0.6);
  opacity: 0; transition: opacity 0.9s ease; }
#amp-pensa.on { opacity: 1; }
#amp-pensa::before { content: '⧗'; font-style: normal; color: #f0c060; margin-right: 0.45em; }
#amp-page { position: fixed; inset: 0; z-index: 45; display: grid; place-items: center; background: rgba(8, 5, 2, 0.6); backdrop-filter: blur(3px); padding: 1rem; }
#amp-page[hidden] { display: none; }
#amp-flash { position: fixed; inset: 0; z-index: 60; pointer-events: none; opacity: 0; transition: opacity 0.8s ease;
  background: radial-gradient(circle at 50% 55%, rgba(255,250,225,1) 0%, rgba(255,226,150,0.95) 35%, rgba(214,160,60,0.85) 75%, rgba(120,80,20,0.8) 100%); }
#amp-flash.on { opacity: 1; }
`;

// a ampulheta desenhada: duas ampolas de vidro numa armação de madeira, com a areia dourada em cima (ela sobe)
export const SVG = `<svg viewBox="0 0 22 30" aria-hidden="true"><rect x="2" y="1" width="18" height="3" rx="1" fill="#6a4524"/><rect x="2" y="26" width="18" height="3" rx="1" fill="#6a4524"/>
<path d="M5 4 C5 11 10 13 10 15 C10 17 5 19 5 26 H17 C17 19 12 17 12 15 C12 13 17 11 17 4 Z" fill="rgba(230,240,255,0.22)" stroke="rgba(255,240,210,0.8)" stroke-width="0.9"/>
<path d="M7 5 C7 9 10.2 11.5 11 13.2 C11.8 11.5 15 9 15 5 Z" fill="#f2c45a"/><path d="M10.6 14 L11.4 14 L11.2 24 L10.8 24 Z" fill="#f6d27a" opacity="0.85"/>
<path d="M7.5 25.5 C8.5 23.8 13.5 23.8 14.5 25.5 Z" fill="#e8b440" opacity="0.6"/></svg>`;

function injetarCSS() { if (document.getElementById('amp-css')) return; const style = document.createElement('style'); style.id = 'amp-css'; style.textContent = CSS; document.head.appendChild(style); }

// os pensamentos dele: uma frase curta na tela, como quem pensa alto (uma de cada vez, em fila). Também no museu.
let pensarUnico = null;
export function pensador() {
  if (pensarUnico) return pensarUnico; injetarCSS();
  const pensa = document.createElement('div'); pensa.id = 'amp-pensa'; document.body.appendChild(pensa);
  const fila = []; let ocupado = false;
  const proximo = () => {
    if (ocupado || !fila.length) return; ocupado = true; pensa.textContent = fila.shift(); pensa.classList.add('on');
    const dur = 4200 + pensa.textContent.length * 45;
    setTimeout(() => { pensa.classList.remove('on'); setTimeout(() => { ocupado = false; proximo(); }, 1100); }, dur);
  };
  pensarUnico = (t) => { fila.push(t); proximo(); };
  pensarUnico.livre = () => !ocupado && !fila.length; // (nada na tela nem na fila)
  return pensarUnico;
}

export function setupAmpulheta({ cidade, quests, player, final }) {
  const T = TEXTO[cidade]; if (!T) return { fim() {}, partir() {}, pensar() {} };
  const st = lerAmpulheta();
  const tem = () => lerAmpulheta().graos.includes(cidade);
  // com os cinco grãos (e o final ainda não visto), a ampulheta vira sozinha e o leva de volta ao museu (js/museu/final.js)
  const cinco = () => { const s = lerAmpulheta(); return s.graos.length >= 5 && s.final !== 'visto'; };
  const SOZINHA = 'A ampulheta está virando sozinha...';
  injetarCSS();

  // ---- o ícone no canto
  const home = document.getElementById('btn-home');
  const desenhar = () => {
    if (!home) return; const g = lerAmpulheta().graos;
    home.classList.add('amp'); home.dataset.amp = '1'; home.href = '#';
    home.title = 'Virar a ampulheta e partir para outra cidade (o progresso fica salvo)';
    home.innerHTML = `${SVG}<span class="amp-g">${CIDADES.map((c) => `<i class="${g.includes(c) ? 'on' : ''}"></i>`).join('')}</span><span class="amp-l">Partir</span>`;
  };
  desenhar();
  home?.addEventListener('click', (e) => { e.preventDefault(); partir(); });

  // ---- quem já tinha terminado a cidade antes da ampulheta existir ganha o grão
  if (final && quests?.isDone?.(final) && !st.graos.includes(cidade)) { st.graos.push(cidade); salvar(st); desenhar(); }

  // ---- os pensamentos
  const pensar = pensador();
  if (quests && typeof quests.complete === 'function') {
    const orig = quests.complete.bind(quests);
    quests.complete = (id, ...rest) => {
      const antes = quests.isDone(id); const r = orig(id, ...rest);
      if (!antes && quests.isDone(id)) {
        if (T.pensamentos[id]) setTimeout(() => pensar(T.pensamentos[id]), 1800);
        if (id === final) ganhar();
      }
      return r;
    };
  }

  // ---- o grão
  function ganhar() {
    const s = lerAmpulheta(); if (s.graos.includes(cidade)) return; s.graos.push(cidade); salvar(s); desenhar();
    home?.classList.remove('pulse'); void home?.offsetWidth; home?.classList.add('pulse');
  }

  // ---- as páginas do diário
  const page = document.createElement('div'); page.id = 'amp-page'; page.hidden = true; document.body.appendChild(page);
  const paginaPartida = () => {
    const n = lerAmpulheta().graos.length;
    return [...T.partida, linhaDoGrao(n)];
  };
  let escondidas = []; // (o menu de pausa ou a tela do fim, se a página abriu por cima deles: voltam ao ficar)
  const fechar = () => { page.hidden = true; for (const e of escondidas) e.hidden = false; escondidas = []; if (player && !escondidas.length) player.locked = false; };
  const virar = () => {
    let fl = document.getElementById('amp-flash'); if (!fl) { fl = document.createElement('div'); fl.id = 'amp-flash'; document.body.appendChild(fl); }
    requestAnimationFrame(() => fl.classList.add('on'));
    setTimeout(() => { location.href = cinco() ? 'museu.html?fim=1' : 'index.html#cidades'; }, 900);
  };
  function partir() {
    if (!page.hidden) return;
    const com = tem();
    const ps = com ? paginaPartida() : [`Ainda não vi o bastante ${T.de}. A ampulheta me leva, mas eu volto.`, 'O que já vi fica anotado.'];
    if (com && cinco()) ps.push(SOZINHA);
    page.innerHTML = `<div class="scroll diario-pagina"><div class="eyebrow">${com ? 'Última página ' + T.em : 'Diário do viajante'}</div>
      <h2>${com ? 'Hora de partir' : 'Virar a ampulheta?'}</h2>${ps.map((p) => `<p class="diario">${p}</p>`).join('')}
      <button class="gold-btn" data-a="virar">${com && cinco() ? 'Deixar a ampulheta me levar' : 'Virar a ampulheta'}</button><button class="ghost-btn" data-a="ficar">Ficar mais um pouco</button></div>`;
    page.hidden = false; if (player) { player.locked = true; player.keys?.clear?.(); }
    escondidas = []; for (const el of ['pause', 'ending']) { const e = document.getElementById(el); if (e && !e.hidden) { e.hidden = true; escondidas.push(e); } }
  }
  page.addEventListener('click', (e) => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'virar') virar(); if (a === 'ficar') fechar(); });
  addEventListener('keydown', (e) => { if (e.code === 'Ampulheta') partir(); else if (e.code === 'Escape' && !page.hidden) { e.stopImmediatePropagation(); fechar(); } }, true);

  // os outros caminhos de volta passam pela ampulheta: o menu de pausa, a tela do fim e o cartão de chegada
  for (const a of document.querySelectorAll('#pause a[href^="index.html"], #ending a[href^="index.html"]')) {
    a.textContent = a.closest('#ending') ? '⧗ Virar a ampulheta' : 'Virar a ampulheta (partir)';
    a.addEventListener('click', (e) => { e.preventDefault(); if (a.closest('#ending') && cinco()) virar(); else partir(); }); // (a última página da quinta cidade: ela leva direto)
  }
  { const back = document.querySelector('#intro a.back-link'); if (back) back.textContent = '← Virar a ampulheta e escolher outra cidade'; }

  // "Continuar explorando" fecha a tela do fim (Roma, Japão e Vila Rica não tinham quem fechasse)
  document.getElementById('btn-continue')?.addEventListener('click', () => { const en = document.getElementById('ending'); if (en) en.hidden = true; });

  // a tela do fim (a audiência): vira a última página dele na cidade
  function fim(numeros = '') {
    ganhar();
    const en = document.getElementById('ending'); if (!en) return;
    const eb = en.querySelector('.eyebrow'), h = en.querySelector('h2'), tx = document.getElementById('end-text');
    if (eb) eb.textContent = 'Última página ' + T.em;
    if (h) h.textContent = 'Um grão de areia dourada';
    if (tx) tx.innerHTML = paginaPartida().map((p) => `<span class="diario">${p}</span>`).join('') + (cinco() ? `<span class="diario">${SOZINHA}</span>` : '') + (numeros ? `<span class="numeros">${numeros}</span>` : '');
    if (cinco()) { // a quinta cidade: o botão de partir vira o de deixar a ampulheta levar; dá para ficar mais um pouco
      const a = en.querySelector('a[href^="index.html"]'), c = document.getElementById('btn-continue');
      if (c) { c.textContent = 'Ficar mais um pouco'; c.className = 'ghost-btn'; }
      if (a) { a.textContent = '⧗ Deixar a ampulheta me levar'; a.className = 'gold-btn'; if (c) c.before(a); }
    }
  }

  return { fim, partir, pensar, ganhar, tem };
}
