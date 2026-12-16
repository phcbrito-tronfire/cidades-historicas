// Orientação: qual é o objetivo da vez e onde ele fica. Completa o minimapa e o mapa grande, que já existiam:
//  - uma faixa no alto com a seta (relativa à câmera), o nome do objetivo e a distância;
//  - no mundo, uma coluna de luz azulada no lugar do objetivo, que some quando se chega perto (as douradas são dos
//    artefatos);
//  - o círculo do canto pode ser o minimapa, uma bússola ou nada (clique nele ou tecla Z);
//  - a tecla N troca o objetivo seguido, do mais perto para o mais longe.
import * as THREE from 'three';
import { terrainAt } from './collision.js';
import { OPT, onOption, cycleOption } from './opcoes.js';

const $ = (s) => document.querySelector(s);
const meters = (d) => (d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${d < 100 ? Math.round(d) : Math.round(d / 10) * 10} m`);

// sources: funções que devolvem [{ id, text, x, z, y?, side? }] dos objetivos em aberto com lugar conhecido
export function setupNavigation({ scene, camera, player, ui, sources }) {
  // ---- o marcador no mundo
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(64, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const u = Math.abs(i / 31.5 - 1), v = j / 127, a = v ** 1.6 * (0.55 + 0.45 * Math.cos(i * 1.2) ** 2) * (1 - u * 0.2), k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping;
  const colM = new THREE.MeshBasicMaterial({ map: t, color: 0x86cfe6, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  const gemM = new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const beacon = new THREE.Group(); beacon.name = 'marcador-objetivo'; beacon.userData.noScan = true;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), colM), gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0).scale(1, 1.5, 1), gemM);
  for (const m of [col, gem]) { m.layers.set(1); m.frustumCulled = false; m.renderOrder = 5; beacon.add(m); }
  scene.add(beacon);

  // ---- a faixa no alto
  const bar = document.createElement('div'); bar.id = 'guia'; bar.hidden = true;
  const arrow = document.createElement('i'), label = document.createElement('span'), dist = document.createElement('b'); bar.append(arrow, label, dist); $('#hud').append(bar);

  // ---- qual objetivo
  let tracked = null, target = null, list = [], listT = 0, alpha = 0;
  const refresh = () => {
    list = sources.flatMap((f) => f() || []).filter((o) => Number.isFinite(o.x) && Number.isFinite(o.z));
    const was = target?.id; target = list.find((o) => o.id === tracked) || list[0] || null;
    if (target && target.id !== was) alpha = 0; // (o marcador aparece aos poucos no lugar novo)
  };
  const next = () => {
    refresh(); if (!list.length) { ui.toast('Nenhum objetivo com lugar marcado no momento.'); return; }
    const p = player.pos, L = [...list].sort((a, b) => (a.x - p.x) ** 2 + (a.z - p.z) ** 2 - (b.x - p.x) ** 2 - (b.z - p.z) ** 2), i = L.findIndex((o) => o.id === target?.id);
    const o = L[(i + 1) % L.length]; tracked = o.id; refresh(); ui.toast(`Seguindo: ${o.text}`);
  };

  // ---- o círculo do canto: minimapa (o de sempre, com o objetivo da vez em destaque) ou bússola
  const wrap = $('#mini-wrap'), cv = $('#minimap'), drawMap = ui.drawMinimap?.bind(ui);
  if (drawMap) ui.drawMinimap = (pl, npcs, hints, ...rest) => {
    if (OPT.radar !== 'mapa') return;
    drawMap(pl, npcs, hints, ...rest); if (!target) return;
    const g = cv.getContext('2d'), W = cv.width, k = ui.miniScale || 1.1; let dx = (target.x - pl.pos.x) * k, dz = (target.z - pl.pos.z) * k; const r = Math.hypot(dx, dz), R = W / 2 - 11; if (r > R) { dx *= R / r; dz *= R / r; }
    g.save(); g.translate(W / 2 + dx, W / 2 + dz); g.rotate(Math.PI / 4); g.fillStyle = target.side ? '#b9a2ff' : '#86dcf5'; g.strokeStyle = '#10242c'; g.lineWidth = 2; g.beginPath(); g.rect(-5, -5, 10, 10); g.fill(); g.stroke(); g.restore();
  };
  const heading = () => { const e = camera.matrixWorld.elements; return Math.atan2(-e[8], e[10]); }; // (0 = norte, sentido horário)
  const drawCompass = (h) => {
    const g = cv.getContext('2d'), W = cv.width, R = W / 2; g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(22,15,8,0.82)'; g.fillRect(0, 0, W, W);
    g.save(); g.translate(R, R); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 - h, b = i % 6 === 0; g.strokeStyle = b ? '#ffd98a' : 'rgba(232,184,74,0.45)'; g.lineWidth = b ? 3 : 1.5; g.beginPath(); g.moveTo(Math.sin(a) * R * 0.94, -Math.cos(a) * R * 0.94); g.lineTo(Math.sin(a) * R * (b ? 0.82 : 0.88), -Math.cos(a) * R * (b ? 0.82 : 0.88)); g.stroke(); }
    ['N', 'L', 'S', 'O'].forEach((s, i) => { const a = (i / 4) * Math.PI * 2 - h; g.font = `700 ${i ? 24 : 30}px Cinzel, Georgia, serif`; g.fillStyle = i ? '#efe0bd' : '#ff8a6a'; g.fillText(s, Math.sin(a) * R * 0.64, -Math.cos(a) * R * 0.64); });
    for (const o of list.slice(0, 12)) { const a = Math.atan2(o.x - player.pos.x, -(o.z - player.pos.z)) - h, on = o === target; g.fillStyle = on ? (o.side ? '#b9a2ff' : '#86dcf5') : 'rgba(255,204,51,0.5)'; g.beginPath(); g.arc(Math.sin(a) * R * 0.9, -Math.cos(a) * R * 0.9, on ? 9 : 4, 0, 7); g.fill(); }
    g.fillStyle = '#ffd98a'; g.beginPath(); g.moveTo(0, -R * 0.36); g.lineTo(R * 0.13, R * 0.16); g.lineTo(0, R * 0.06); g.lineTo(-R * 0.13, R * 0.16); g.closePath(); g.fill(); g.restore();
  };
  const toggleRadar = () => ui.toast(`Orientação: ${cycleOption('radar')}`);
  if (wrap) { wrap.title = 'Trocar minimapa e bússola (Z)'; wrap.addEventListener('click', toggleRadar); }
  onOption((k, v) => { if (k === 'radar' && wrap) { wrap.hidden = v === 'nada'; const n = wrap.querySelector('.mini-n'); if (n) n.hidden = v !== 'mapa'; } });

  function update(dt, t2, playing) {
    if ((listT -= dt) <= 0) { listT = 0.4; refresh(); }
    const p = player.pos, d = target ? Math.hypot(target.x - p.x, target.z - p.z) : 0;
    // a coluna: cheia de longe, some a menos de ~8 m; mais larga ao longe para não virar um fio
    const want = playing && target && OPT.beacon && !player.diving ? Math.min(1, Math.max(0, (d - 7) / 9)) : 0;
    alpha += (want - alpha) * Math.min(1, dt * 3); beacon.visible = true; // (sempre "visível", para não recompilar; apagada = opacidade zero e escala mínima)
    if (target && alpha > 0.01) {
      const y = target.y ?? terrainAt(target.x, target.z), r = Math.max(0.55, d * 0.005), top = y + 3.2 + Math.sin(t2 * 1.6) * 0.18, gs = Math.max(1, d * 0.02), k = OPT.contrast ? 1.7 : 1;
      col.position.set(target.x, y, target.z); col.scale.set(r, 46 + d * 0.06, r); col.rotation.y = t2 * 0.25; colM.opacity = alpha * 0.34 * k; colM.color.setHex(target.side ? 0xa58cff : 0x86cfe6);
      gem.position.set(target.x, top + gs * 0.5, target.z); gem.scale.setScalar(gs); gem.rotation.y = t2 * 1.1; gemM.opacity = Math.min(1, alpha * 0.85 * k);
    } else { col.scale.setScalar(1e-4); gem.scale.setScalar(1e-4); colM.opacity = gemM.opacity = 0; }
    const show = playing && !!target && OPT.guide; if (bar.hidden === show) bar.hidden = !show;
    const h = heading();
    if (show) {
      arrow.style.transform = `rotate(${(Math.atan2(target.x - p.x, -(target.z - p.z)) - h).toFixed(3)}rad)`;
      const dtx = d < 8 ? 'aqui' : meters(d); if (label.textContent !== target.text) label.textContent = target.text; if (dist.textContent !== dtx) dist.textContent = dtx;
      bar.classList.toggle('side', !!target.side);
    }
    if (playing && OPT.radar === 'bussola' && cv) drawCompass(h);
  }
  return { update, next, toggleRadar, refresh, get target() { return target; }, track(id) { tracked = id; refresh(); } };
}
