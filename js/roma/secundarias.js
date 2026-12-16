// Roma: bancos, avisos públicos, fogos para acender e as missões secundárias. Os pedidos são inventados; as figuras de
// Nêmesis dos gladiadores, os sete selos dos testamentos, as Acta Diurna e a lei das carroças são conhecidos.
import { board } from '../comum/inscricoes.js';
const LATIN = "Cinzel, 'Times New Roman', serif", WHITE = { bg: '#e4dcc8', grain: '#8a7a5c', font: LATIN, w: 768, h: 532 };

export const PLACES = {
  benches: [
    { x: -230, z: -47.5, ry: 0, thought: 'Todo mundo atravessa o Fórum com pressa, como se Roma fosse acabar hoje.' },
    { x: -104, z: 12, ry: Math.PI / 2, thought: 'A água da fonte sua no cone de pedra, e atrás dela o anfiteatro. Aqui tudo é feito para se sentir pequeno.' },
    { x: -451.5, z: 302, ry: Math.PI / 2, thought: 'Azeite, peixe, couro molhado. Um mercado cheira igual em qualquer século.' },
  ],
  plaques: [
    { id: 'acta', tag: 'Aviso público', x: -262, z: -48.5, ry: 0, title: 'Acta Diurna', era: 'Fórum Romano · tábua caiada',
      draw: () => board({ ...WHITE, size: 36, top: 62, align: 'left', ink: '#2a1c12', lines: [{ t: 'ACTA · DIVRNA', k: 1.4 }, 'IMP · TRAIANO · AVG · IN · ORIENTE', 'PVERI · NATI · ROMAE · XXX · PVELLAE · XL', 'FRVMENTVM · EX · AEGYPTO · OSTIAM', 'MVNVS · GLADIATORVM · IN · AMPHITHEATRO', 'INCENDIVM · IN · SVBVRA · EXSTINCTVM', 'FVNVS · SENATORIS'] }),
      text: 'As notícias do dia, escritas à mão e trocadas sempre: quem nasceu, que navio chegou com trigo, que luta vai haver, onde pegou fogo. Quem sabe ler lê em voz alta para os outros. Há gente que copia tudo e manda por carta às províncias.',
      foot: 'Júlio César mandou publicá-las em 59 a.C. Nenhuma tábua chegou até hoje: sabemos delas por Suetônio, Tácito e até por uma paródia de Petrônio. O texto desta é imaginado.' },
    { id: 'carrocas', tag: 'Aviso público', x: -107, z: 5.6, ry: Math.PI / 2, title: 'Proibido carroça durante o dia', era: 'Rua do anfiteatro · lei do tempo de Júlio César',
      draw: () => board({ ...WHITE, size: 38, top: 66, ink: '#8a1f16', lines: [{ t: 'QVAE · VIAE · IN · VRBE · SVNT', k: 1.15 }, 'NEQVIS · PLOSTRVM · INTERDIV', 'POST · SOLEM · ORTVM', 'NEVE · ANTE · HORAM · X · DIEI', 'DVCITO · AGITO', 'EXTRA · QVAM · QVOD · AEDIVM', 'SACRARVM · CAVSSA'] }),
      text: 'Do nascer do sol até a décima hora, nenhuma carroça roda nas ruas de Roma. Passam só as das vestais, as das procissões e as que levam pedra para os templos. O resto entra de noite. É por isso que aqui ninguém dorme: o barulho das rodas começa quando a cidade se deita.',
      foot: 'O texto da lei foi achado numa placa de bronze em Heracleia, no sul da Itália, hoje no Museu Arqueológico de Nápoles.' },
    { id: 'coluna', fixed: true, point: true, x: -243, z: -211.2, ry: 0, title: 'A inscrição da Coluna de Trajano', era: 'Fórum de Trajano · 113 d.C.',
      text: 'SENATVS POPVLVSQVE ROMANVS... O Senado e o povo de Roma dedicam a coluna ao imperador Trajano, "para mostrar de que altura eram o monte e o lugar removidos por obras tão grandes". Havia um morro aqui. Tiraram o morro, e a coluna tem a altura dele.',
      foot: 'A coluna continua de pé, com a inscrição. As letras dela, tão bem desenhadas, ainda servem de modelo para fontes de computador.' },
  ],
  torches: [{ id: 'cl1', x: -99.5, z: 1.5 }, { id: 'cl2', x: -99.5, z: 19.5 }, { id: 'cl3', x: -88, z: -13.5 }, { id: 'cl4', x: -91, z: 24.5 }],
};

