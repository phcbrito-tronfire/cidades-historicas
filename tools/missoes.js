// Teste automático de jogo: anda, interage e conclui as missões pelas entradas de verdade (teclas e botões da conversa) e
// confere se os objetivos mudaram. No console da página da cidade, com o servidor local ligado (node serve.js):
//   const T = await import('./tools/missoes.js'); console.log(await T.run())            // tudo, com a primeira escolha
//   await T.run({ choice: 1 })                                                          // com a segunda escolha das conversas
// Começa do zero nas missões da cidade e, no fim, devolve as escolhas que estavam guardadas. Para rodar sem abrir o
// navegador, nas cinco cidades: node tools/missoes.mjs
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (q) => document.querySelector(q), shown = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
async function press(code, ms = 50) { for (const type of ['keydown', 'keyup']) { (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key: code.replace(/^(Key|Digit)/, '').toLowerCase(), bubbles: true, cancelable: true })); await wait(ms); } }
async function hold(code, ms) { document.body.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); await wait(ms); document.body.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); }
async function until(fn, ms = 6000) { const end = performance.now() + ms; while (performance.now() < end) { const v = fn(); if (v) return v; await wait(60); } return null; }
async function closeCards() { for (let i = 0; i < 5; i++) { const b = [...document.querySelectorAll('button')].find((b) => /^(continuar|guardar|fechar)/i.test(b.textContent.trim()) && shown(b) && !b.closest('#pause') && !b.closest('#dialog')); if (!b) return; b.click(); await wait(200); } }

const buttons = () => [...document.querySelectorAll('#d-options button')], label = (b) => b.textContent.replace(/^\d+\./, '').trim(), talking = () => !$('#dialog').hidden;
async function options() { for (let i = 0; i < 200 && !buttons().length && talking(); i++) await press('Space', 12); return buttons(); }
async function leave() { for (let i = 0; i < 30 && talking(); i++) { await options(); await press('Escape', 20); await wait(60); } }
async function choose(text) { const b = (await options()).find((x) => label(x) === text); if (!b) return false; b.click(); await wait(60); return true; }
// passa as páginas até voltar ao menu da conversa; onde houver escolha, usa a pedida
async function through(choice) { for (let i = 0; i < 14 && talking(); i++) { const b = await options(); if (!b.length || b.some((x) => /Até logo/.test(x.textContent))) return; (b.length > 1 ? b[Math.min(choice, b.length - 1)] : b[0]).click(); await wait(60); } }

export async function run({ choice = 0, log = () => {} } = {}) {
  const g = window.__game, P = g.player, X = g.extras, M = X?.missions, I = X?.interactions, S = X?.state, out = [];
  const ok = (name, v) => { out.push({ name, ok: !!v }); log(`${v ? 'ok    ' : 'FALHOU'} ${name}`); return !!v; };
  if (!M) return { city: location.pathname, total: 0, failed: [], note: 'cidade sem missões' };
  const saved = S.all(); S.reset(); M.refresh?.(); await closeCards();

  // ---- andar
  const a = P.pos.clone(); await hold('ArrowUp', 900); ok('andar para a frente', Math.hypot(P.pos.x - a.x, P.pos.z - a.z) > 0.8);
  const yaw = P.camYawW; await wait(100); ok('posição válida', Number.isFinite(P.pos.x + P.pos.y + P.pos.z) && Number.isFinite(yaw));

  const people = () => g.actors?.key || g.dias.key, goTo = async (x, z, f) => { g.tp(x, z, f); await wait(450); await closeCards(); };
  const talkTo = async (id) => {
    const k = people().find((n) => n.def.id === id); if (!k) return false;
    for (let t = 0; t < 5; t++) {
      const f = (k.ry ?? 0) + t * 0.9, r = 1.2 + t * 0.25; await goTo(k.pos.x + Math.sin(f) * r, k.pos.z + Math.cos(f) * r, f + Math.PI); P.pos.y = Math.max(P.pos.y, k.pos.y); await wait(200);
      await press('KeyE'); if (await until(talking, 700)) { if ($('#d-name').textContent === k.def.name) return true; await leave(); }
    }
    return false;
  };
  const use = async (o) => { await goTo(o.pos.x + 0.9, o.pos.z, -Math.PI / 2); await press('KeyE'); await wait(250); };

  for (const m of M.missions) {
    const T = (s) => `${m.id}: ${s}`;
    if (!ok(T(`falar com ${m.giver}`), await talkTo(m.giver))) continue;
    ok(T('fazer a pergunta'), await choose(m.ask)); for (let i = 0; i < 8 && (await options()).length === 1; i++) { buttons()[0].click(); await wait(60); }
    ok(T('aceitar'), await choose(m.yes)); await through(choice); await leave(); ok(T('entrou no diário'), M.isActive(m));
    for (const s of m.steps) {
      if (s.find) await use(I.list.find((i) => i.id === `${m.id}_${s.id}`));
      if (s.talk && ok(T(`falar com ${s.talk}`), await talkTo(s.talk))) { await choose(s.label); await through(choice); await leave(); }
      for (const id of s.light || []) await use(I.list.find((i) => i.kind === 'torch' && i.id === id));
      ok(T(`passo ${s.id}`), s.light ? s.light.every((i) => S.has(`fogo_${i}`)) : S.has(`${m.id}_${s.id}`));
    }
    if (ok(T(`voltar a ${m.end.who}`), M.isReady(m) && await talkTo(m.end.who))) { await choose(m.end.label); await through(choice); await leave(); }
    ok(T('concluída'), M.isDone(m));
  }

  // ---- sentar, levantar e ler
  const bench = I.list.find((i) => i.kind === 'bench'), plaque = I.list.find((i) => i.kind === 'plaque');
  await use(bench); ok('sentar no banco', I.seated); await press('KeyE'); await wait(300); ok('levantar', !I.seated && !P.locked);
  await goTo(plaque.pos.x, plaque.pos.z, 0); await press('KeyE'); await wait(300); ok('ler a inscrição', shown($('#art-card'))); await closeCards();
  ok('diário mostra todas as missões feitas', new RegExp(`${M.missions.length} de ${M.missions.length}`).test($('#j-list li.side-head')?.textContent || ''));
  // ---- desempenho: nada de erro nem quadro travado
  const R = g.renderer.info; let frames = 0, live = true; const tick = () => { frames++; if (live) requestAnimationFrame(tick); }; // (o quadro inteiro: sombra, cena, oclusão e efeitos)
  R.autoReset = false; R.reset(); requestAnimationFrame(tick); await wait(800); live = false; const calls = Math.round(R.render.calls / Math.max(1, frames)), triangles = Math.round(R.render.triangles / Math.max(1, frames)); R.autoReset = true;
  ok('desenhos por quadro dentro do esperado (< 4000)', calls > 5 && calls < 4000);

  const choices = S.all(); S.reset(); for (const f of saved) S.set(f); M.refresh?.();
  return { city: location.pathname.replace(/^.*\/|\.html$/g, ''), total: out.length, failed: out.filter((r) => !r.ok).map((r) => r.name), choices, calls, triangles, textures: R.memory.textures, geometries: R.memory.geometries };
}
