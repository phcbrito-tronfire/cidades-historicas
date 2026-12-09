// O final no Museu Nacional (docs/HISTORIA.md, seção 6; docs/PLANO-MUSEU.md, parte 5): museu.html?fim=1.
// Com os cinco grãos, a ampulheta o traz de volta à sala da vitrine vazia, já com a roupa de explorador. Ele passa
// pelas salas e escreve à mão a etiqueta de cada peça (o que aprendeu em cada cidade: os textos das páginas de
// partida, em js/comum/ampulheta.js), com uma lembrança curta da cidade; no saguão, senta na escada de frente para o
// Bendegó e escreve a última página. Fica salvo no navegador: final 'visto'.
import * as THREE from 'three';
import { pensador, marcarAmpulheta, lerAmpulheta } from '../comum/ampulheta.js';
import { injetarCSS, paginaDiario, clarear } from './prologo.js';
import { PY } from './terreno.js';

// as etiquetas, na letra dele (conferidas: o olho udjat era amuleto de proteção; o tetradracma de prata de Atenas
// trazia a coruja de Atena; Roma passava de um milhão de habitantes no século II, pelas estimativas mais aceitas;
// as gravuras em madeira do Fuji são do período Edo; nas lavras de Minas, quem garimpava era sobretudo gente escravizada)
const PECAS = {
  caco: { cidade: 'egito', etiqueta: 'Caco de barro pintado com o olho de Hórus, que protege quem o leva. Egito, tempo de Ramsés II, por volta de 1250 a.C.',
    lembra: 'Lembro do Nilo cheio de barcos, e do cheiro de pão perto do templo de Ptah.' },
  coruja: { cidade: 'atenas', etiqueta: 'Moeda de prata de Atenas, com a coruja de Atena, a deusa da cidade. Século V a.C.',
    lembra: 'Lembro de Sócrates na ágora, perguntando, e de ninguém conseguindo ir embora.' },
  afresco: { cidade: 'roma', etiqueta: 'Pintura da parede de uma casa romana, do tempo em que Roma tinha cerca de um milhão de habitantes. Século II.',
    lembra: 'Lembro da água chegando pelo aqueduto. E do barulho da arena, que eu preferia esquecer.' },
  fuji: { cidade: 'japao', etiqueta: 'O Fuji, a montanha sagrada, que os peregrinos subiam a pé. Gravura em madeira, Japão, período Edo.',
    lembra: 'Lembro dos peregrinos de branco subindo devagar, até onde as árvores acabam.' },
  bateia: { cidade: 'ouropreto', etiqueta: 'Bateia de madeira, Minas Gerais, século XVIII. Quem garimpava era, na maior parte, gente escravizada.',
    lembra: 'Lembro das mãos no córrego frio, girando a bateia o dia inteiro. Quase nunca eram as mãos de quem ficava com o ouro.' },
};
const ULTIMA = [
  'Voltei. O museu continua em ruínas, mas agora cinco vitrines sabem o que guardam.',
  'Não é muito. Mas é como se começa: alguém vê com os próprios olhos, escreve, e deixa para quem vier.',
  'A ampulheta está virando de novo sozinha. A areia sobe. Acho que ainda há lugares para ver.',
];
const CSS = `
#fin-etq { position: fixed; left: 50%; top: 13%; transform: translateX(-50%) rotate(-0.6deg); z-index: 24; pointer-events: none; width: min(430px, 84vw);
  padding: 0.75em 1.1em 0.8em; border-radius: 3px; color: #3a2410; background: linear-gradient(180deg, #f4ead0, #e6d6b0); box-shadow: 0 6px 22px rgba(0,0,0,0.5);
  font: italic 500 1.2rem/1.35 'Cormorant Garamond', Georgia, serif; opacity: 0; transition: opacity 0.6s ease; }
#fin-etq.on { opacity: 1; }
#fin-etq small { display: block; font: 600 0.7rem Cinzel, Georgia, serif; letter-spacing: 0.22em; text-transform: uppercase; color: #8a5a14; margin-bottom: 0.25em; font-style: normal; }
`;

