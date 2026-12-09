// O prólogo jogável no Museu Nacional (docs/HISTORIA.md, seção 2; docs/PLANO-MUSEU.md, parte 4).
// O viajante chega pela alameda com a roupa do futuro; perto de cada lugar marcante, um pensamento dele (os mesmos
// do roteiro aprovado); na sala das expedições ele veste o chapéu e a jaqueta do manequim (a tela escurece um instante);
// na última sala ele pega a ampulheta: a coluna de luz dourada (a mesma da viagem rápida) sobe em volta dele, a tela
// clareia e vem a primeira página do diário. "Ver as cinco visões" leva às cidades.
// Fica salvo no navegador (a mesma chave da ampulheta): prologo 'visto' e a primeira página lida.
import * as THREE from 'three';
import { pensador, marcarAmpulheta, SVG } from '../comum/ampulheta.js';
import { glowTexture, beamTexture } from '../comum/viagem.js';

const PENSA = {
  chegada: 'Dizem que aqui moraram imperadores. Hoje mora o mato.',
  placa: 'Então esta casa já tinha perdido a memória uma vez. Reconstruíram. Depois veio o apagão, e não sobrou ninguém para reconstruir de novo.',
  bendego: 'A pedra que caiu do céu. Não queima, não apaga. É a única coisa aqui que ainda sabe o que é.',
  caco: 'Um olho pintado. Alguém pintou isso para alguém ver. Quem?',
  coruja: 'Uma coruja numa moeda. Comprava-se o quê com uma coruja?',
  afresco: 'Parede vermelha. Alguém morou dentro desta cor.',
  fuji: 'Uma montanha de neve, desenhada com cuidado. Alguém amava essa montanha.',
  bateia: 'Uma bacia de madeira e um grão de ouro. Não sei o que uma coisa tem a ver com a outra.',
  manequim: 'Gente que saía para ver com os próprios olhos e voltava para contar. Era isso que eles faziam.',
  ampulheta: 'Areia que cai para cima. Isso não é de nenhum tempo que eu conheça.',
};
// (o mesmo texto da primeira página na página inicial, js/home.js)
const PRIMEIRA = [
  'Não sei se alguém vai ler isto. No meu tempo, quase ninguém lê mais nada; não sobrou o que ler.',
  'Tudo o que se sabia estava guardado em arquivos que se apagaram de uma vez, num único inverno. Sobraram ruínas, nomes soltos e objetos que ninguém sabe explicar.',
  'Achei uma ampulheta numa vitrine do museu velho do Rio. A areia dela sobe em vez de cair. Quando encostei a mão, o chão sumiu, e por um instante vi cinco lugares ao mesmo tempo: um rio largo com pirâmides, um morro com um templo branco, uma arena de pedra cheia de gente, uma montanha de neve sobre um lago, e ladeiras de pedra entre igrejas.',
  'São os lugares das peças sem legenda do museu. Acho que a ampulheta quer que eu vá ver.',
  'Vou anotar tudo. Se um dia eu voltar, alguém vai precisar saber.',
];

const CSS = `
#pro-escuro { position: fixed; inset: 0; z-index: 40; pointer-events: none; background: #000; opacity: 0; transition: opacity 0.45s ease; }
#pro-escuro.on { opacity: 1; }
#amp-page.primeira { background: radial-gradient(circle at 50% 30%, rgba(60, 40, 12, 0.9), rgba(4, 3, 2, 0.97) 70%); }
#amp-page.primeira .diario { font-size: 1.14rem; margin: 0.45em 0; }
#amp-page.primeira h2 { margin: 0.1em 0 0.3em; }
@media (max-height: 520px) { /* (celular deitado: a página inteira cabe, com o botão) */
  #amp-page.primeira { padding: 0.4rem; }
  #amp-page.primeira .scroll { padding: 0.9rem 1.6rem; max-height: 96vh; }
  #amp-page.primeira .diario { font-size: 0.98rem; margin: 0.25em 0; line-height: 1.3; }
  #amp-page.primeira h2 { font-size: 1.35rem; margin: 0 0 0.2em; }
  #amp-page.primeira .eyebrow { display: none; }
  #amp-page .pro-amp { width: 20px; height: 27px; margin-bottom: 0.1rem; }
  #amp-page.primeira .gold-btn { padding: 0.55em 1em; margin-top: 0.4em; }
}
#amp-page .pro-amp { display: block; width: 34px; height: 46px; margin: 0 auto 0.3rem; filter: drop-shadow(0 0 14px rgba(255, 200, 90, 0.95)); animation: pro-amp 2.6s ease-in-out infinite; }
@keyframes pro-amp { 50% { filter: drop-shadow(0 0 24px rgba(255, 215, 120, 1)); } }
`;

