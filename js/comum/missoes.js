// As missões secundárias: pedidos de gente da cidade, com escolhas que ficam guardadas (estado.js) e mudam o que as
// pessoas dizem depois. Não contam para a audiência final: são um extra. Cada cidade traz as suas em
// js/<cidade>/secundarias.js; aqui fica só o motor.
//
// Uma missão: { id, title, giver, ask, intro[], yes, yesSay, no, noSay, steps[], end: { who, label, text, say[], choices }, diary }
// Um passo:   { id, text, after?, find: { kind, x, z, name, thought } }   achar e pegar um objeto
//             { id, text, after?, talk: 'npc', label, say[], choices }    falar com alguém
//             { id, text, after?, light: ['fogo1', ...] }                 acender fogos
// Uma escolha: { label, flag, say[], if? }. Textos podem ser funções do estado: (s) => [...].
// greets: [{ who, flag, text }] — o que a pessoa diz primeiro quando a bandeira está ligada.
import { pensador } from './ampulheta.js';

export function setupMissions({ city, data, state, ui, audio, player, quests, interactions, actorsOf }) {
  const { missions = [], greets = [] } = data, think = pensador(), api = { missions, listeners: [], hold: null };
  const emit = (type, m, extra) => { for (const f of api.listeners) f(type, m, extra); };
  const F = (m, x) => `${m.id}_${x}`;
  const on = (m) => state.has(F(m, 'aceita')) && !state.has(F(m, 'feita'));
  const lit = (id) => state.has(`fogo_${id}`);
  const done = (m, s) => (s.light ? s.light.every(lit) : state.has(F(m, s.id)));
  const open = (m, s) => !done(m, s) && (!s.after || done(m, m.steps.find((q) => q.id === s.after)));
  const ready = (m) => on(m) && m.steps.every((s) => done(m, s));
  const val = (v) => (typeof v === 'function' ? v(state) : v) || [];
  const nameOf = (id) => actorsOf().find((k) => k.def?.id === id)?.def.name || id;

  const redraw = () => ui.renderObjectives(quests);
  const stepDone = (m, s) => { emit('step', m, s); redraw(); audio.pickup?.(); if (ready(m)) ui.toast(`${m.title}: ${m.end.text}`, 'quest', 5200); };

  // ---- conversa: páginas em sequência e, no fim, o que vier
  const pages = (list, then, i = 0) => { const l = val(list), last = i >= l.length - 1; ui.say(l[i], [{ label: last ? then.label || 'Continuar...' : 'Continuar...', cb: () => (last ? then.cb() : pages(l, then, i + 1)) }]); };
  // o texto e, se houver, a escolha (que liga a bandeira e tem a sua própria resposta)
  const tell = (say, choices, finish) => {
    const l = val(say), ch = val(choices).filter((c) => !c.if || c.if(state));
    if (!ch.length) return pages(l, { label: 'Voltar às perguntas', cb: finish });
    const ask = (i) => ui.say(l[i], i < l.length - 1 ? [{ label: 'Continuar...', cb: () => ask(i + 1) }]
      : ch.map((c) => ({ label: c.label, special: true, cb: () => { if (c.flag) state.set(c.flag); finish(true); pages(c.say, { label: 'Voltar às perguntas', cb: finish }); } })));
    ask(0);
  };
  // finish(true) grava na hora (se fechar a conversa no meio da resposta, a escolha já valeu); finish() volta ao menu
  const finisher = (act, back) => { let did = false; return (early) => { if (!did) { did = true; act(); } if (early !== true) back(); }; };

  api.options = (def, back) => {
    const out = [];
    for (const m of missions) {
      if (m.giver === def.id && !state.has(F(m, 'aceita'))) out.push({ label: state.has(F(m, 'recusada')) ? m.again || m.ask : m.ask, special: true, cb: () => {
        const l = val(m.intro), ask = (i) => ui.say(l[i], i < l.length - 1 ? [{ label: 'Continuar...', cb: () => ask(i + 1) }] : [
          { label: m.yes, special: true, cb: () => { state.set(F(m, 'aceita')); state.set(F(m, 'recusada'), false); refresh(); emit('start', m); redraw(); audio.pickup?.(); pages(m.yesSay, { label: 'Voltar às perguntas', cb: back }); } },
          { label: m.no, cb: () => { state.set(F(m, 'recusada')); pages(m.noSay, { label: 'Voltar às perguntas', cb: back }); } }]);
        ask(0);
      } });
      if (!on(m)) continue;
      for (const s of m.steps) if (s.talk === def.id && open(m, s)) out.push({ label: s.label, special: true, cb: () => tell(s.say, s.choices, finisher(() => { state.set(F(m, s.id)); stepDone(m, s); }, back)) });
      if (ready(m) && m.end.who === def.id) out.push({ label: m.end.label, special: true, cb: () => tell(m.end.say, m.end.choices, finisher(() => complete(m), back)) });
    }
    return out;
  };
  const complete = (m) => {
    if (state.has(F(m, 'feita'))) return; state.set(F(m, 'feita'));
    audio.chime(); ui.toast(`Missão secundária concluída: ${m.title}`, 'quest', 5200); emit('done', m); redraw();
    const d = val(m.diary); if (d.length) setTimeout(() => think(Array.isArray(d) ? d[0] : d), 1800);
  };
  api.greet = (def, text) => { const g = greets.filter((q) => q.who === def.id && state.has(q.flag) && (!q.not || !state.has(q.not))); return g.length ? g[g.length - 1].text : text; };

  // ---- objetos perdidos e fogos
  const items = [];
  for (const m of missions) for (const s of m.steps) if (s.find) items.push(interactions.addItem({ id: F(m, s.id), ...s.find, show: () => on(m) && open(m, s), take: () => { state.set(F(m, s.id)); if (s.find.thought) think(s.find.thought); stepDone(m, s); } }));
  const refresh = () => { for (const i of items) i.refresh(); };
  interactions.onLight.push((f) => { for (const m of missions) if (on(m)) for (const s of m.steps) if (s.light?.includes(f.id)) { const n = s.light.filter(lit).length; if (n === s.light.length) stepDone(m, s); else { ui.toast(`Fogo aceso (${n} de ${s.light.length})`); redraw(); } } });

  // ---- para a bússola e o marcador: o passo aberto mais perto de cada missão; e quem tem um pedido, quando está por perto
  const at = (id) => { const k = actorsOf().find((q) => q.def?.id === id); return k && !k.rig?.root.userData.off ? k.pos : null; };
  api.source = () => {
    const out = [], p = player.pos;
    for (const m of missions) {
      if (state.has(F(m, 'feita'))) continue;
      if (!on(m)) { const q = at(m.giver); if (q && !state.has(F(m, 'recusada')) && Math.hypot(q.x - p.x, q.z - p.z) < 140) out.push({ id: F(m, 'pedido'), side: true, text: `${nameOf(m.giver)} precisa de ajuda`, x: q.x, y: q.y, z: q.z }); continue; }
      if (ready(m)) { const q = at(m.end.who); if (q) out.push({ id: F(m, 'fim'), side: true, text: m.end.text, x: q.x, y: q.y, z: q.z }); continue; }
      for (const s of m.steps) {
        if (!open(m, s)) continue; let q = null, text = s.text;
        if (s.find) q = items.find((i) => i.id === F(m, s.id))?.pos;
        if (s.talk) q = at(s.talk);
        if (s.light) { const f = interactions.fires.filter((e) => s.light.includes(e.id) && !e.lit).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p))[0]; q = f?.pos; text = `${s.text} (${s.light.filter(lit).length} de ${s.light.length})`; }
        if (q) out.push({ id: F(m, s.id), side: true, text, x: q.x, y: q.y, z: q.z });
      }
    }
    return out;
  };

  // ---- no diário do canto, embaixo dos objetivos
  const baseRender = ui.renderObjectives.bind(ui);
  ui.renderObjectives = (q) => {
    baseRender(q); const ul = document.getElementById('j-list'); if (!ul) return;
    const active = missions.filter(on), n = missions.filter((m) => state.has(F(m, 'feita'))).length;
    if (!active.length && !n) return;
    const li = (text, cls) => { const e = document.createElement('li'); e.className = cls; e.textContent = text; ul.appendChild(e); };
    li(`Missões da cidade — ${n} de ${missions.length}`, 'side-head');
    for (const m of active) { if (ready(m)) li(m.end.text, 'side'); else for (const s of m.steps) if (open(m, s)) li(s.light ? `${s.text} (${s.light.filter(lit).length} de ${s.light.length})` : s.text, 'side'); }
  };
  const baseReset = quests.reset.bind(quests); quests.reset = (...a) => { state.reset(); return baseReset(...a); };
  refresh(); redraw();
  Object.assign(api, { isActive: on, isReady: ready, isDone: (m) => state.has(F(m, 'feita')), complete, city });
  return api;
}
