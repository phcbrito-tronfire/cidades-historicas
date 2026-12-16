// O que dá para fazer com as coisas (E): sentar num banco, ler uma inscrição, acender um fogo apagado, pegar o que
// alguém perdeu. Só um objeto por vez responde, o mais perto, com o contorno dourado e o aviso na tela. As conversas e
// as outras ações da cidade têm preferência: se o jogo já está mostrando um E, este módulo fica quieto.
import * as THREE from 'three';
import { groundAt, blocked, waterAt, terrainAt } from './collision.js';
import { createObjects } from './objetos.js';
import { fireTime, upgradeFlames, upgradeHandTorch } from './fogo.js';
import { QS } from './qualidade.js';
import { pensador } from './ampulheta.js';

const V3 = THREE.Vector3;
const MOVES = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'Space']);
const PASSER = /<kbd>E<\/kbd> Falar com (?:[oa] )?(?!organizador|guarda)[a-zà-ú][^<&·]*/;
const HELD = new Set(['KeyH', 'KeyP', 'KeyR', 'KeyF', 'KeyG', 'KeyB', 'KeyQ', 'KeyT', 'KeyM']); // (sentado, estas esperam)

// um lugar livre e plano perto do ponto pedido (a cidade é sempre a mesma, então a resposta também é)
export function freeSpot(x, z, r = 0.7, y0 = null) {
  const ok = (px, pz) => {
    const y = groundAt(px, pz, y0 ?? groundAt(px, pz, 1e4) ?? 0); if (waterAt(px, pz) > y - 0.05) return null;
    if (blocked(px, pz, y, r, 1.9)) return null;
    for (let a = 0; a < 6.28; a += 0.785) { const q = groundAt(px + Math.cos(a) * r, pz + Math.sin(a) * r, y); if (Math.abs(q - y) > 0.16) return null; }
    return y;
  };
  for (let d = 0; d <= 8; d += 0.5) for (let i = 0, n = d ? Math.ceil(d * 5) : 1; i < n; i++) {
    const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = ok(px, pz);
    if (y !== null) return { x: px, y, z: pz, moved: d };
  }
  return { x, y: groundAt(x, z, y0 ?? 1e4), z, moved: -1 };
}

