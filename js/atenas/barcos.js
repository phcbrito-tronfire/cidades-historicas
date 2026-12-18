// Barcos de Atenas: trirremes nos galpões e no cais, mercantes, barcos de pesca na areia e os que navegam ao largo.
// O explorador pode embarcar (E): no barco a remo e no de vela ele pilota (setas); na trirreme Páralos ele vai em
// pé no convés e conduz o navio com as setas, como os outros barcos.
import * as THREE from 'three';
import { sculptureInstance } from '../comum/sculptures.js';
import { hullMask } from '../comum/casco.js';
import { terrainHeight, coastPoint, WATER_Y } from './terrain.js';
import { animateHumanoid, makeHumanoid, rowPose } from '../comum/mixamo.js';
import { cast } from './elenco.js';
import { rr, rand, pick, clamp, lerp } from '../comum/util.js';
import { blocked, groundAt } from '../comum/collision.js';

const V3 = THREE.Vector3;
const ray = new THREE.Raycaster();
let FR = 0;

// casco simples, usado se o modelo não carregar
// O modelo do barco a remo vem numa malha só, com os dois remos soltos (um atravessado no casco, outro espetado
// para fora). Separa as peças pela ligação dos vértices e tira as que passam da largura do casco: os remos de verdade
// são feitos à parte, presos nos toletes, e se mexem com a remada.
function stripLooseOars(root) {
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.index || o.geometry.userData.noOars) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, n = P.count, par = new Int32Array(n).map((_, i) => i);
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    const seen = new Map();
    for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(4) + ',' + P.getY(i).toFixed(4) + ',' + P.getZ(i).toFixed(4); if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i); }
    for (let t = 0; t < I.count; t += 3) { join(I.getX(t), I.getX(t + 1)); join(I.getX(t), I.getX(t + 2)); }
    const wide = new Set();
    for (let i = 0; i < n; i++) if (Math.abs(P.getX(i)) > 0.45) wide.add(find(i)); // o casco tem ±0,39 de largura no modelo
    const keep = [];
    for (let t = 0; t < I.count; t += 3) if (!wide.has(find(I.getX(t)))) keep.push(I.getX(t), I.getX(t + 1), I.getX(t + 2));
    g.setIndex(keep); g.userData.noOars = true;
  });
}
// par de remos: cada um gira no seu tolete (y = abre para a proa/popa, x = baixa a pá na água). O tamanho sai da
// largura do casco: a parte de dentro vai do tolete até quase o meio do barco; a de fora é 2,3 vezes isso
function makeOars(b, lockL, lockR) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a6a46, roughness: 0.8 });
  const inb = Math.abs(lockL.z) - 0.16, outb = inb * 2.3, L = inb + outb;
  const shaft = new THREE.CylinderGeometry(0.026, 0.032, L, 8); shaft.rotateX(Math.PI / 2); shaft.translate(0, 0, (outb - inb) / 2);
  const blade = new THREE.BoxGeometry(0.025, 0.14, outb * 0.3); blade.translate(0, 0, outb * 0.84);
  const grip = new THREE.CylinderGeometry(0.032, 0.032, 0.18, 8); grip.rotateX(Math.PI / 2); grip.translate(0, 0, -inb + 0.09);
  b.row.inb = inb; b.row.outb = outb;
  // quanto a pá desce para tocar a água (o tolete fica acima da linha d'água)
  b.row.dip = Math.asin(Math.min(0.9, (lockL.y + 0.04) / (outb * 0.92)));
  const out = [];
  for (const [lock, s] of [[lockL, 1], [lockR, -1]]) {
    const pv = new THREE.Group(); pv.position.copy(lock); pv.rotation.order = 'YXZ';
    for (const geo of [shaft, blade, grip]) { const m = new THREE.Mesh(geo, wood); m.castShadow = true; pv.add(m); }
    b.g.add(pv); out.push({ pv, s });
  }
  return out;
}
// remada: fase 0–0,45 = puxada (pá na água, de proa para popa), 0,45–1 = volta (pá no ar). phi = ângulo do remo
// (+ = pá para a proa), pitch = quanto a pá desce
function oarAngles(p, rest, dip = 0.38) {
  const e = (x) => x * x * (3 - 2 * x);
  const drive = p < 0.45, u = drive ? e(p / 0.45) : e((p - 0.45) / 0.55);
  const phi = drive ? lerp(0.55, -0.45, u) : lerp(-0.45, 0.55, u);
  const d = drive ? dip - Math.max(0, 0.08 - p) : dip * 0.5 + Math.max(0, 0.5 - Math.abs(u - 0.5)) * dip * 0.25;
  return { phi: lerp(phi, 0.08, rest), pitch: lerp(d, dip * 0.85, rest) };
}
function poseOars(b, a) {
  for (const o of b.oars) { o.pv.rotation.y = o.s > 0 ? a.phi : Math.PI - a.phi; o.pv.rotation.x = a.pitch; }
}

