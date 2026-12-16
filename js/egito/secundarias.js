// Mênfis: bancos, estelas, fogos para acender e as missões secundárias.
// Moradores e pedidos são inventados; os costumes, não: as estelas com orelhas do templo de Ptah, o sistro das cantoras,
// a medida da cheia e o tratado com os hititas são conhecidos pela arqueologia.
import { column, TXT, hieroOk, FAMILY } from './hieroglifos.js';

const stone = (fn) => () => { const c = document.createElement('canvas'); c.width = 512; c.height = 788; if (hieroOk()) fn(c.getContext('2d')); return c; };
const INK = '#5a4026', RED = '#93452c', BLUE = '#33587e';
const glyph = (p, code, x, y, size, color, mirror) => { p.save(); p.translate(x, y); if (mirror) p.scale(-1, 1); p.font = `${size}px ${FAMILY}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = color; p.fillText(String.fromCodePoint(code), 0, 0); p.restore(); };

export const PLACES = {
  benches: [
    { x: 108, z: 19, ry: Math.PI / 2, thought: 'O rio passa devagar. Fiquei olhando a outra margem até esquecer que tinha pressa.' },
    { x: 46, z: 27, ry: 0, thought: 'Ninguém aqui corre. Discutem o preço de um peixe como se tivessem a tarde inteira. E têm.' },
    { x: -6, z: 9, ry: -Math.PI / 2, thought: 'À sombra das colunas o calor some. Quem desenhou este pátio sabia disso.' },
  ],
  plaques: [
    { id: 'orelhas', x: 16, z: -5.4, ry: 0, title: 'A estela das orelhas', era: 'Pátio do templo de Ptah · calcário',
      draw: stone((p) => { glyph(p, 0x13070, 256, 150, 190, BLUE); for (let r = 0; r < 3; r++) for (const [i, x] of [110, 206, 306, 402].entries()) glyph(p, 0x13088, x, 350 + r * 110, 100, r % 2 ? RED : INK, i > 1); column(p, TXT.ptah, 60, 60, 44, INK); column(p, TXT.senhorVerdade, 452, 60, 44, INK); }),
      text: 'Em Mênfis, Ptah tinha um título só dele: aquele que escuta as orações. Quem não podia passar do pátio deixava uma pedra com orelhas gravadas, para o deus ouvir melhor. Há estelas com duas orelhas e há estelas com dezenas.',
      foot: 'O arqueólogo Flinders Petrie encontrou muitas pedras assim ao escavar o templo de Ptah, no começo do século XX.' },
    { id: 'cheia', x: 111, z: 38, ry: -Math.PI / 2, title: 'A marca da cheia', era: 'Margem do Nilo · calcário',
      draw: stone((p) => { glyph(p, 0x13216, 256, 90, 150, BLUE); glyph(p, 0x13216, 256, 135, 150, BLUE); p.fillStyle = INK; for (let i = 0; i < 14; i++) { const y = 230 + i * 38; p.fillRect(70, y, i % 7 ? 70 : 150, 5); } column(p, [...TXT.deusPerfeito, ...TXT.prenome], 330, 240, 62, INK); column(p, TXT.vidaDominio, 430, 240, 62, RED); }),
      text: 'Todo ano alguém mede até onde a água subiu e manda gravar. Cheia baixa é fome. Cheia alta demais leva as casas e os diques. Pela marca da pedra os escribas já sabem, meses antes da colheita, quanto imposto vai dar para cobrar.',
      foot: 'O costume é antiquíssimo: a Pedra de Palermo já trazia a altura do Nilo, ano a ano, mais de mil anos antes de Ramsés.' },
    { id: 'tratado', x: 69, z: -80.5, ry: 0, title: 'A paz com os hititas', era: 'Porta do quartel · ano 21 de Ramsés II',
      draw: stone((p) => { glyph(p, 0x1301b, 150, 130, 170, RED, true); glyph(p, 0x13022, 362, 130, 170, BLUE); p.fillStyle = INK; p.fillRect(40, 232, 432, 5); for (const [i, t] of [TXT.prenome, TXT.oferenda, TXT.nome, TXT.deusPerfeito, TXT.vidaDominio].entries()) column(p, [...t, ...TXT.ptah], 92 + i * 82, 262, 56, INK); }),
      text: 'Depois de décadas de guerra, o rei do Egito e Hattusili, rei dos hititas, juraram paz. Nenhum dos dois atacaria o outro, e se um terceiro atacasse, um iria socorrer o outro. Os soldados de Mahu passam por aqui todos os dias sem ler.',
      foot: 'As cópias conhecidas ficam em Karnak e no Ramesseum, e a versão hitita, em tabuinhas de barro de Hattusa. Esta pedra em Mênfis é imaginada.' },
  ],
  torches: [{ id: 'av1', x: 28.5, z: -5.4 }, { id: 'av2', x: 28.5, z: 5.4 }, { id: 'av3', x: 46.5, z: -5.4 }, { id: 'av4', x: 46.5, z: 5.4 }],
};

export const DATA = {
  missions: [
    { id: 'sistro', title: 'O sistro de Nebet', giver: 'nebet', ask: 'A senhora está sem o seu sistro?',
      intro: ['Você reparou? Cantei a manhã inteira batendo palmas, para ninguém notar. O sistro era da minha mãe.', 'Ontem fui à margem esperar a barca com as flores do templo. Voltei com os braços cheios de lótus e sem ele. Deve ter ficado na areia, perto do cais de madeira, ao sul.'],
      yes: 'Eu procuro na margem.', yesSay: ['Que Hathor guie os seus olhos. É de bronze, com três varetas: se o vento bater, ele tilinta.'], no: 'Agora não posso.', noSay: ['Eu entendo. Então continuo batendo palmas.'], again: 'O sistro já apareceu?',
      steps: [{ id: 'achar', text: 'Procure o sistro de Nebet na margem do Nilo, perto do cais', find: { kind: 'sistro', name: 'o sistro', x: 105, z: 27, ry: 0.6, thought: 'Três varetas soltas num aro de bronze. É só isso, e é música.' } }],
      end: { who: 'nebet', label: 'Encontrei o seu sistro.', text: 'Devolva o sistro a Nebet, no pátio do templo', say: ['Escute! ...É ele. A vareta do meio sempre foi mais rouca.', 'Hoje canto com ele. Um hino pode ser oferecido a alguém. A quem ofereço este?'],
        choices: [
          { label: 'A Hathor, que cuidou dele.', flag: 'hino_hathor', say: ['Então vai para ela, a Dourada, senhora da música. Você fala como quem nasceu aqui.'] },
          { label: 'À minha terra, que perdeu os seus livros.', flag: 'hino_terra', say: ['Uma terra sem escritos... Como vocês guardam o nome dos mortos?', 'Vou cantar para ela. O que se canta não precisa de papiro.'] }] },
      diary: ['Nebet encontrou a nota certa na primeira batida. Fiquei no pátio até o fim do hino.'] },

    { id: 'recado', title: 'O recado de Hori', giver: 'hori', ask: 'O senhor parece preocupado.',
      intro: ['Dá para ver? Ontem uma corda arrebentou. O bloco desceu a rampa e pegou a perna de um homem meu, o Amenmose. Ele está vivo. Mas não anda.', 'Preciso de três coisas e não posso sair daqui. Que Merit mande pão para a turma parada. Que Mahu empreste uma corda do quartel. E que Khaemwaset saiba que a inscrição ficou pronta.', 'Só isso: a inscrição ficou pronta. Da corda, se puder, não conte a ele.'],
      yes: 'Levo os três recados.', yesSay: ['Os deuses lhe paguem. Merit está no mercado, Mahu no quartel e o sacerdote no templo.'], no: 'Não quero me meter nisso.', noSay: ['É justo. O problema é meu.'], again: 'Ainda precisa dos recados?',
      steps: [
        { id: 'merit', text: 'Peça a Merit pão para a turma de Hori', talk: 'merit', label: 'Hori pede pão para a turma.', say: ['Para a turma inteira? Então aconteceu alguma coisa. Hori nunca pede antes do dia do pagamento.', 'Diga que mando trinta pães hoje. E um pote de mel, que é bom para ferida. Não faça essa cara: quem pede pão assim tem gente machucada.'] },
        { id: 'mahu', text: 'Peça a Mahu uma corda nova para Hori', talk: 'mahu', label: 'Hori precisa de uma corda nova.', say: ['Corda de puxar carro aguenta pedra? Aguenta mais do que a dele, pelo visto.', 'Mando dois homens levarem. Soldado parado também estraga, como corda velha.'] },
        { id: 'khaem', text: 'Avise Khaemwaset que a inscrição de Hori ficou pronta', talk: 'khaemwaset', label: 'Trago um recado de Hori.', say: ['Do planalto? Diga. A inscrição com o nome do rei antigo ficou pronta?', 'Você hesitou. Há mais alguma coisa que eu deva saber?'],
          choices: [
            { label: 'Um homem se feriu. A corda arrebentou.', flag: 'contou_acidente', say: ['Hori pediu que não me contasse, não foi? Ele tem medo de que eu pare a obra.', 'Hoje mesmo vai um médico do templo. Pedra espera mil anos; uma perna, não. E a obra continua, com corda nova paga pelo templo.'] },
            { label: 'Não. A inscrição ficou pronta, é só isso.', flag: 'escondeu_acidente', say: ['Bom. Então o nome dele volta a ser lido. É para isso que servimos.', 'Você olhou para o chão ao responder. Guardo a pergunta para outro dia.'] }] },
      ],
      end: { who: 'hori', label: 'Os três recados foram dados.', text: 'Volte a Hori, no canteiro perto da Esfinge',
        say: (s) => (s.has('contou_acidente') ? ['O médico do templo chegou antes de você. Então você contou.', 'Passei a manhã com raiva. Aí vi o homem pôr a perna de Amenmose no lugar, com talas e mel. Vai andar torto, mas vai andar. Eu é que estava errado.'] : ['O pão chegou, a corda também. E o sacerdote?', 'Ele não sabe, então. Pus as talas eu mesmo, do jeito que vi fazerem. Espero que o osso pegue reto. Obrigado por guardar o meu pedido.']),
        choices: [
          { label: 'O senhor cuida da sua turma.', flag: 'hori_amigo', say: ['Eles puxam a pedra; eu só grito. Cuidar é o mínimo.'] },
          { label: 'Troque a corda antes, da próxima vez.', flag: 'hori_aviso', say: ['Eu sabia que ela estava gasta. Vou dormir com isso. Agora olho todas, uma por uma, antes do sol.'] }] },
      diary: (s) => (s.has('contou_acidente') ? ['Contei o que Hori pediu para não contar. Amenmose vai andar.'] : ['Guardei o segredo de Hori. Não sei se fiz bem a Amenmose.']) },

    { id: 'fogos', title: 'Os fogos da avenida', giver: 'khaemwaset', ask: 'Os braseiros da avenida estão apagados.',
      intro: ['Estão. O rapaz que cuida deles foi ajudar o pai no campo. Esta noite os sacerdotes saem em procissão, e o deus não deve andar no escuro.'],
      yes: 'Eu acendo os braseiros.', yesSay: ['São quatro, entre as esfinges, na frente do pilone. O óleo já está posto.'], no: 'Talvez mais tarde.', noSay: ['A noite ainda demora.'], again: 'Os braseiros ainda estão apagados?',
      steps: [{ id: 'acender', text: 'Acenda os quatro braseiros da avenida das esfinges', light: ['av1', 'av2', 'av3', 'av4'] }],
      end: { who: 'khaemwaset', label: 'A avenida está acesa.', text: 'Conte a Khaemwaset que a avenida está acesa', say: ['Vi daqui a claridade. Agora as esfinges têm sombra, e parecem respirar.', 'Um fogo aceso por um estrangeiro vale o mesmo. O deus não pergunta de onde vem a luz.'] },
      diary: ['Acendi quatro fogos entre as esfinges. Ninguém me disse que eu não podia.'] },
  ],
  greets: [
    { who: 'nebet', flag: 'sistro_feita', text: 'Ouça como ele soa hoje! Desde que você o trouxe, não o largo nem para dormir.' },
    { who: 'khaemwaset', flag: 'hino_terra', text: 'Paz, viajante. Nebet cantou hoje um hino que eu não conhecia, para uma terra que perdeu os seus livros. Reconheci você nele. Eu também passo a vida atrás de nomes quase apagados.' },
    { who: 'khaemwaset', flag: 'contou_acidente', text: 'Paz, viajante. O homem de Hori já está sentado e reclamando da comida: vai ficar bom. Obrigado por me dizer o que me esconderam.' },
    { who: 'khaemwaset', flag: 'escondeu_acidente', text: 'Paz, viajante. Soube por outros que um homem se feriu no planalto. Você sabia, e não me disse. Não estou zangado. Da próxima vez, diga.' },
    { who: 'hori', flag: 'recado_feita', not: 'escondeu_acidente', text: 'Olhe quem voltou! Amenmose manda lembranças: já anda com um bastão e dá ordens em todo mundo.' },
    { who: 'hori', flag: 'escondeu_acidente', text: 'Você de novo. Amenmose ainda sente dor à noite. Talvez eu devesse ter deixado você contar.' },
  ],
};
