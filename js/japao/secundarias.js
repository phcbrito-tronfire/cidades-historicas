// Japão de Edo: bancos, tábuas de decretos (kōsatsu), lanternas de pedra e as missões secundárias. Os pedidos são
// inventados; os textos das tábuas, a proibição às mulheres no Fuji, as confrarias e as escolas de templo são reais.
import { board, carve } from '../comum/inscricoes.js';
const KANJI = "'Yu Mincho', 'MS Mincho', 'Hiragino Mincho ProN', 'Noto Serif JP', serif", WOOD = { bg: '#b08a5c', grain: '#5a3c20', font: KANJI, w: 832, h: 452, vertical: true, ink: '#140e08' };
const FUJI = (x, z) => Math.atan2(60 - x, 2160 - z);

export const PLACES = {
  benches: [
    { x: 36.6, z: -243, ry: 0, thought: 'A rua inteira aponta para a montanha. Todo mundo que passa olha para ela, até quem mora aqui.' },
    { x: 310, z: -119, ry: FUJI(310, -119), thought: 'Um monge varre o pátio já varrido. Fiquei olhando até entender que não é pelas folhas.' },
    { x: -116, z: -521, ry: -2.3, thought: 'No lago a montanha aparece de cabeça para baixo. Um peixe pula, e ela se desmancha.' },
  ],
  plaques: [
    { id: 'kirishitan', tag: 'Tábua de decretos', x: 35, z: -289.5, ry: Math.PI / 2, title: 'A fé proibida', era: 'Kōsatsu · decreto do xogunato, 1711',
      draw: () => board({ ...WOOD, size: 41, top: 58, gap: 1.5, lines: ['　定', 'きりしたん宗門は', '累年御制禁たり', '自然不審なるもの', 'これあらば申出べし', '御褒美として', 'ばてれんの訴人', '　　銀五百枚', 'いるまんの訴人', '　　銀三百枚', '　　　奉行'] }),
      text: 'A tábua diz que a religião dos cristãos é proibida há muitos anos, e que quem souber de alguém suspeito deve avisar. Depois vem a tabela: quinhentas moedas de prata por um padre, trezentas por um irmão. Na rua, ninguém para para ler. Todos sabem de cor.',
      foot: 'Tábuas como esta ficaram na entrada de quase todas as vilas do Japão até 1873.' },
    { id: 'nyonin', tag: 'Tábua de decretos', x: 44.6, z: 131.5, ry: Math.PI, title: 'Até onde as mulheres podem subir', era: 'Começo da trilha do Fuji',
      draw: () => board({ ...WOOD, size: 58, top: 80, gap: 1.6, lines: ['　定', '富士山', '女人禁制', '二合目より', '上へ登る', 'べからず'] }),
      text: 'Daqui para cima a montanha é dos homens. As mulheres podem ir só até a segunda estação e rezar de lá. Em alguns anos do calendário a regra afrouxa um pouco. Na vila, muitas mães veem a fila de tochas subir e contam uma por uma.',
      foot: 'A proibição acabou em 1872. Em 1832, uma mulher chamada Takayama Tatsu chegou ao cume vestida de homem.' },
    { id: 'kunshu', tag: 'Pedra do portão', shape: 'pilar', x: 254, z: -104.6, ry: -Math.PI / 2, title: 'Nem alho nem saquê', era: 'Entrada do templo zen',
      draw: () => carve({ w: 160, h: 700, font: KANJI, size: 82, top: 80, vertical: true, ink: '#23211d', lines: ['不許葷酒入山門'] }),
      text: 'Sete sinais numa pedra em pé: não é permitido passar deste portão com saquê nem com alho, cebola e outras ervas de cheiro forte. Dizem que umas acendem a raiva e o outro apaga a atenção.',
      foot: 'Pedras assim continuam na porta de muitos templos zen do Japão.' },
  ],
  torches: [{ id: 'to1', x: 35.2, z: 82.6 }, { id: 'to2', x: 44.8, z: 82.6 }, { id: 'to3', x: 35.2, z: 90 }, { id: 'to4', x: 44.8, z: 90 }],
};

