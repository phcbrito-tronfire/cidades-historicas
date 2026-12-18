// O elenco de Roma no gráfico alto: escolhe, para cada figurino do povo, uma das pessoas detalhadas (comum/gente.js).
// Quando elas não foram carregadas (gráficos leve e mínimo, ou falha), o campo "person" é ignorado e o boneco comum segue valendo.
import * as THREE from 'three';

export const CAST = ['romano', 'romano2', 'togado', 'senador', 'magistrado', 'arquiteto', 'romana', 'romana2', 'vestal', 'menino', 'legionario'];
// os tons multiplicam a foto da pele (0xffffff = como está): do mais claro ao moreno, e alguns africanos e sírios da capital
const SKIN = [null, 0xf2e2d4, 0xdcc6b2, 0xffffff, 0xc4a88e, 0xe8d4c2, 0x9c7c62];
// a lã das túnicas é crua (0xdbd1b8); a cor do figurino vira a tinta que falta para chegar nela, sempre um pouco gasta
const WOOL = new THREE.Color().setRGB(0.86, 0.82, 0.72), dyed = new Map();
export function dye(color, fade = 0.12) {
  if (color == null) return null; const k = color + '/' + fade; if (dyed.has(k)) return dyed.get(k);
  const c = new THREE.Color(color).lerp(new THREE.Color(0xb8a888), fade), q = (a, b) => Math.min(1, a / b);
  c.setRGB(q(c.r, WOOL.r), q(c.g, WOOL.g), q(c.b, WOOL.b)); dyed.set(k, c.getHex()); return dyed.get(k);
}
let i = 0; const next = (list) => list[i++ % list.length];
const who = (look, person, o = {}) => ({ ...look, person, tint: SKIN[(i * 3 + person.length) % SKIN.length], linenTint: dye(look.cloth), scale: look.height ? undefined : 0.97 + ((i * 7) % 5) * 0.014, ...o });

export function cast(look) {
  if (look.person) return { ...look, linenTint: null, female: look.person === 'vestal', wrapTint: look.person === 'arquiteto' ? 0xe2d2ae : null }; // (os personagens com nome têm o seu próprio rosto: dialogues.js)
  const x = look.extras || [];
  if (x.includes('lorica') || (x.includes('galea') && look.outfit === 'chiton')) return who(look, 'legionario', { scale: 1 + (i++ % 4) * 0.012 });
  switch (look.outfit) {
    // a toga é de lã branca; quem manda tem a barra púrpura
    case 'himation': if (look.border === 0x6a1a4a) return who(look, next(['senador', 'magistrado']), { linenTint: null });
      return look.beard === 'full' ? who(look, 'arquiteto', { linenTint: null, wrapTint: dye(look.cloth, 0) }) : who(look, 'togado', { linenTint: null, wrapTint: next([null, 0xf2ead8, 0xe6dcc4]) });
    case 'peplos': return look.hair === 'veil' ? who(look, 'romana2', { female: true, wrapTint: dye(look.veilColor) }) : who(look, 'romana', { female: true });
    case 'child': return who(look, 'menino');
    case 'chiton': if (look.height && look.height < 1.4) { i++; return who(look, 'menino', { extras: [...x, 'bulla'], scale: undefined }); }
      return who(look, look.beard === 'full' ? 'romano2' : next(['romano', 'romano2', 'romano']));
    case 'hoplite': return who(look, 'legionario', { extras: ['galea', 'spear', 'scutum'] }); // (a guarda dos navios)
    case 'exomis': return who(look, next(['romano', 'romano2']));
  }
  return look; // (gladiadores: continuam os de sempre, com as armas e os elmos deles)
}
