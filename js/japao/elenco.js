// O elenco do Japão no gráfico alto: escolhe, para cada figurino do povo, uma das pessoas detalhadas (comum/gente.js), e faz as
// estampas dos quimonos. Sem as pessoas carregadas (gráficos leve e mínimo, ou falha), cast() devolve o figurino como veio.
import * as THREE from 'three';
import { hasPerson } from '../comum/gente.js';
import { dye } from '../roma/elenco.js';

export const CAST = ['aldeao', 'mercador', 'moca', 'senhora', 'samurai', 'sensei', 'ronin', 'daikan', 'lavrador', 'lavradora', 'peregrino', 'peregrino2', 'monge', 'kannushi', 'miko', 'garoto', 'avo'];
// os tons multiplicam a foto da pele (null = como está): do mais claro ao queimado de sol
const SKIN = [null, 0xf6ebe0, 0xe8d6c4, 0xffffff, 0xdcc6ae], TAN = [0xe6dccf, 0xd6c8b6, 0xeee4d8, 0xcdbca8];
const OBI = [0x1c1a1e, 0x3a2a1e, 0x24304a, 0x4a1f1c, 0x5a5040];

// as estampas: preto = o pano, branco = o desenho (cada quadro cobre ~35 cm)
const TEX = new Map();
function stencil(kind) {
  if (TEX.has(kind)) return TEX.get(kind);
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = x.strokeStyle = '#fff';
  if (kind === 'shima') for (let i = 0; i < 16; i++) { x.fillRect(i * 32 + 4, 0, 9, S); x.fillRect(i * 32 + 18, 0, 3, S); } // listras
  if (kind === 'komon') for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { x.beginPath(); x.arc(i * 16 + (j % 2) * 8 + 4, j * 16 + 8, 2.6, 0, 7); x.fill(); } // pontinhos
  if (kind === 'kasuri') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = i * 64 + (j % 2) * 32 + 16, b = j * 64 + 32; x.globalAlpha = 0.85; x.fillRect(a - 10, b - 3, 20, 6); x.fillRect(a - 3, b - 10, 6, 20); x.globalAlpha = 0.35; x.fillRect(a - 14, b - 2, 28, 4); x.fillRect(a - 2, b - 14, 4, 28); x.globalAlpha = 1; } // cruzinhas tingidas no fio
  if (kind === 'koshi') { x.globalAlpha = 0.5; for (let i = 0; i < 8; i++) { x.fillRect(i * 64 + 8, 0, 20, S); x.fillRect(0, i * 64 + 8, S, 20); x.fillRect(i * 64 + 40, 0, 4, S); x.fillRect(0, i * 64 + 40, S, 4); } x.globalAlpha = 1; } // xadrez
  if (kind === 'wave') { x.lineWidth = 3.2; for (let j = 9; j >= -1; j--) for (let i = -1; i < 9; i++) { const a = i * 64 + (j & 1) * 32, b = j * 32 + 64; for (let k = 0; k < 5; k++) { const bb = b + (j & 1 ? 0 : 0); for (const dy of [0, S]) { x.beginPath(); x.arc(a + 16, ((bb * 2) % S) + dy - S / 2, 32 - k * 7, Math.PI, 0); if (k === 0) { x.fillStyle = '#000'; x.fill(); } x.stroke(); } } } } // ondas (seigaiha)
  if (kind === 'asanoha') { x.lineWidth = 3; const w = 64, h = 128 / 2; for (let j = 0; j <= 8; j++) for (let i = -1; i <= 8; i++) { const a = i * w + (j % 2) * (w / 2), b = j * h; for (const [dx, dy] of [[w / 2, h / 3], [w / 2, -h / 3], [0, h * 2 / 3], [0, -h * 2 / 3], [-w / 2, h / 3], [-w / 2, -h / 3]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + dx, b + dy); x.stroke(); } for (const [dx, dy] of [[w / 2, h], [-w / 2, h], [w, 0]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + dx, b + dy); x.stroke(); } } } // folha de cânhamo
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; TEX.set(kind, t); return t;
}
const print = (kind, color) => { if (!kind || kind === 'plain') return null; const c = new THREE.Color(color || '#e8e0cc').lerp(new THREE.Color(0xa89878), 0.12).getHex(); return { key: kind + c, tex: stencil(kind), color: c }; };

let i = 0; const next = (list) => list[i++ % list.length];
// LEAN: o que é comprido vai inclinado para fora; SIZE: a gente da época era mais baixa que o explorador
const LEAN = [0.04, 0, 0.24], SIZE = { mulher: 0.9, homem: 0.94 };
function who(look, person, o = {}) {
  const f = /^(moca|senhora|lavradora|miko)$/.test(person), tan = /^(lavrador|peregrino|ronin)/.test(person), k = i++;
  const x = (o.extras ?? look.extras ?? []).filter((e) => e !== 'tenugui' && e !== 'eboshi'); // (o lenço e o chapéu de laca já vêm vestidos)
  return { ...look, person, female: f || undefined, tint: (tan ? TAN : SKIN)[(k * 3 + person.length) % (tan ? TAN : SKIN).length], linenTint: dye(look.cloth, 0.08), lean: LEAN, stride: f || /^(aldeao|mercador|monge|avo)$/.test(person) ? 0.55 : /^(samurai|sensei|ronin|daikan|kannushi)$/.test(person) ? 0.75 : 0,
    scale: look.height ? undefined : (f ? SIZE.mulher : SIZE.homem) * (0.985 + ((k * 7) % 5) * 0.011), dyes: { obi: look.obi ?? OBI[k % OBI.length], pattern: print(look.pattern, look.accent) }, ...o, extras: x };
}
const hak = (look) => ({ wrapTint: dye(look.hakama ?? 0x4a4a56, 0.08) }), coat = (look, c) => ({ wrapTint: dye(look.haoriColor ?? c, 0.08) });

export function cast(look) {
  if (!hasPerson('aldeao')) return look;
  const x = look.extras || [];
  if (look.person) return who(look, look.person, look.hakama != null ? hak(look) : look.haoriColor != null ? coat(look) : look.kesa != null ? { wrapTint: dye(look.kesa, 0.05) } : {});
  switch (look.outfit) {
    case 'kimono_f': return look.height ? who(look, 'garoto', { female: true }) : who(look, next(['moca', 'senhora', 'moca', 'moca', 'senhora']));
    case 'kimono': return look.height ? who(look, 'garoto') : look.haori ? who(look, 'mercador', coat(look)) : i % 5 === 3 ? who(look, 'avo', coat(look, next([0x3a3e36, 0x4a3a30, 0x2c3240]))) : who(look, 'aldeao');
    case 'merchant': return who(look, 'mercador', coat(look, 0x2a2a30));
    case 'samurai': return who(look, look.formal ? 'daikan' : look.hair === 'ronin' ? 'ronin' : look.beard === 'full' ? 'sensei' : look.beard ? 'ronin' : 'samurai', hak(look));
    case 'farmer': return look.female ? who(look, 'lavradora', { load: x.includes('basket_back') ? 'tea' : undefined }) : who(look, 'lavrador');
    case 'pilgrim': return who(look, next(['peregrino', 'peregrino2']));
    case 'monk': return look.beard ? who(look, 'avo', coat(look, 0x4a3a2a)) : who(look, 'monge', { wrapTint: dye(look.kesa ?? 0x7a5a2a, 0.05) });
    case 'kannushi': return who(look, look.female ? 'miko' : 'kannushi', hak(look));
  }
  return look;
}
