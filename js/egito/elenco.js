// O elenco de Mênfis no gráfico alto: escolhe, para cada figurino do povo, uma das pessoas detalhadas (comum/gente.js).
// Quando elas não foram carregadas (gráficos leve e mínimo, ou falha), o campo "person" é ignorado e o boneco comum segue valendo.
export const CAST = ['escriba', 'mulher', 'trabalhador', 'soldado', 'sacerdote', 'homem2', 'homem3', 'velho', 'mulher2', 'mulher3', 'rainha', 'farao', 'homem4', 'crianca'];
// (os tons multiplicam a foto: 0xffffff = como está)
const SKIN = [null, 0xe6dcd4, 0xd2c2b6, 0xfff0e2, 0xbfae9f], LINEN = [null, 0xe8dcc6, 0xd6c7a8, 0xfffaf0, 0xc9b795];
// (a foto da pele destes é clara; os egípcios do vale iam do moreno ao negro)
const FAIR = /escriba|homem2|homem4|velho|^mulher$|mulher3|rainha|farao|crianca|sacerdote/, BROWN = [0xd6bfa6, 0xc8ad93, 0xbb9d82, 0xdfcab3, 0xad8e74];
const tone = (p, k) => (FAIR.test(p) ? BROWN : SKIN)[k % 5];
let i = 0; const next = (list) => list[i++ % list.length];

export function cast(look) {
  if (look.person) return look;
  const fan = look.extras?.includes('flabellum'), old = (p) => ({ ...look, person: p, tint: tone(p, i * 3), linenTint: LINEN[(i * 2) % 5] });
  switch (look.outfit) {
    case 'pharaoh': return { ...look, person: 'farao', tint: BROWN[1] };
    case 'priest': return { ...look, person: 'sacerdote' };
    case 'soldier': return look.collar === 'royal' ? { ...look, person: 'escriba', tint: BROWN[0] } : { ...old('soldado'), linenTint: null, scale: 1 + (i++ % 3) * 0.015 };
    case 'dress': if (look.hair === 'queen') return { ...look, person: 'rainha', female: true, tint: BROWN[3] };
      return { ...old(look.hair === 'khat' ? 'mulher3' : next(['mulher', 'mulher2', 'mulher3', 'mulher2'])), female: true };
    case 'longkilt': if (look.hair === 'bald') return old('sacerdote'); return old(fan || look.collar ? 'escriba' : next(['escriba', 'homem4']));
    case 'kilt': return old(next(['homem2', 'homem4', 'homem3', 'escriba', 'velho']));
    case 'child': return { ...old('crianca') };
    case 'worker': return old(next(['trabalhador', 'homem2', 'homem4', 'trabalhador', 'homem3']));
  }
  return look;
}
