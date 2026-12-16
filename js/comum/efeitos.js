// Retorno ao jogador (Fase 7): partículas, clarões, legendas dos sons e o alto contraste do mundo. Nada aqui muda regra
// de jogo: só escuta o que já acontece (dano, cura, coisa pega, fogo aceso, objetivo e missão) e mostra. As partículas
// são um desenho só (THREE.Points) animado pela placa; parado, não custa nada.
import * as THREE from 'three';
import { OPT, onOption } from './opcoes.js';
import { SonsFeras } from './sons-feras.js';

const N = 260, GOLD = [1.3, 0.72, 0.12], VIOLET = [0.5, 0.26, 1.25], SPARK = [1.8, 0.7, 0.16], RED = [0.5, 0.05, 0.03], DUST = [0.55, 0.46, 0.36], GREEN = [0.5, 1.2, 0.4];

function particles(scene, camera) {
  const geo = new THREE.BufferGeometry(), at = (n) => { const a = new THREE.BufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const pos = at(3), vel = at(3), col = at(3), inf = at(4); inf.array.fill(-99); // inf: nascimento, duração, tamanho, gravidade
  geo.setAttribute('position', pos); geo.setAttribute('aVel', vel); geo.setAttribute('aCol', col); geo.setAttribute('aInf', inf);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uH: { value: 900 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform float uT, uH; attribute vec3 aVel, aCol; attribute vec4 aInf; varying vec3 vC; varying float vA; varying float vG;
      void main() {
        float a = uT - aInf.x, k = a / max(aInf.y, 0.001); vG = step(aInf.w, 0.5);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        float s = (1.0 - exp(-2.2 * a)) / 2.2;                                       // o ar freia
        vec3 p = position + aVel * s; p.y -= aInf.w * a * a * 0.5; p.xz += vec2(sin(a * 5.0 + aInf.x * 40.0), cos(a * 4.3 + aInf.x * 31.0)) * 0.05 * vG;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(aInf.z * uH * projectionMatrix[1][1] * 0.5 / max(0.2, -mv.z), 1.5, 40.0); vC = aCol; vA = (1.0 - k * k) * smoothstep(0.0, 0.08, k);
      }`,
    fragmentShader: `varying vec3 vC; varying float vA; varying float vG; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = (smoothstep(1.0, 0.0, d) * 0.55 + smoothstep(0.42, 0.12, d) * 0.7 * vG + (1.0 - vG) * smoothstep(0.9, 0.4, d) * 0.45) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * (1.0 + vG * smoothstep(0.35, 0.0, d)) * a, min(1.0, a * (1.0 - 0.6 * vG))); }`, // (o que brilha soma luz; gota e poeira cobrem)
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.layers.set(1); pts.renderOrder = 6; pts.visible = false; scene.add(pts);
  let i = 0, end = 0, now = 0;
  return {
    pts,
    // at: {x,y,z}; n partículas; o.v força, o.up impulso para cima, o.g gravidade, o.r raio de saída, o.ring em anel no chão
    burst(p, n, c, { v = 1.2, up = 1, g = 0, life = 1.2, size = 0.07, r = 0.15, ring = false } = {}) {
      for (let k = 0; k < n; k++, i = (i + 1) % N) {
        const a = Math.random() * 6.283, e = ring ? 0 : Math.random() * 2 - 1, h = Math.sqrt(1 - e * e), s = v * (0.45 + Math.random() * 0.75), L = life * (0.6 + Math.random() * 0.6), tone = 0.75 + Math.random() * 0.4;
        pos.setXYZ(i, p.x + Math.cos(a) * h * r, p.y + e * r, p.z + Math.sin(a) * h * r); vel.setXYZ(i, Math.cos(a) * h * s, e * s * 0.6 + up * (0.5 + Math.random() * 0.7), Math.sin(a) * h * s);
        col.setXYZ(i, c[0] * tone, c[1] * tone, c[2] * tone); inf.setXYZW(i, now, L, size * (0.6 + Math.random() * 0.8), g); end = Math.max(end, now + L);
      }
      for (const b of [pos, vel, col, inf]) b.needsUpdate = true; pts.visible = true;
    },
    update(t) { now = t; mat.uniforms.uT.value = t; if (pts.visible) { mat.uniforms.uH.value = innerHeight * (devicePixelRatio || 1); if (t > end) pts.visible = false; } },
  };
}

// ---- legendas dos sons: o que se ouve, escrito (para quem joga sem som ou não ouve). A voz das feras diz o lado.
const CAPTION = { splash: 'mergulho na água', clang: 'metal contra metal', hit: 'golpe que acerta', bell: 'sino da igreja', coin: 'moedas', sistrum: 'sistro tocando', lyre: 'lira', aulos: 'flauta', fall: 'algo cai no chão', cutBamboo: 'bambu cortado', cutStraw: 'palha cortada', chime: 'acorde de conquista' };
const BEAST = { leao: 'rugido de leão', tigre: 'rugido de tigre', urso: 'urso', touro: 'touro', elefante: 'elefante', rino: 'rinoceronte', hipo: 'hipopótamo', crocodilo: 'crocodilo', javali: 'javali' };

function captions() {
  const el = document.createElement('div'); el.id = 'legendas'; el.setAttribute('role', 'status'); document.body.append(el); const live = new Map();
  return (text, side = '') => {
    if (!OPT.soundText) return; let o = live.get(text);
    if (!o) { o = { e: document.createElement('div') }; live.set(text, o); el.append(o.e); if (el.children.length > 3) { const old = live.entries().next().value; clearTimeout(old[1].t); old[1].e.remove(); live.delete(old[0]); } }
    o.e.textContent = `${side === 'e' ? '◀ ' : ''}[${text}]${side === 'd' ? ' ▶' : ''}`;
    clearTimeout(o.t); o.t = setTimeout(() => { o.e.remove(); live.delete(text); }, 2800);
  };
}

export function setupEffects({ scene, camera, player, ui, audio, health, quests, artifacts, post, interactions, missions }) {
  const fx = particles(scene, camera), say = captions(), at = (h) => ({ x: player.pos.x, y: player.pos.y + h, z: player.pos.z });

  // ---- clarão: usa a moldura colorida que a vida já tinha. Com "Clarões e tremor" desligado, some o dourado e o de dano
  // vira uma borda fraca e parada
  if (health) {
    const flash = health.flash.bind(health); health.flash = (c, k = 1) => flash(c, OPT.flashes ? k : Math.min(k, 0.28));
    const damage = health.damage.bind(health);
    health.damage = (n) => {
      const before = health.hp; damage(n); if (health.hp >= before) return;
      fx.burst(at(1.15), 10 + Math.min(16, n), RED, { v: 1.9, up: 1.1, g: 7, life: 0.7, size: 0.07 }); fx.burst(at(0.9), 8, DUST, { v: 1.1, up: 0.5, g: 0.8, life: 0.9, size: 0.22 });
      player.shake = Math.max(player.shake || 0, Math.min(0.12, 0.03 + n / 300)); say('você se machucou');
    };
    const eat = health.eat.bind(health); health.eat = (type) => { const h = eat(type); if (h > 0) fx.burst(at(1), 12, GREEN, { v: 0.5, up: 0.7, life: 1.4, size: 0.11, r: 0.35 }); return h; };
  }
  const glow = (c, k) => { if (OPT.flashes) health?.flash(c, k); };
  onOption((k, v) => {
    if (k === 'flashes') player.noShake = !v;
    if (k === 'contrast') { if (post?.grade) post.grade.uniforms.uContrast.value = v ? 1 : 0; if (interactions) interactions.showAll = v; }
    if (k === 'soundText' && v) say('legendas dos sons ligadas');
  });

  // ---- objetivos, missões, artefatos e coisas que reagem
  quests?.listeners?.push(() => { fx.burst(at(0.15), 34, GOLD, { v: 2.1, up: 0.55, life: 1.6, size: 0.15, r: 0.45, ring: true }); glow('rgba(255,206,104,.5)', 0.55); });
  missions?.listeners.push((type) => {
    if (type === 'start') { fx.burst(at(0.15), 26, VIOLET, { v: 1.7, up: 0.5, life: 1.5, size: 0.15, r: 0.45, ring: true }); glow('rgba(176,150,255,.5)', 0.5); }
    if (type === 'step') fx.burst(at(1.1), 12, VIOLET, { v: 0.8, up: 0.8, life: 1.3, size: 0.12 });
    if (type === 'done') { fx.burst(at(0.15), 34, VIOLET, { v: 2.2, up: 0.6, life: 1.7, size: 0.16, r: 0.45, ring: true }); fx.burst(at(1), 26, GOLD, { v: 1.1, up: 1.6, life: 1.9, size: 0.12 }); glow('rgba(176,150,255,.55)', 0.7); }
  });
  interactions?.onLight.push((f) => { const p = f.fire.position; fx.burst(p, 26, SPARK, { v: 0.7, up: 1.9, life: 1.4, size: 0.07, r: 0.12 }); say('fogo aceso'); });
  let found = artifacts?.found?.size ?? 0;

  // ---- legendas
  for (const [m, text] of Object.entries(CAPTION)) if (typeof audio?.[m] === 'function') { const base = audio[m].bind(audio); audio[m] = (...a) => { say(text); return base(...a); }; }
  if (audio?.update) {
    const base = audio.update.bind(audio); let was = '';
    audio.update = (dt, s) => { base(dt, s); if (!OPT.soundText) { was = ''; return; } const now = (s.sea || 0) > 0.45 ? 'ondas do mar' : (s.nearWater || 0) > 0.4 ? 'água correndo' : (s.market || 0) > 0.35 ? 'vozes no mercado' : s.night ? 'grilos' : ''; if (now !== was) { was = now; if (now) say(now); } };
  }
  if (!SonsFeras.prototype.semLegenda) {
    const voz = SonsFeras.prototype.semLegenda = SonsFeras.prototype.voz;
    SonsFeras.prototype.voz = function (kind, pos, o) {
      const L = this.ouvinte(), dx = pos.x - L.pos.x, dz = pos.z - L.pos.z, d = Math.hypot(dx, dz), k = (dx * Math.cos(L.yaw) - dz * Math.sin(L.yaw)) / Math.max(1, d);
      if (d < 60 && BEAST[kind]) say(BEAST[kind] + (d > 25 ? ', ao longe' : ''), k > 0.35 ? 'd' : k < -0.35 ? 'e' : ''); return voz.call(this, kind, pos, o);
    };
  }

  return {
    burst: fx.burst, say,
    update(dt, t) {
      fx.update(t);
      const n = artifacts?.found?.size ?? 0; if (n > found) { fx.burst(at(1), 40, GOLD, { v: 1.3, up: 1.5, life: 1.9, size: 0.13, r: 0.4 }); glow('rgba(255,206,104,.5)', 0.5); } found = n;
    },
  };
}
