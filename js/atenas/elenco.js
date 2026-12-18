// O elenco de Atenas no gráfico alto: escolhe, para cada figurino do povo, uma das pessoas detalhadas (comum/gente.js).
// Quando elas não foram carregadas (gráficos leve e mínimo, ou falha), o campo "person" é ignorado e o boneco comum segue valendo.
import { dye } from '../roma/elenco.js';

export const CAST = ['cidadao', 'cidadao2', 'anciao', 'socrates', 'pericles', 'jovem', 'operario', 'fidias', 'ateniense', 'ateniense2', 'sacerdotisa', 'aspasia', 'hoplita', 'menino'];
// os tons multiplicam a foto da pele (0xffffff = como está): do mais claro ao queimado de sol
const SKIN = [null, 0xf4e6da, 0xe2cdb8, 0xffffff, 0xd0b496, 0xeedccb], TAN = [0xe2eef8, 0xd2dadf, 0xe8f0f6, 0xc6ccce]; // (TAN: a pele queimada de sol dos trabalhadores, sem avermelhar)
// o manto: branco cru, creme, e os tingidos de sempre (açafrão, ferrugem, azul, oliva), gastos de sol
const WRAP = [null, 0xf2ead8, 0xe2d4b6, 0xc9a24e, 0xb06a3c, 0x5f7896, 0xd8c8a4, 0x7d8258, 0x9a8468, 0xa8493a];
let i = 0; const next = (list) => list[i++ % list.length];
const who = (look, person, o = {}) => ({ ...look, person, tint: person === 'operario' ? TAN[i % TAN.length] : SKIN[(i * 3 + person.length) % SKIN.length], linenTint: dye(look.cloth, 0.2), scale: look.height ? undefined : 0.97 + ((i * 7) % 5) * 0.014, ...o });

export function cast(look) {
  if (look.person) return { ...look, tint: look.person === 'operario' ? TAN[0] : undefined, linenTint: /^(ateniense|operario|fidias|sacerdotisa)/.test(look.person) ? dye(look.cloth, 0.15) : null, wrapTint: look.wrap ? dye(look.wrap, 0.1) : null, female: /^(aten|sacer|asp)/.test(look.person) }; // (os personagens com nome: dialogues.js)
  const x = look.extras || [];
  switch (look.outfit) {
    case 'himation': if (x.includes('diadem') || look.hairColor === 0x8a8a82 || look.hairColor === 0xd8d8d0) return who(look, 'anciao', { linenTint: null, wrapTint: x.includes('diadem') ? null : dye(next(WRAP), 0.1), extras: x.filter((e) => e !== 'diadem') });
      return who(look, next(['cidadao', 'cidadao2', 'cidadao']), { linenTint: null, wrapTint: next(WRAP) && dye(WRAP[i % WRAP.length] ?? 0xf2ead8, 0.1) });
    case 'chiton': if (look.height && look.height < 1.4) { i++; return who(look, 'menino', { scale: undefined }); }
      return look.beard ? who(look, 'cidadao2', { linenTint: null, wrapTint: dye(look.cloth, 0.2) }) : who(look, 'jovem');
    case 'peplos': return look.hair === 'veil' ? who(look, 'ateniense2', { female: true, wrapTint: dye(look.veilColor, 0.1) }) : who(look, 'ateniense', { female: true });
    case 'exomis': return who(look, next(['operario', 'operario', 'fidias', 'operario']));
    case 'hoplite': return who(look, 'hoplita', { extras: ['spear', 'aspis'], lean: [0.04, 0, 0.24], scale: 1 + (i++ % 4) * 0.012 });
  }
  return look;
}