function fallbackHull(kind, L) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: kind === 'trirreme' ? 0x3a2a1e : 0x8a6a44, roughness: 0.8 });
  const hull = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  hull.scale(L / 2, kind === 'trirreme' ? 1.6 : 0.6, kind === 'trirreme' ? 2.6 : 1.0);
  const h = new THREE.Mesh(hull, wood); h.position.y = kind === 'trirreme' ? 1.6 : 0.6; g.add(h);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(L * 0.9, 0.08, kind === 'trirreme' ? 4.4 : 1.4), new THREE.MeshStandardMaterial({ color: 0xa88a60, roughness: 0.9 }));
  deck.position.y = kind === 'trirreme' ? 1.55 : 0.35; g.add(deck);
  if (kind !== 'barco_remo') { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, L * 0.45, 8), wood); mast.position.y = L * 0.24; g.add(mast); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export class Boats {
  constructor(scene, city, fx, glowTex) {
    this.scene = scene; this.fx = fx; this.list = []; this.riding = null; this.night = 0;
    // lanterna de popa: braseiro numa haste, chama e halo (a mesma peça em todos os barcos)
    this.lantern = {
      pole: new THREE.CylinderGeometry(0.035, 0.045, 1.6, 6), bowl: new THREE.CylinderGeometry(0.16, 0.08, 0.14, 10, 1, true),
      flame: (() => { const g = new THREE.ConeGeometry(0.1, 0.34, 7); g.translate(0, 0.17, 0); return g; })(),
      wood: new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 }), iron: new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.6, metalness: 0.6 }),
      fire: new THREE.MeshBasicMaterial({ color: 0xffa23a }),
      glow: new THREE.SpriteMaterial({ map: glowTex, color: 0xff9a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
    // uma luz de fogo de verdade, que acompanha o barco em que o explorador está (ou o mais perto dele)
    this.light = new THREE.PointLight(0xffa050, 0, 26, 1.3); scene.add(this.light);
    for (const d of city.boats) this.add(d);
  }

  add(d) {
    const g = new THREE.Group(); // pivô na linha d'água (ou no chão), +x = proa
    const holder = new THREE.Group(); g.add(holder);
    const b = { ...d, g, holder, bob: rand() * 6, deckY: d.model === 'trirreme' ? 1.6 : 0.4, yaw: d.ry || 0, v: 0, ready: false };
    if (d.route) { const p = coastPoint(d.route.a0, d.route.off); g.position.set(p.x, WATER_Y, p.z); b.ra = d.route.a0; }
    else g.position.set(d.x, d.y ?? WATER_Y, d.z);
    g.rotation.y = b.yaw;
    if (d.beached) { g.rotation.z = rr(-0.12, 0.12); g.rotation.x = rr(-0.05, 0.05); }
    if (d.tilt) g.rotation.z = d.tilt; // no galpão: a proa para baixo, como a rampa
    this.scene.add(g);
    // calado de cada modelo: quanto o casco afunda (o pivô é a linha d'água)
    const sink = { trirreme: -0.9, mercante: -0.7, barco_remo: -0.02, barco_pesca: -0.3 }[d.model] ?? -0.3; // bote: o piso de dentro fica acima da água (senão o mar "entra" no barco)
    sculptureInstance(d.model, d.len).then((o) => {
      const empty = !o.children.length;
      const m = empty ? fallbackHull(d.model, d.len) : o;
      m.position.y = d.beached || d.shed ? 0 : sink;
      if (!empty && !d.beached && !d.shed && (d.model === 'barco_remo' || d.model === 'barco_pesca')) holder.add(hullMask(m, 0.12)); // tampa invisível nos barcos abertos: a água não aparece dentro do casco (nas galeras os remos alargariam a tampa e furariam o mar)
      holder.add(m);
      if (d.shed && !empty) { // no galpão: sem mastro, verga, vela, cordame e remos (as peças que passam da largura do casco)
        g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), v = new V3();
        m.traverse((o) => { if (!o.isMesh) return; const Mo = o.matrixWorld.clone().premultiply(inv), p = o.geometry.attributes.position; let z0 = 1e9, z1 = -1e9, y1 = -1e9;
          for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(Mo); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y1 = Math.max(y1, v.y); }
          if (z1 - z0 > d.len * 0.22 || y1 > d.len * 0.36) o.visible = false; });
      }
      // altura do convés: um raio de cima para baixo no ponto onde o explorador fica
      g.updateMatrixWorld(true);
      // altura do piso num ponto do barco: o primeiro chão (normal para cima, no mundo) abaixo da altura do convés
      // (acima ficam mastro, vela e enfeites da proa)
      const top = d.model === 'trirreme' ? 3.2 : d.model === 'mercante' ? 4 : 1.2;
      const deckAt = (lx, lz) => {
        ray.set(new V3(lx, 30, lz).applyMatrix4(g.matrixWorld), new V3(0, -1, 0)); ray.far = 40;
        const h = ray.intersectObject(m, true).find((h) => h.face && h.point.y - g.position.y < top && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.5);
        return h ? h.point.y - g.position.y : null;
      };
      if (d.model === 'barco_remo' && !empty) {
        stripLooseOars(m);
        // banco do meio e toletes, medidos no modelo (unidades dele) e levados para o barco
        let mesh = null; m.traverse((o) => { if (o.isMesh && !mesh) mesh = o; });
        const M = mesh.matrixWorld.clone().premultiply(g.matrixWorld.clone().invert()), at = (x, y, z) => new V3(x, y, z).applyMatrix4(M);
        b.row = { seat: at(0, 0.06, 0), lockL: at(-0.37, 0.235, 0.1), lockR: at(0.37, 0.235, 0.1), p: 0, rest: 1 };
        if (b.row.lockL.z < b.row.lockR.z) [b.row.lockL, b.row.lockR] = [b.row.lockR, b.row.lockL]; // L = lado +z
        if (!d.beached && !d.shed) { b.oars = makeOars(b, b.row.lockL, b.row.lockR); poseOars(b, oarAngles(0, 1, b.row.dip)); }
      }
      const seat = this.seatLocal(b), dy = deckAt(seat.x, seat.z);
      if (dy !== null) b.deckY = dy;
      // cada tripulante fica no convés de verdade embaixo dele (o casco não é plano); sem piso ali, no do assento
      for (const c of b.crew) { const y = deckAt(c.lx, c.lz); c.y = y !== null && y > b.deckY - 0.8 ? y : b.deckY; }
      b.ready = true;
    });
    // tripulação: na trirreme, o timoneiro (kybernetes) na popa, o chefe dos remadores (keleustes), o tocador de
    // aulos que marca o ritmo, os fuzileiros (epibatai) e o vigia da proa. Os 170 remadores ficam dentro do casco,
    // nos três níveis de bancos — de fora só se veem os remos
    // lanterna na popa dos barcos que navegam ou estão na água (os da areia e dos galpões, não)
    if (!d.beached && !d.shed) {
      const L = this.lantern, lg = new THREE.Group(), tall = d.model === 'trirreme' ? 1.6 : 1.1;
      lg.position.set(-d.len * 0.43, (d.model === 'trirreme' ? 2.7 : 0.45), 0);
      const pole = new THREE.Mesh(L.pole, L.wood); pole.scale.y = tall / 1.6; pole.position.y = tall / 2; lg.add(pole);
      const bowl = new THREE.Mesh(L.bowl, L.iron); bowl.position.y = tall + 0.05; lg.add(bowl);
      const fire = new THREE.Mesh(L.flame, L.fire); fire.position.y = tall + 0.08; lg.add(fire);
      const glow = new THREE.Sprite(L.glow); glow.scale.setScalar(2.2); glow.position.y = tall + 0.25; glow.layers.set(1); lg.add(glow);
      lg.visible = false; g.add(lg); b.lantern = { lg, fire, top: tall + 0.3 };
    }
    b.crew = [];
    const sailor = () => ({ outfit: 'exomis', cloth: pick([0xd8cfb8, 0x8a7a5a, 0x3a5f8a, 0xa89a7a]), beard: rand() < 0.6 ? 'short' : null, extras: ['pilos'] });
    const hoplite = () => ({ outfit: 'hoplite', cloth: pick([0x8e2c22, 0x9a3a24]), border: 0x2a1a10, beard: 'short', extras: ['spear', 'aspis', 'helmet', 'cuirass'], device: 'owl', pose: 'spear' });
    const L = d.len, put = (look, fx, fz, mode, ry = Math.PI / 2) => { const r = makeHumanoid(cast(look)); b.crew.push({ r, lx: L * fx, lz: fz, mode, ry }); g.add(r.root); };
    if (d.model === 'trirreme' && (d.moored || d.route)) {
      put(sailor(), -0.4, 0, 'idle'); // timoneiro
      put(sailor(), -0.3, 0.6, 'sit'); // auletes
      put(sailor(), -0.06, -0.5, 'idle'); // keleustes
      put(hoplite(), 0.06, 1.1, 'guard', 0); put(hoplite(), 0.14, -1.1, 'guard', Math.PI);
      if (d.moored) { put(hoplite(), -0.16, 1.1, 'guard', 0); put(hoplite(), 0.24, -1.0, 'guard', Math.PI); }
      put(sailor(), 0.36, 0, 'idle'); // vigia da proa
    } else if (d.route) { put(sailor(), -0.38, 0, 'idle'); put(sailor(), 0.1, 0.5, 'sit'); }
    else if (d.model === 'barco_pesca' && d.pilot) put(sailor(), 0.22, 0, 'sit', -Math.PI / 2); // o pescador vai junto, olhando para quem pilota
    this.list.push(b);
    return b;
  }

  seatLocal(b) { return b.model === 'trirreme' ? new V3(-b.len * 0.18, 0, 0) : b.model === 'barco_pesca' ? new V3(-b.len * 0.28, 0, 0) : new V3(-b.len * 0.05, 0, 0); }

  nearestBoardable(p) {
    let best = null, bd = 1e9;
    for (const b of this.list) {
      if (!b.board || !b.ready) continue;
      const d = Math.hypot(b.g.position.x - p.x, b.g.position.z - p.z) - (b.model === 'trirreme' ? b.len * 0.45 : b.len * 0.5);
      if (d < 3.2 && d < bd) { bd = d; best = b; }
    }
    return best;
  }

  board(player, b) {
    this.riding = b; b.v = 0; b.turnV = 0;
    player.keys.clear();
    player.boardCam(b.model === 'trirreme' ? 0.46 : 0.4);
  }

  // desembarcar (E, a qualquer momento): desce pelo bordo mais perto da terra; atracado ao cais, sobe no cais;
  // em alto-mar, cai na água nadando (o barco fica onde está, dá para voltar nadando e embarcar de novo)
  leave(player, quay) {
    const b = this.riding; if (!b) return;
    this.riding = null;
    player.leaveCam();
    b.v = 0; b.turnV = 0;
    let best = null;
    const w = b.model === 'trirreme' ? 3.4 : 1.8;
    for (const sd of [1, -1]) for (const dd of [w, w + 1.4, w + 3]) {
      const v = new V3(0, 0, sd * dd).applyAxisAngle(new V3(0, 1, 0), b.yaw), x = b.g.position.x + v.x, z = b.g.position.z + v.z;
      const g = groundAt(x, z, WATER_Y + 3), depth = WATER_Y - g; // (o topo do cais conta como chão)
      if (!best || depth < best.depth) best = { x, z, g, depth };
    }
    player.pos.set(best.x, Math.max(best.g, WATER_Y - 0.72), best.z);
    player.onGround = best.depth < 1.2; player.swimming = best.depth >= 1.2; player.vy = 0;
    void quay;
  }

  update(dt, t, player) {
    const lit = this.night > 0.35;
    let lightBoat = this.riding, best = 60 * 60;
    for (const b of this.list) {
      const g = b.g;
      if (b.lantern) {
        b.lantern.lg.visible = lit;
        if (lit) { const k = 0.85 + Math.sin(t * 13 + b.bob) * 0.1 + Math.sin(t * 27 + b.bob) * 0.06; b.lantern.fire.scale.set(1, k, 1);
          if (!this.riding) { const d2 = (g.position.x - player.pos.x) ** 2 + (g.position.z - player.pos.z) ** 2; if (d2 < best) { best = d2; lightBoat = b; } } }
      }
      if (!b.beached && !b.shed) { g.position.y = (b.y ?? WATER_Y) + Math.sin(t * 1.1 + b.bob) * (b.model === 'trirreme' ? 0.05 : 0.08); g.rotation.z = Math.sin(t * 0.9 + b.bob) * 0.02; g.rotation.x = Math.sin(t * 0.7 + b.bob * 2) * 0.012; }
      if (b.route && b !== this.riding) { // navegando ao longo da costa, ida e volta
        const dir = Math.sign(b.route.a1 - b.route.a0);
        b.ra += dir * b.speed * dt;
        if ((dir > 0 && b.ra > b.route.a1) || (dir < 0 && b.ra < b.route.a1)) { const t0 = b.route.a0; b.route.a0 = b.route.a1; b.route.a1 = t0; }
        const p = coastPoint(b.ra, b.route.off), q = coastPoint(b.ra + dir * 3, b.route.off);
        g.position.x = p.x; g.position.z = p.z;
        b.yaw = Math.atan2(-(q.z - p.z), q.x - p.x); g.rotation.y = b.yaw;
        if (Math.random() < dt * 4) this.fx?.ripple(new V3(p.x, WATER_Y + 0.02, p.z), 1.6);
      }
      if (b.crew.length) {
        const d2 = (g.position.x - player.pos.x) ** 2 + (g.position.z - player.pos.z) ** 2, near = d2 < 110 * 110 && b.ready;
        for (const c of b.crew) {
          c.r.root.visible = near; if (!near) continue;
          c.r.root.position.set(c.lx, (c.y ?? b.deckY) + (c.mode === 'sit' ? -0.05 : 0), c.lz); c.r.root.rotation.y = c.ry;
          if (d2 < 60 * 60 || (FR++ & 1)) animateHumanoid(c.r, dt, 0, c.mode, t); // longe, anima um quadro sim, outro não
        }
      }
    }
    // luz de fogo no barco escolhido (o de quem navega, ou o mais perto)
    if (lit && lightBoat?.lantern) {
      const lb = lightBoat, top = new V3(-lb.len * 0.43, (lb.model === 'trirreme' ? 2.7 : 0.45) + lb.lantern.top, 0).applyAxisAngle(new V3(0, 1, 0), lb.yaw);
      this.light.position.set(lb.g.position.x + top.x, lb.g.position.y + top.y, lb.g.position.z + top.z);
      this.light.intensity = 16 * Math.min(1, (this.night - 0.35) * 3) * (0.88 + Math.sin(t * 12.3) * 0.08);
    } else this.light.intensity = 0;
    const b = this.riding;
    if (!b) return;
    this.drive(b, dt, player);
    b.g.rotation.x = (b.heel || 0) + Math.sin(t * 0.7 + b.bob * 2) * 0.012;
    // explorador no assento (ou em pé no convés da trirreme)
    const seat = this.seatLocal(b).applyAxisAngle(new V3(0, 1, 0), b.yaw);
    const pos = new V3(b.g.position.x + seat.x, b.g.position.y + b.deckY, b.g.position.z + seat.z);
    // câmera de barco: mira o meio do casco, bem mais alta e longe (dá para ver o barco inteiro e o mar à frente)
    const cam = { x: b.g.position.x, y: b.g.position.y + b.deckY + (b.model === 'trirreme' ? 3 : 1.2), z: b.g.position.z, dist: b.model === 'trirreme' ? 34 : 11 };
    if (b.oars && b.row) { this.row(b, dt, t, player, cam); }
    else player.ride(dt, t, pos, b.yaw + Math.PI / 2, b.model === 'trirreme' ? 'idle' : 'sit', b.v, cam);
    if (Math.abs(b.v) > 0.6 && Math.random() < dt * 6) { const back = new V3(-b.len * 0.45, 0, 0).applyAxisAngle(new V3(0, 1, 0), b.yaw); this.fx?.ripple(new V3(b.g.position.x + back.x, WATER_Y + 0.02, b.g.position.z + back.z), 0.8 + Math.abs(b.v) * 0.3); }
  }

  // barco a remo: o explorador senta no banco do meio de costas para a proa (como todo remador) e rema de verdade —
  // o ritmo acompanha a velocidade, de ré a remada corre ao contrário e, parado, os remos descansam com a pá na água
  row(b, dt, t, player, cam) {
    const R = b.row, k = player.keys;
    const pull = (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0) - (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0) || (k.has('ArrowLeft') || k.has('ArrowRight') || k.has('KeyA') || k.has('KeyD') ? 0.6 : 0);
    const moving = pull !== 0 || Math.abs(b.v) > 0.4;
    R.rest = lerp(R.rest, moving ? 0 : 1, Math.min(1, dt * 2.5));
    const rate = 0.6 + Math.min(1, Math.abs(b.v) / 6) * 0.8; // remadas por segundo
    R.p = (R.p + dt * rate * (pull < 0 || b.v < -0.3 ? -1 : 1) * (1 - R.rest * 0.9) + 1) % 1;
    const a = oarAngles(R.p, R.rest, R.dip);
    poseOars(b, a);
    const up = new V3(0, 1, 0), seat = R.seat.clone().applyMatrix4(b.g.matrixWorld);
    const facing = b.yaw - Math.PI / 2; // de frente para a popa
    player.ride(dt, t, seat.clone().add(new V3(0, -0.55, 0)), facing, 'sit', b.v, cam, b.yaw + Math.PI / 2);
    b.g.updateMatrixWorld(true);
    const hands = {};
    // mãos nos punhos: olhando para a popa (-x), o lado +z do barco fica à esquerda
    for (const o of b.oars) { o.pv.updateMatrixWorld(true); hands[o.s > 0 ? 'Left' : 'Right'] = new V3(0, 0, -R.inb + 0.09).applyMatrix4(o.pv.matrixWorld); }
    const fwd = new V3(Math.sin(facing), 0, Math.cos(facing));
    // tronco: inclinado para a popa na pegada (phi alto) e para trás no fim da puxada
    const lean = lerp(-0.22, 0.38, (a.phi + 0.45) / 1.0) * (1 - R.rest) + R.rest * 0.05;
    rowPose(player.rig, seat, fwd, lean, hands);
    // espuma das pás na água durante a puxada
    if (R.rest < 0.3 && R.p < 0.45 && Math.random() < dt * 10) for (const o of b.oars) this.fx?.ripple(new V3(0, 0, R.outb * 0.84).applyMatrix4(o.pv.matrixWorld).setY(WATER_Y + 0.02), 0.35);
  }

  // pilotagem igual ao andar do explorador: as setas apontam para onde ir em relação à câmera (↑ = para onde a
  // câmera olha) e o barco vira a proa para lá e acelera. Tem inércia (desliza ao soltar), vira devagar quanto maior
  // for, inclina na curva e bate de leve no cais, nas pedras e nos outros barcos em vez de atravessar
  drive(b, dt, player) {
    const k = player.keys;
    let f = (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0) - (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0);
    let s = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
    if (player.touch && Math.hypot(player.touch.x, player.touch.y) > 0.15) { f = -player.touch.y; s = player.touch.x; }
    const P = { trirreme: [10, 0.3], barco_pesca: [9.5, 0.55], barco_remo: [6, 0.8], mercante: [8, 0.36] }[b.model] || [6, 0.6]; // velocidade (m/s) e giro do leme (rad/s): mais rápido que o real, para explorar sem tédio
    const maxV = P[0], turnRate = P[1];
    // controle de barco: ↑ rema/veleja para a frente, ↓ freia e dá ré, ← → viram a proa (do ponto de vista de quem
    // está no barco, não da câmera — com a câmera girando junto, a direção pedida mudava sem parar e o barco rodava)
    const fwd = clamp(f, -1, 1), turn = clamp(s, -1, 1);
    const want = fwd > 0 ? maxV * fwd : fwd < 0 ? -maxV * 0.35 * -fwd : 0;
    let sp = Math.min(1, Math.abs(b.v) / maxV);
    // leme: vira mais com o barco andando, pouco parado (só remando de um lado); de ré, o leme inverte
    const rate = turnRate * (0.35 + 0.65 * sp) * (b.v < -0.2 ? -1 : 1);
    b.turnV = lerp(b.turnV || 0, -turn * rate, Math.min(1, dt * 3));
    b.v += (want - b.v) * Math.min(1, dt * (fwd ? (Math.sign(want - b.v) === Math.sign(b.v) || !b.v ? 1.0 : 1.6) : 0.35));
    b.yaw += b.turnV * dt;
    const dir = new V3(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), side = new V3(-dir.z, 0, dir.x);
    const nx = b.g.position.x + dir.x * b.v * dt, nz = b.g.position.z + dir.z * b.v * dt;
    // casco: proa, popa e os dois bordos precisam de água e não podem entrar no cais nem em outro barco
    const tri = b.model === 'trirreme', half = b.len * 0.48, beam = tri ? 2.4 : b.model === 'barco_pesca' ? 1.1 : 0.9, draft = WATER_Y - (tri ? 1.2 : 0.35), sg = Math.sign(b.v || 1);
    const pts = [[half, 0], [-half * 0.7, 0], [0, beam], [0, -beam], [half * 0.5, beam * 0.7], [half * 0.5, -beam * 0.7]];
    // quantos pontos do casco estão em terra / no cais / em outro barco
    const hits = (x, z) => {
      let n = 0;
      for (const [a, c] of pts) {
        const px = x + dir.x * a + side.x * c, pz = z + dir.z * a + side.z * c;
        if (terrainHeight(px, pz) > draft || blocked(px, pz, WATER_Y - 1.2, 0.2, 3)) n++;
      }
      for (const o of this.list) {
        if (o === b || o.beached || o.shed) continue;
        const r = o.len * 0.35 + half * 0.5;
        if ((o.g.position.x - x) ** 2 + (o.g.position.z - z) ** 2 < r * r) n++;
      }
      return n;
    };
    // bloqueia só o que piora: encostado no cais ou na areia, o barco sempre consegue se afastar
    const hit = hits(nx, nz) > hits(b.g.position.x, b.g.position.z);
    if (!hit) { b.g.position.x = nx; b.g.position.z = nz; }
    else { b.v *= -0.25; if (!(b.bumpT > 0)) { this.fx?.ripple(new V3(nx + dir.x * half * sg, WATER_Y + 0.02, nz + dir.z * half * sg), 1.2); b.bumpT = 0.6; } }
    b.bumpT = (b.bumpT || 0) - dt;
    b.g.rotation.y = b.yaw;
    sp = Math.min(1, Math.abs(b.v) / maxV);
    b.heel = lerp(b.heel || 0, -b.turnV * sp * (b.model === 'barco_pesca' ? 0.22 : 0.1), Math.min(1, dt * 2)); // inclina para fora na curva
  }
}