export function injetarCSS() { if (document.getElementById('pro-css')) return; const st = document.createElement('style'); st.id = 'pro-css'; st.textContent = CSS; document.head.appendChild(st); }
// uma página do diário em tela cheia, sobre o escuro, com a ampulheta brilhando em cima (a primeira e a última)
export function paginaDiario(titulo, ps, botao, aoClicar) {
  injetarCSS();
  let page = document.getElementById('amp-page'); if (!page) { page = document.createElement('div'); page.id = 'amp-page'; document.body.appendChild(page); }
  page.className = 'primeira';
  page.innerHTML = `<div class="scroll diario-pagina">${SVG.replace('<svg ', '<svg class="pro-amp" ')}<div class="eyebrow">Diário do viajante</div><h2>${titulo}</h2>
    ${ps.map((p) => `<p class="diario">${p}</p>`).join('')}<button class="gold-btn" data-a="seguir">${botao}</button></div>`;
  page.hidden = false;
  page.querySelector('[data-a=seguir]').addEventListener('click', aoClicar);
}
// o clarão dourado (o mesmo da ampulheta nas cidades) e a ida a outra página
export function clarear(destino) { let fl = document.getElementById('amp-flash'); if (!fl) { fl = document.createElement('div'); fl.id = 'amp-flash'; document.body.appendChild(fl); } requestAnimationFrame(() => fl.classList.add('on')); if (destino) setTimeout(() => { location.href = destino; }, 900); }