// places: { benches: [{ x, z, ry, thought }], plaques: [{ id, x, z, ry, draw, title, era, text, foot, on? }], torches: [{ id, x, z, ry }] }
export function setupInteractions({ city, scene, player, ui, audio, sky, M, artifacts, state, places, glowMap }) {
  const objects = createObjects({ city, scene, M, sky, glowMap }), list = [], think = pensador(), api = { list, objects, seated: null, onLight: [], onRead: [], onTake: [] };
  if (QS.level !== 'minimo' && QS.level !== 'celular') { upgradeFlames(sky); upgradeHandTorch(player); }
  const yAt = (p) => p.y ?? terrainAt(p.x, p.z);
  const spot = (p, r) => (p.fixed ? { x: p.x, y: yAt(p), z: p.z, moved: 0 } : freeSpot(p.x, p.z, r, yAt(p) + 0.3));

  // ---- bancos
  for (const b of places.benches || []) {
    const s = spot(b, 0.95), o = objects.bench(s.x, s.y, s.z, b.ry);
    list.push({ kind: 'bench', pos: new V3(s.x, s.y, s.z), r: 1.7, txt: 'Sentar-se', mesh: o.mesh, moved: s.moved, fn: () => sit(o.seat, b) });
  }
  // ---- inscrições
  for (const p of places.plaques || []) {
    const s = spot(p, 0.8), c = p.draw?.(); let mesh = null;
    if (p.point) { /* a inscrição já faz parte do monumento */ } else if (p.on) objects.text(p.x, s.y, p.z, p.ry, c, ...p.on); else mesh = objects.plaque(s.x, s.y, s.z, p.ry, c, p.shape).mesh;
    list.push({ kind: 'plaque', id: p.id, pos: new V3(s.x + Math.sin(p.ry) * 0.7, s.y, s.z + Math.cos(p.ry) * 0.7), r: 1.9, txt: 'Ler a inscrição', mesh, moved: s.moved, fn: () => {
      state.set(`leu_${p.id}`); artifacts.showInfo({ tag: p.tag || 'Inscrição', name: p.title, era: p.era, story: p.text, foot: p.foot }); for (const f of api.onRead) f(p);
    } });
  }
  // ---- fogos apagados
  const fires = [];
  const ignite = (f, quiet) => {
    f.lit = true; f.fire.visible = true;
    sky.torches.push(f.fire.position.clone()); sky.flameSeed?.push(sky.torches.length * 1.7); // (à noite as luzes móveis do céu passam a contar com ela)
    if (!quiet) { state.set(`fogo_${f.id}`); audio.tone?.([190, 140], 0.5, 'triangle', 0.05); for (const fn of api.onLight) fn(f); }
  };
  for (const t of places.torches || []) {
    const s = spot(t, 0.6), o = objects.torch(s.x, s.y, s.z, t.ry || 0), f = { id: t.id, fire: o.fire, k: o.k, lit: false, pos: new V3(s.x, s.y, s.z), seed: fires.length * 2.3 };
    fires.push(f); if (state.has(`fogo_${t.id}`)) ignite(f, true);
    list.push({ kind: 'torch', id: t.id, pos: f.pos, r: 1.9, txt: 'Acender o fogo', mesh: o.mesh, moved: s.moved, off: () => f.lit, fn: () => ignite(f) });
  }
  api.fires = fires;
  // ---- coisas perdidas (as missões dizem quando aparecem)
  api.addItem = ({ id, kind, x, z, ry = 0, name, show, take }) => {
    const s = spot({ x, z }, 0.45), o = objects.item(kind, s.x, s.y, s.z, ry, (x, z) => groundAt(x, z, s.y));
    const it = { kind: 'item', id, pos: new V3(s.x, s.y, s.z), r: 1.8, txt: `Pegar ${name}`, mesh: o.mesh, body: o.body, moved: s.moved, off: () => !show(), fn: () => { take(); o.body.visible = false; o.mesh.visible = false; player.reach?.(); } };
    o.body.visible = show(); it.refresh = () => { o.body.visible = show(); };
    list.push(it); return it;
  };

  // ---- sentar
  const base = player.update.bind(player);
  player.update = (dt, t) => {
    const s = api.seated; if (!s) return base(dt, t);
    player.ride(dt, t, s.at, s.ry, 'sit', 0, null, s.ry);
    s.t += dt; if (s.t > 2.2 && !s.said) { s.said = true; if (s.b.thought && think.livre()) think(s.b.thought); }
  };
  const sit = (seat, b) => {
    if (player.locked || player.riding || player.swimming) return;
    api.seated = { at: new V3(seat.x, seat.y - 0.46, seat.z), ry: b.ry, b, t: 0, said: false };
    player.keys.clear(); player.locked = true; player.boardCam(0.14); player.camYawW = b.ry + Math.PI + 0.35; state.set('sentou');
  };
  const stand = () => {
    const s = api.seated; if (!s) return; api.seated = null;
    player.leaveCam(); player.locked = false; player.place(s.at.x + Math.sin(s.ry) * 0.75, s.at.z + Math.cos(s.ry) * 0.75, s.ry);
  };
  api.stand = stand;

  // ---- o aviso: entra na mesma linha dos avisos da cidade
  let best = null, shown = false;
  const basePrompt = ui.prompt.bind(ui);
  ui.prompt = (html) => {
    html = html || '';
    // quem só passa na rua ('o morador', 'a criança') não toma a tecla E de um objeto ao alcance; personagem com nome, sim
    if (best || api.seated) html = html.replace(PASSER, '').replace(/^(?: &nbsp;·&nbsp; | · )/, '');
    const txt = api.seated ? 'Levantar-se' : best && best.txt;
    shown = !!txt && !/<kbd>E<\/kbd>/.test(html);
    basePrompt(shown ? `<kbd>E</kbd> ${txt}${html ? ` &nbsp;·&nbsp; ${html}` : ''}` : html);
  };
  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !api.playing?.()) return;
    if (api.seated) { if (MOVES.has(e.code)) { stand(); e.stopImmediatePropagation(); e.preventDefault(); } else if (HELD.has(e.code)) e.stopImmediatePropagation(); return; }
    if (e.code !== 'KeyE' || !shown || !best) return;
    e.stopImmediatePropagation(); e.preventDefault(); best.fn();
  }, true);

  let wasAll = false;
  const free = () => !player.locked && !player.riding1 && !player.swimming && !player.climb;
  api.update = (dt, t, on) => {
    let b = null, bd = 1e9; const p = player.pos;
    if (on && !api.seated && free()) for (const o of list) {
      if (o.off?.()) continue; const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = dx * dx + dz * dz;
      if (d < o.r * o.r && d < bd && Math.abs(o.pos.y - p.y) < 1.6) { bd = d; b = o; }
    }
    if (b !== best) { if (best?.mesh) best.mesh.visible = false; best = b; }
    // alto contraste: o contorno aparece em tudo o que responde, até 25 m
    if (api.showAll !== wasAll || api.showAll) { wasAll = api.showAll; for (const o of list) if (o.mesh) o.mesh.visible = !!api.showAll && !o.off?.() && Math.abs(o.pos.x - p.x) < 25 && Math.abs(o.pos.z - p.z) < 25; }
    if (best?.mesh) { best.mesh.visible = shown || !!api.showAll; objects.outline.opacity = 0.55 + Math.sin(t * 3.4) * 0.25; }
    fireTime.value = t; objects.glowMat.opacity = 0.16 + 0.5 * (sky.torchI || 0); // (de dia o clarão quase não aparece)
    for (const f of fires) if (f.lit) { const k = f.k * (0.88 + Math.sin(t * 13 + f.seed) * 0.08 + Math.sin(t * 23 + f.seed * 2) * 0.06); f.fire.scale.set(f.k, k, f.k); }
  };
  return api;
}