// a etiqueta de papel, escrita à mão (fica por cima da antiga, em branco)
function etiquetaTex(texto) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d');
  x.fillStyle = '#efe3c4'; x.fillRect(0, 0, 320, 200);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(120,90,40,${Math.random() * 0.06})`; x.fillRect(Math.random() * 320, Math.random() * 200, 2, 2); }
  x.fillStyle = '#2e2014'; x.font = "italic 500 25px 'Cormorant Garamond', Georgia, serif";
  const palavras = texto.split(' '); let linha = '', y = 34;
  for (const w of palavras) { const t = linha ? linha + ' ' + w : w; if (x.measureText(t).width > 290) { x.fillText(linha, 14, y); y += 27; linha = w; } else linha = t; }
  if (linha) x.fillText(linha, 14, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function setupFinal({ scene, player, palacio, salas, ui }) {
  const pensar = pensador(); injetarCSS();
  { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  const P = palacio.pecas, graos = lerAmpulheta().graos;
  // o museu como ele deixou: o manequim sem a jaqueta e o chapéu, a vitrine da ampulheta vazia (ela está com ele)
  salas.roupa.visible = false; salas.amp.visible = false;
  player.setLook('explorer');

  const card = document.createElement('div'); card.id = 'fin-etq'; card.innerHTML = '<small>Etiqueta</small><div class="txt"></div>'; document.body.appendChild(card);
  const escuro = document.getElementById('pro-escuro') || Object.assign(document.createElement('div'), { id: 'pro-escuro' }); document.body.appendChild(escuro);
  const escritas = new Set(), avisos = new Set();
  const perto = (p, r) => p && (p.x - player.pos.x) ** 2 + (p.z - player.pos.z) ** 2 < r * r && Math.abs(p.y - player.pos.y) < 3;
  const RAIO = { caco: 1.8, coruja: 1.6, afresco: 2.2, fuji: 2.4, bateia: 1.9 };
  const tem = (id) => graos.includes(PECAS[id].cidade);
  const faltam = () => Object.keys(PECAS).filter((id) => tem(id) && !escritas.has(id));
  let job = null, sentado = null, cardDe = null;

  function escrever(id) {
    escritas.add(id); job = { tipo: 'escrever', t: 0 }; player.locked = true; player.keys?.clear?.(); player.speed = 0;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.11), new THREE.MeshStandardMaterial({ map: etiquetaTex(PECAS[id].etiqueta), roughness: 0.95 }));
    m.matrixAutoUpdate = false; m.matrix.copy(salas.etq[id]).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.003)); scene.add(m);
    mostrar(id, true);
    setTimeout(() => pensar(PECAS[id].lembra), 1400);
  }
  let pena = null; // (a etiqueta sendo escrita, letra por letra)
  function mostrar(id, escrevendo = false) {
    if (cardDe === id && !escrevendo) return; cardDe = id;
    const txt = card.querySelector('.txt'), s = PECAS[id].etiqueta; clearInterval(pena);
    if (escrevendo) { let i = 0; txt.textContent = ''; pena = setInterval(() => { i = Math.min(s.length, i + 2); txt.textContent = s.slice(0, i); if (i >= s.length) clearInterval(pena); }, 28); }
    else txt.textContent = s;
    card.classList.add('on');
  }
  function sentar() {
    job = { tipo: 'sentar', t: 0 }; player.locked = true; player.keys?.clear?.(); escuro.classList.add('on'); card.classList.remove('on');
  }
  const acao = () => {
    if (job || sentado) return null;
    for (const id of Object.keys(PECAS)) if (tem(id) && !escritas.has(id) && perto(P[id], RAIO[id])) return { id, txt: 'Escrever a etiqueta' };
    if (perto(palacio.bendego, 4.2) && !faltam().length) return { id: 'bendego', txt: 'Sentar e terminar o diário' };
    return null;
  };
  addEventListener('keydown', (e) => { if (e.code !== 'KeyE' || e.repeat) return; const a = acao(); if (!a) return; if (a.id === 'bendego') sentar(); else escrever(a.id); });

  // o degrau da escada de mármore, de frente para o Bendegó (o terceiro, a 45 cm do chão do saguão)
  const B = palacio.bendego, banco = { x: B.x - 0.6, z: B.z + 3.85, y: PY + 0.6 + 0.45 };
  const fBanco = Math.atan2(B.x - banco.x, B.z - banco.z);

  return {
    get busy() { return !!job || !!sentado; },
    // sentado, quem mexe no corpo é o final (como o banco do teatro de Vila Rica)
    controla(dt, t) { if (!sentado) return false; player.ride(dt, t, new THREE.Vector3(banco.x, banco.y - 0.46, banco.z), fBanco, 'sit', 0, null, fBanco); return true; },
    update(dt, t, started) {
      if (!started) return;
      const a = acao();
      ui.prompt(a ? `<kbd>E</kbd> ${a.txt}` : '');
      // a etiqueta escrita aparece na tela enquanto ele está perto da peça
      let junto = null; for (const id of escritas) if (perto(P[id], RAIO[id] + 0.6)) junto = id;
      if (junto) mostrar(junto); else if (cardDe && !job) { card.classList.remove('on'); cardDe = null; }
      if (perto(B, 4.2) && faltam().length && !avisos.has('bendego') && pensar.livre()) { avisos.add('bendego'); pensar('Ainda faltam etiquetas. Depois eu sento aqui.'); }
      if (!job) return;
      job.t += dt; const k = job.t;
      if (job.tipo === 'escrever') { if (k > 1.7) { player.locked = false; job = null; } return; }
      // sentar: a tela escurece, ele aparece sentado no degrau, a tela volta; um tempo olhando a pedra; a última página
      if (k > 0.5 && !job.sentou) { job.sentou = true; sentado = true; player.boardCam(0.25); player.camTargetDist = player.camDist = 3.0; player.camYawW = fBanco + Math.PI - 0.6; } // (a câmera atrás e de lado, do alto da escada: ele, a pedra e a porta aberta)
      if (k > 0.9) escuro.classList.remove('on');
      if (k > 5.5 && !job.pagina) {
        job.pagina = true; marcarAmpulheta({ final: 'visto' }); ui.prompt('');
        paginaDiario('Última página <small>(por enquanto)</small>', ULTIMA, 'Voltar às cinco visões', () => clarear('index.html#cidades'));
      }
    },
  };
}