export function setupPrologo({ scene, player, palacio, salas, ui }) {
  const pensar = pensador();
  injetarCSS();
  const P = palacio.pecas;
  const ALVOS = [['placa', palacio.placa, 3.4], ['bendego', palacio.bendego, 5], ['caco', P.caco, 1.8], ['coruja', P.coruja, 1.5],
    ['afresco', P.afresco, 2.2], ['fuji', P.fuji, 2.4], ['bateia', P.bateia, 1.9], ['manequim', P.manequim, 2.6], ['ampulheta', P.ampulheta, 2.6]];
  const vistos = new Set();
  const perto = (p, r) => p && (p.x - player.pos.x) ** 2 + (p.z - player.pos.z) ** 2 < r * r && Math.abs(p.y - player.pos.y) < 3;
  let vestido = false, pegou = false, job = null, tChegada = 2.5;

  const escuro = document.createElement('div'); escuro.id = 'pro-escuro'; document.body.appendChild(escuro);

  // ---- a coluna de luz (a mesma da viagem rápida, js/comum/viagem.js): o cilindro aditivo, o anel no chão e as faíscas
  const fx = new THREE.Group(); fx.visible = false; scene.add(fx);
  const beamTex = beamTexture();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 6, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  beam.position.y = 3; fx.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.4, 40), new THREE.MeshBasicMaterial({ map: glowTexture(), color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; fx.add(ring);
  const N = 90, pos = new Float32Array(N * 3), seed = Array.from({ length: N }, (_, i) => ({ a: (i / N) * Math.PI * 2 * 3.7, r: 0.4 + ((i * 37) % 10) / 14, s: 0.6 + ((i * 53) % 10) / 12, y0: ((i * 29) % 100) / 100 }));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sparks = new THREE.Points(pg, new THREE.PointsMaterial({ map: glowTexture(), color: 0xffe2a0, size: 0.32, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sparks.frustumCulled = false; fx.add(sparks);
  fx.traverse((o) => { o.renderOrder = 3; o.layers.set(1); });
  const luz = (k, t, dt) => {
    beam.material.opacity = 0.75 * k; beam.scale.set(1 - 0.45 * k, 0.6 + 0.4 * k, 1 - 0.45 * k); beamTex.offset.x += dt * 0.6;
    ring.material.opacity = 0.9 * k; ring.scale.setScalar(0.6 + k * 0.6); sparks.material.opacity = Math.min(1, k * 1.4);
    for (let i = 0; i < N; i++) { const q = seed[i], up = (q.y0 + t * q.s * 0.7) % 1, a = q.a + t * (2 + q.s), r = q.r * (1 - up * 0.5) * (0.7 + 0.3 * k); pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = up * 5.5; pos[i * 3 + 2] = Math.sin(a) * r; }
    pg.attributes.position.needsUpdate = true;
  };

  const travar = () => { player.locked = true; player.keys?.clear?.(); player.speed = 0; };
  const acao = () => {
    if (job) return null;
    if (!vestido && perto(P.manequim, 1.9)) return 'vestir';
    if (!pegou && perto(P.ampulheta, 1.6)) return 'pegar';
    return null;
  };
  function vestir() { vestido = true; job = { tipo: 'vestir', t: 0 }; travar(); escuro.classList.add('on'); }
  function pegar() {
    pegou = true; job = { tipo: 'pegar', t: 0 }; travar(); salas.amp.userData.pega = true;
    const a = P.ampulheta; player.facing = Math.atan2(a.x - player.pos.x, a.z - player.pos.z);
    fx.position.copy(player.pos); fx.visible = true;
  }
  addEventListener('keydown', (e) => { if (e.code !== 'KeyE' || e.repeat) return; const a = acao(); if (a === 'vestir') vestir(); else if (a === 'pegar') pegar(); });

  // ---- a primeira página, sobre o escuro, com a ampulheta brilhando
  function primeiraPagina() {
    marcarAmpulheta({ primeira: true, prologo: 'visto' });
    paginaDiario('Primeira página', PRIMEIRA, 'Ver as cinco visões', () => clarear('index.html#cidades'));
  }

  return {
    get busy() { return !!job; },
    update(dt, t, started) {
      if (!started) return;
      if (tChegada > 0) { tChegada -= dt; if (tChegada <= 0) pensar(PENSA.chegada); }
      // (um pensamento por vez, e só quando nada está na tela: assim ele fala do que está na frente dele, não do que ficou para trás)
      if (pensar.livre()) for (const [id, p, r] of ALVOS) if (!vistos.has(id) && perto(p, r)) { vistos.add(id); pensar(PENSA[id]); break; }
      const a = acao();
      ui.prompt(a === 'vestir' ? '<kbd>E</kbd> Vestir o chapéu e a jaqueta' : a === 'pegar' ? '<kbd>E</kbd> Pegar a ampulheta' : '');
      if (!job) return;
      job.t += dt; const k = job.t;
      if (job.tipo === 'vestir') { // a tela escurece, ele troca de roupa (o manequim fica só com o busto de linho), a tela volta
        if (k > 0.5 && !job.trocou) { job.trocou = true; player.setLook('explorer'); salas.roupa.visible = false; }
        if (k > 0.75 && escuro.classList.contains('on')) escuro.classList.remove('on');
        if (k > 1.2) { player.locked = false; job = null; }
        return;
      }
      // pegar: a ampulheta sobe um pouco dentro da vitrine e acende, a luz cresce em volta dele, a tela clareia
      const s = Math.min(1, k / 1.4), amp = salas.amp;
      amp.position.y = P.ampulheta.y - 0.21 + 0.12 * s * s;
      salas.brilho.material.opacity = 0.35 + 0.6 * s; salas.brilho.scale.setScalar(0.9 + 2.6 * s); salas.luz.intensity = 1.2 + 6 * s;
      luz(Math.min(1, k / 1.2), k, dt);
      if (k > 1.25 && !job.flash) { job.flash = true; let fl = document.getElementById('amp-flash'); if (!fl) { fl = document.createElement('div'); fl.id = 'amp-flash'; document.body.appendChild(fl); } requestAnimationFrame(() => fl.classList.add('on')); }
      if (k > 2.3 && !job.pagina) { job.pagina = true; amp.visible = false; fx.visible = false; ui.prompt(''); primeiraPagina(); setTimeout(() => document.getElementById('amp-flash')?.classList.remove('on'), 150); }
    },
  };
}