export const DATA = {
  missions: [
    { id: 'nomes', title: 'O caderno dos que ficaram', giver: 'sendatsu', ask: 'Falta alguém na sua confraria?',
      intro: ['Falta um caderno. Somos doze aqui, mas a confraria tem quarenta e sete nomes. Os outros pagaram a moeda todo mês, e o sorteio não os escolheu.', 'Eu levo os nomes escritos e leio um por um lá em cima, quando o sol nasce. É assim que eles sobem. Ontem fui até a casa de chá da trilha ver o tempo, e o caderno ficou por lá.'],
      yes: 'Eu subo e procuro.', yesSay: ['É pequeno, de capa azul. Siga a trilha atrás do santuário.'], no: 'A trilha é longa para mim.', noSay: ['Então tentarei lembrar. Quarenta e sete nomes... vou errar algum.'], again: 'O caderno ainda está perdido?',
      steps: [{ id: 'achar', text: 'Procure o caderno de Kihei perto da casa de chá da trilha', find: { kind: 'caderno', name: 'o caderno', x: 40, z: 303, ry: 0.3, thought: 'Quarenta e sete nomes, em letra miúda. Gente que nunca vai ver a montanha de perto, e mesmo assim sobe.' } }],
      end: { who: 'sendatsu', label: 'Achei o caderno.', text: 'Devolva o caderno a Kihei, no santuário', say: ['Seco, e com todas as folhas! Na de trás sobrou uma linha em branco.', 'Quem carrega o caderno tem direito a ela. Quer escrever um nome para eu ler no cume?'],
        choices: [
          { label: 'Escreva: "os que esqueceram".', flag: 'nome_esquecidos', say: ['"Os que esqueceram"... É muita gente numa linha só.', 'Vou ler por último, devagar. A montanha escuta até nome sem dono.'] },
          { label: 'Deixe em branco, para quem vier depois.', flag: 'nome_branco', say: ['Uma linha guardada. Então na hora do sol vou fazer um silêncio do tamanho de um nome.'] }] },
      diary: ['Ele sobe carregando quem ficou. Eu também vim assim.'] },

    { id: 'mestre', title: 'Um mestre para as crianças', giver: 'ronin', ask: 'O senhor gosta de ensinar?',
      intro: ['É a única coisa que faço sem vergonha. Ensino seis crianças, na sombra, quando não chove. Queria uma sala.', 'O templo da colina tem uma, vazia. Mas o monge só aceita um homem de fora se gente da vila falar por ele. Eu não sei pedir. Nasci samurai; não me ensinaram.'],
      yes: 'Eu peço pelo senhor.', yesSay: ['...Fale com Ochiyo, da casa de chá, com Tanabe, o oshi, e depois com o monge Sōen. Se disserem não, diga que nunca perguntei.'], no: 'O senhor mesmo devia pedir.', noSay: ['Devia. Muitas coisas deviam.'], again: 'O senhor ainda quer a sala?',
      steps: [
        { id: 'chaya', text: 'Pergunte a Ochiyo se ela fala a favor de Kanbei', talk: 'chaya', label: 'O que acha de Kanbei, o rōnin?', say: ['Kanbei? Paga o chá com lições: meu neto já lê os preços da tábua. Agora me corrige na frente dos fregueses!', 'Falo por ele, sim. Quem tem paciência com aquele menino tem paciência com qualquer um.'] },
        { id: 'oshi', text: 'Pergunte a Tanabe se ele fala a favor de Kanbei', talk: 'oshi', label: 'O senhor falaria a favor de Kanbei?', say: ['O homem das duas espadas. Hospedo peregrinos de toda parte, e um oshi responde por quem recomenda.', 'Seja franco comigo. Há alguma coisa contra ele?'],
          choices: [
            { label: 'O governo vigia os rōnin. Ele também.', flag: 'franco_kanbei', say: ['Eu sei. Queria ver se você me diria. Um homem vigiado que fica na mesma vila, ensinando crianças, não está fugindo de nada.', 'Falo por ele. E por você.'] },
            { label: 'Nada. É um homem bom.', flag: 'calou_kanbei', say: ['Bom, é. "Nada" é que é palavra grande demais.', 'Falo por ele assim mesmo. Mas da próxima vez me conte tudo: eu ia descobrir.'] }] },
        { id: 'monge', after: 'oshi', text: 'Peça ao monge Sōen a sala do templo', talk: 'monge', label: 'Venho pedir a sala vazia para uma escola.', say: ['Tanabe já mandou recado a favor dele. É bastante gente por um homem que diz não ter ninguém.', 'A sala está vazia há três invernos. Uma sala vazia também ensina, mas só uma lição. Pode levar a chave.'] },
      ],
      end: { who: 'ronin', label: 'O monge entregou a chave.', text: 'Leve a notícia a Kanbei, na casa de chá', say: ['A chave. ...Desculpe. Entrou poeira.', 'Vou precisar de um lugar para deixar as espadas. Elas assustam os menores.'] },
      diary: ['Kanbei vai deixar as espadas na porta da sala. Disse que era poeira nos olhos.'] },

    { id: 'lanternas', title: 'As lanternas do santuário', giver: 'kannushi', ask: 'As lanternas do pátio não se acendem?',
      intro: ['Acendem-se quando há quem as acenda. Meu ajudante subiu com os peregrinos, e eu não devo deixar o salão.', 'São quatro, de pedra, no caminho entre o portão e o salão. A luz mostra aos kami que há gente aqui.'],
      yes: 'Eu acendo as quatro.', yesSay: ['Lave as mãos na fonte antes. E não sopre a chama: abane com a mão.'], no: 'Talvez mais tarde.', noSay: ['Elas esperam desde antes de nós.'], again: 'As lanternas ainda estão apagadas?',
      steps: [{ id: 'acender', text: 'Acenda as quatro lanternas de pedra do santuário', light: ['to1', 'to2', 'to3', 'to4'] }],
      end: { who: 'kannushi', label: 'As quatro estão acesas.', text: 'Conte ao sacerdote, diante do salão', say: ['Vi as sombras se moverem no papel das portas. Há dois verões que eu não via o caminho inteiro.', 'Quem acende uma lanterna ilumina também o próprio rosto. Meu pai dizia isso para eu não reclamar do serviço.'] },
      diary: ['Quatro luzes dentro da pedra. O caminho ficou mais curto.'] },
  ],
  greets: [
    { who: 'sendatsu', flag: 'nome_esquecidos', text: 'Você voltou! Treino a leitura todas as noites. Quarenta e sete nomes e, no fim, "os que esqueceram". Sempre paro um pouco antes desse.' },
    { who: 'sendatsu', flag: 'nome_branco', text: 'Você voltou! Os companheiros perguntaram da linha em branco. Eu disse que é de alguém que ainda não chegou.' },
    { who: 'eremita', flag: 'nome_esquecidos', text: 'Subiu até aqui... Ouvi falar de você. Os de Edo leram uma lista na borda, e o último nome não era de ninguém. Gostei desse.' },
    { who: 'ronin', flag: 'mestre_feita', text: 'Hoje escrevemos "montanha". Três traços em pé e um deitado. Onze crianças, e nenhuma teve medo de mim.' },
    { who: 'chaya', flag: 'mestre_feita', text: 'Sente-se, sente-se! Meu neto vai à escola do templo agora. Escreveu o meu nome. Eu nunca tinha visto como ele é.' },
    { who: 'kannushi', flag: 'lanternas_feita', text: 'Bem-vindo de volta ao santuário. O caminho continua aceso. Os corvos estranharam; os peregrinos, não.' },
  ],
};