export const DATA = {
  missions: [
    { id: 'nemesis', title: 'A figura de Nêmesis', giver: 'vero', ask: 'Perdeu alguma coisa?',
      intro: ['Fala baixo. Perdi a minha Nêmesis: uma figurinha de barro, com asas. A deusa que decide quem cai. Nunca entrei na arena sem ela.', 'Lavei o rosto hoje cedo na fonte grande, a do cone que pinga, do lado de fora. Só pode ter ficado lá. E não conte a Domício, o meu lanista. Ele vende mirmilão nervoso pela metade do preço.'],
      yes: 'Eu trago a figura.', yesSay: ['Depressa, então. Antes que chamem o meu nome.'], no: 'Não vai dar.', noSay: ['Então rezo sem ela. Já vi dar errado.'], again: 'Ainda está sem a sua Nêmesis?',
      steps: [
        { id: 'achar', text: 'Procure a figura de Nêmesis junto à fonte Meta Sudans', find: { kind: 'nemesis', name: 'a figura de Nêmesis', x: -75.5, z: 13, ry: 0.5, thought: 'Cabe na mão e pesa quase nada. Um homem daquele tamanho precisa disto para respirar.' } },
        { id: 'domicio', after: 'achar', text: 'Domício, na entrada oeste, viu você com a figura', talk: 'domicio', label: '(Mostrar a figura que você achou)', say: ['Uma Nêmesis de barro. Conheço essa: é do Vero. Ele esqueceu, foi? Está com medo?', 'Pode dizer. Tenho um comprador de Cápua perguntando por ele.'],
          choices: [
            { label: 'Ele está calmo. Eu é que achei bonita.', flag: 'protegeu_vero', say: ['Hum. Mente mal, mas mente a favor dos meus. Gosto disso.', 'Leve a ele. E diga que o comprador de Cápua foi embora.'] },
            { label: 'Está nervoso, sim.', flag: 'entregou_vero', say: ['Sabia. Nove lutas e ainda treme. Vou pensar na oferta de Cápua.', 'Leve a figura. Homem com fé apanha menos.'] }] },
      ],
      end: { who: 'vero', label: 'Aqui está a sua Nêmesis.', text: 'Leve a figura a Vero, no hipogeu',
        say: (s) => (s.has('protegeu_vero') ? ['Minha menina! ...E Domício passou aqui agora mesmo, me bateu no ombro e disse "boa luta". Ele nunca faz isso. O que você falou para ele?'] : ['Minha menina! ...Domício passou aqui. Falou de Cápua, de um comprador. Você contou que eu estava com medo.', 'Não faz mal. Estou mesmo. Agora pelo menos estou com ela.']),
        choices: (s) => (s.has('protegeu_vero') ? [{ label: 'Nada. Só que você estava calmo.', say: ['Então você mentiu por mim. Se eu ganhar o rudis, a primeira taça é sua.'] }] : [{ label: 'Me desculpe, Vero.', flag: 'pediu_desculpa', say: ['Você não vive aqui. Não tinha como saber o que custa uma palavra. Vá, e torça por mim.'] }, { label: 'Ele ia descobrir de qualquer jeito.', say: ['Ia. Mas não hoje.'] }]) },
      diary: (s) => (s.has('protegeu_vero') ? ['Menti para um dono de homens. Não me arrependo.'] : ['Aqui uma palavra minha pode mudar o dono de uma pessoa.']) },

    { id: 'selos', title: 'Os selos do testamento', giver: 'cornelia', ask: 'O que são essas tabuinhas lacradas?',
      intro: ['Um testamento. As pessoas confiam os delas a nós, porque ninguém ousa invadir a casa de Vesta. Este é de uma viúva da Subura, e faltam três selos.', 'A lei pede sete testemunhas. Quatro já marcaram a cera. Leve as tabuinhas a Apolodoro, a Tácito e ao centurião Lúcio. Cada um põe o anel e mais nada: ninguém precisa saber o que está escrito dentro.'],
      yes: 'Levo as tabuinhas.', yesSay: ['Com as duas mãos. A vontade de uma pessoa cabe aí dentro.'], no: 'É responsabilidade demais.', noSay: ['É. Por isso perguntei.'], again: 'Ainda faltam os três selos?',
      steps: [
        { id: 'apolodoro', text: 'Peça o selo de Apolodoro, no Fórum', talk: 'apolodoro', label: 'Cornélia pede o seu selo num testamento.', say: ['Dê aqui. Meu anel tem um compasso; não confunda com o de um carpinteiro.', 'Pronto. Um testamento é como uma fundação: se fizerem mal, tudo que vem em cima racha.'] },
        { id: 'tacito', text: 'Peça o selo de Tácito, junto à Cúria', talk: 'tacito', label: 'Cornélia pede o seu selo num testamento.', say: ['Uma viúva da Subura? Conte-me: o que ela deixa, e a quem? Coleciono essas coisas. Um dia alguém vai querer saber como vivia quem não foi imperador.'],
          choices: [
            { label: 'A vestal pediu segredo.', flag: 'guardou_testamento', say: ['Então guardou. Raro em Roma, onde segredo se vende por taça de vinho. Aqui está o meu selo, e o meu respeito.'] },
            { label: 'Parece que deixa tudo a uma escrava, que fica livre.', flag: 'contou_testamento', say: ['Ah. Essa frase vale mais que dez batalhas. Não escreverei o nome.', 'Mas foi um segredo que lhe confiaram, e você o abriu na primeira pergunta. Guarde isso também.'] }] },
        { id: 'lucio', text: 'Peça o selo de Lúcio, na entrada leste do Coliseu', talk: 'lucio', label: 'Cornélia pede o seu selo num testamento.', say: ['Testamento? O meu está feito desde a Dácia. Todo soldado faz o dele na véspera.', 'Pronto, marcado. Diga à vestal que centurião não lê o que assina. É quase um lema da legião.'] },
      ],
      end: { who: 'cornelia', label: 'Os sete selos estão completos.', text: 'Devolva o testamento a Cornélia, no templo de Vesta',
        say: (s) => (s.has('contou_testamento') ? ['Sete. ...Tácito mandou um bilhete, elogiando a viúva. Como ele soube da escrava?', 'Não responda. O testamento vale do mesmo jeito. O que perdeu um selo foi a minha confiança.'] : ['Sete, todos inteiros. E Tácito me mandou dizer que tentou arrancar o segredo e não conseguiu.', 'Amanhã cedo uma mulher da Subura vai acordar livre, e ainda não sabe. Nós dois sabemos.']) },
      diary: (s) => (s.has('contou_testamento') ? ['Falei o que não devia, e para o homem que escreve tudo.'] : ['Sete anéis na cera. Uma mulher vai acordar livre amanhã, e eu ajudei a carregar isso.']) },

    { id: 'ronda', title: 'A ronda do anfiteatro', giver: 'lucio', ask: 'A praça da fonte fica escura à noite?',
      intro: ['Escura como poço. E quando a luta acaba, saem cinquenta mil pessoas de uma vez. Gente pisada, bolsa cortada.', 'Há quatro candelabros em volta da fonte, e o homem que os acende foi emprestado aos vigias, por causa do fogo na Subura.'],
      yes: 'Eu acendo os quatro.', yesSay: ['Ótimo. Comece pelo lado da Via Sacra.'], no: 'Não agora.', noSay: ['Então ande com a mão na bolsa.'], again: 'Os candelabros continuam apagados?',
      steps: [{ id: 'acender', text: 'Acenda os quatro candelabros em volta da Meta Sudans', light: ['cl1', 'cl2', 'cl3', 'cl4'] }],
      end: { who: 'lucio', label: 'A praça está iluminada.', text: 'Avise Lúcio, na entrada leste do Coliseu', say: ['Meus homens já tinham visto. Um deles achou que era o próprio imperador chegando.', 'Se um dia quiser servir, a legião dá comida, sandália e dor nas costas.'] },
      diary: ['Quatro fogos e a praça virou outra. Cinquenta mil pessoas vão passar por eles sem saber.'] },
  ],
  greets: [
    { who: 'vero', flag: 'nemesis_feita', not: 'entregou_vero', text: 'Olha ela aqui, presa no cinto. Hoje ninguém me leva para Cápua.' },
    { who: 'vero', flag: 'nemesis_feita', not: 'protegeu_vero', text: 'Cápua ainda não decidiu. Enquanto isso eu treino. Não guardo raiva: raiva cansa o braço.' },
    { who: 'domicio', flag: 'protegeu_vero', text: 'Ei, você, que mente mal! Quer trabalho? Preciso de alguém que fale bem dos meus homens.' },
    { who: 'cornelia', flag: 'selos_feita', not: 'contou_testamento', text: 'A paz de Vesta esteja com você. A mulher da Subura veio agradecer ao fogo. Estava de sandálias novas.' },
    { who: 'cornelia', flag: 'selos_feita', not: 'guardou_testamento', text: 'A paz de Vesta esteja com você. Pode perguntar o que quiser. Eu é que vou pensar antes de responder.' },
    { who: 'tacito', flag: 'guardou_testamento', text: 'O único estrangeiro de Roma que sabe ficar calado. Sente-se: com você eu posso falar.' },
    { who: 'lucio', flag: 'ronda_feita', text: 'Alto, cidadão! Brincadeira. Passe, acendedor de luzes. Ontem não roubaram uma bolsa sequer. Bom, duas.' },
  ],
};
