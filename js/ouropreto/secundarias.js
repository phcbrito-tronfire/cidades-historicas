// Vila Rica: bancos, editais, candeias dos cruzeiros e as missões secundárias. Os pedidos são inventados; a carta de
// alforria, a caixa das irmandades, as proibições às quitandeiras e o alvará de 1785 são reais.
import { board } from '../comum/inscricoes.js';
const HAND = "'Cormorant Garamond', Georgia, serif", PAPER = { bg: '#e6d9b8', grain: '#9a7f50', font: HAND, w: 480, h: 640, size: 31, gap: 1.36, top: 52, align: 'left', ink: '#3a2414' };
const paper = (lines) => () => { const c = board({ ...PAPER, lines }), p = c.getContext('2d'); p.fillStyle = '#8e2018'; p.beginPath(); p.arc(390, 575, 26, 0, 7); p.fill(); return c; }; // (com o lacre)

export const PLACES = {
  benches: [
    { x: -17, z: 22, ry: Math.PI / 2, thought: 'A praça sobe e desce, e as conversas param quando passa um dragão.' },
    { x: -237, z: 15.5, ry: -Math.PI / 2, thought: 'Tropas chegando, água correndo na fonte. Tudo que entra na vila passa por este largo.' },
    { x: -415.8, z: 104, ry: -Math.PI / 2, thought: 'Por fora a matriz é quase simples. O ouro está todo do lado de dentro.' },
  ],
  plaques: [
    { id: 'quitandeiras', tag: 'Edital', x: -3, z: 46, ry: Math.PI, title: 'Proibidos os tabuleiros nas lavras', era: 'Edital da Câmara de Vila Rica',
      draw: paper([{ t: 'O Senado da Câmara', k: 1.3 }, 'faz saber que nenhuma negra,', 'mulata, forra ou cativa, vá às', 'lavras com tabuleiro de comer', 'ou de beber, sob pena de prisão,', 'açoites e perda do que levar,', 'porque nelas se desencaminha', 'o ouro dos jornais dos escravos.', '', 'Vila Rica']),
      text: 'A Câmara proíbe que as quitandeiras subam às lavras com comida e bebida. Diz que os escravizados gastam com elas o ouro que deviam entregar, e que nos ranchos delas se combina fuga. O papel manda prender, açoitar e tomar o tabuleiro. Inácia passa na frente dele todas as manhãs.',
      foot: 'Proibições assim se repetiram em Minas pelo século XVIII inteiro: sinal de que elas continuavam subindo. O texto do papel é uma adaptação.' },
    { id: 'alvara', tag: 'Alvará', x: -262, z: 17, ry: Math.PI / 2, title: 'Proibidos os teares', era: 'Alvará da rainha D. Maria I · 5 de janeiro de 1785',
      draw: paper([{ t: 'Eu a Rainha', k: 1.4 }, 'faço saber que todas as fábricas,', 'manufaturas ou teares de ouro,', 'prata, sedas, algodões, linho e lã', 'sejam extintas e abolidas em', 'qualquer parte dos meus domínios', 'do Brasil, excetuando a fazenda', 'grossa de algodão que serve para', 'o vestuário dos negros e para', 'enfardar.']),
      text: 'A rainha manda fechar as tecelagens do Brasil. Fica permitido só o pano grosso, para vestir escravizados e ensacar mercadoria. Todo o resto deve vir de Portugal, pago em ouro. Nas casas, dizem, os teares foram para o quarto dos fundos.',
      foot: 'O alvará só foi revogado em 1808, quando a corte portuguesa se mudou para o Rio de Janeiro. O texto do papel é uma adaptação.' },
    { id: 'compromisso', tag: 'Compromisso', x: -589.6, z: 12, ry: 0, title: 'As regras da irmandade', era: 'Irmandade do Rosário dos Pretos',
      draw: paper([{ t: 'Compromisso', k: 1.4 }, 'da Irmandade de Nossa Senhora', 'do Rosário dos Pretos.', '', 'Haverá Rei e Rainha, Juiz e Juíza.', 'Todo irmão que morrer terá cova,', 'missa e acompanhamento.', 'Aceitam-se todos, homens e', 'mulheres, cativos e forros.']),
      text: 'Toda irmandade tem um compromisso: as suas regras, escritas e aprovadas. Aqui se elegem rei, rainha e juízes, e se garante que nenhum irmão será enterrado sem nome. Entram homens e mulheres, escravizados e livres. Cada um paga o que pode.',
      foot: 'Foi uma irmandade assim que pagou, pedra por pedra, a igreja de paredes curvas que você vê sendo construída. O texto do papel é uma adaptação.' },
  ],
  torches: [{ id: 'cr1', x: -417.5, z: 68.5, ry: -Math.PI / 2 }, { id: 'cr2', x: -417, z: 95, ry: -Math.PI / 2 }, { id: 'cr3', x: -419, z: 111.5, ry: -Math.PI / 2 }],
};

export const DATA = {
  missions: [
    { id: 'carta', title: 'A carta de Bento', giver: 'faiscador_bento', ask: 'O senhor está procurando alguma coisa na água?',
      intro: ['(Baixinho.) O meu canudo. De lata. A carta está dentro. Abaixei para lavar a bateia e, quando pus a mão no peito, só achei o cordão.', 'O senhor não é daqui, então eu explico. Sem aquele papel, qualquer capitão do mato me pega na estrada e diz que sou fugido. Onze anos, e quem prova sou eu.'],
      yes: 'Vamos achar.', yesSay: ['Eu olho para o lado do nascente. Olhe a margem para lá, do lado do poente. Lata brilha.'], no: 'Não posso agora.', noSay: ['(Ele não responde. Continua olhando a água.)'], again: 'O canudo já apareceu?',
      steps: [{ id: 'achar', text: 'Procure o canudo de lata de Bento na margem do ribeirão', find: { kind: 'canudo', name: 'o canudo de lata', x: -14, z: 183.5, ry: 0.5, thought: 'Uma vida inteira dentro de um canudo de lata. Se o rio levasse, levava o homem.' } }],
      end: { who: 'faiscador_bento', label: 'Está aqui. Seco.', text: 'Devolva o canudo a Bento, na beira do ribeirão', say: ['(Ele abre, olha o papel, fecha, abre de novo.) Está seco. Está seco...', 'Eu não sei ler, o senhor sabe? Ouvi uma vez só, no dia, no cartório, e o escrivão leu correndo.'],
        choices: [
          { label: 'Quer que eu leia em voz alta?', flag: 'leu_alforria', say: ['(Você lê, devagar.) "...e o dito Bento poderá ir para onde quiser, como se livre nascesse do ventre de sua mãe..."', '(Ele tira o chapéu.) Como se livre nascesse. Então era isso que estava escrito. O senhor leia outra vez.'] },
          { label: 'O que está escrito aí é seu.', flag: 'guardou_alforria', say: ['É meu. (Ele amarra o canudo no peito, com dois nós.) O senhor podia ter aberto e não abriu. Tem doutor nesta vila que não faria igual.'] }] },
      diary: (s) => (s.has('leu_alforria') ? ['"Como se livre nascesse." Li duas vezes, a pedido dele. Na segunda a minha voz falhou.'] : ['Devolvi a Bento a carta dele. Fiquei pensando num mundo onde um homem precisa provar isso.']) },

    { id: 'caixa', title: 'A caixa do Rosário', giver: 'juiz', ask: 'A irmandade está juntando dinheiro?',
      intro: ['Está, e não é para a igreja desta vez. É para Gonçalo, lá das lavras da Queimada. O senhor dele deu um preço, e falta pouco. Se passar do fim do mês, o preço sobe.', 'Três pessoas me prometeram ajuda, e eu não posso ser visto batendo de porta em porta. Vá por mim: Inácia, na praça; Joaquim, o tropeiro; e o ensaiador da Casa da Ópera.'],
      yes: 'Vou buscar a ajuda.', yesSay: ['Diga só "é para a cera da Senhora". Eles entendem.'], no: 'Melhor eu não me envolver.', noSay: ['O senhor está de passagem. Nós é que ficamos.'], again: 'Ainda falta para a alforria de Gonçalo?',
      steps: [
        { id: 'inacia', text: 'Fale com Inácia, na praça: "é para a cera da Senhora"', talk: 'quitandeira_inacia', label: 'É para a cera da Senhora.', say: ['(Ela olha para os lados e põe um embrulhinho na sua mão.) Pó de ouro. Duas oitavas. Freguês me paga assim.', 'O senhor sabe que andar com isso é crime, não sabe? Se Domingos perguntar de onde veio, o que o senhor vai dizer?'],
          choices: [
            { label: 'Que foi a senhora, com orgulho.', flag: 'contou_inacia', say: ['(Ela ri.) Orgulho não paga fiança, meu senhor. Mas diga. Só para ele.'] },
            { label: 'Nada. Foi alguém da praça.', flag: 'calou_inacia', say: ['Assim é melhor. Quem não sabe não entrega.'] }] },
        { id: 'tropeiro', text: 'Fale com Joaquim, o tropeiro, no Largo dos Contos', talk: 'tropeiro_joaquim', label: 'É para a cera da Senhora.', say: ['Ah, a cera. (Ele conta moedas de cobre.) Vendi um burro velho. O burro ficou feliz, eu também.', 'Gonçalo me ajudou a tirar uma carga do barranco, uma noite de chuva. Não pediu nada. É por isso.'] },
        { id: 'ensaiador', text: 'Fale com o ensaiador, na Casa da Ópera', talk: 'ensaiador', label: 'É para a cera da Senhora.', say: ['Silêncio, que as paredes têm camarotes! Na última comédia fiz o rei e passei o chapéu. Chapéu de rei enche mais.', 'Leve tudo. E não conte aos meus atores: eles acham que foi para pagar o pano novo.'] },
      ],
      end: { who: 'juiz', label: 'Está tudo aqui.', text: 'Leve o dinheiro a Domingos, na obra do Rosário',
        say: (s) => (s.has('contou_inacia') ? ['(Ele pesa, conta, pesa de novo.) Dá. Dá! E este ouro em pó?', 'Inácia. Claro que foi ela. Vou pôr o nome dela no livro, entre os irmãos, sem dizer por quê.'] : ['(Ele pesa, conta, pesa de novo.) Dá. Dá! E este ouro em pó? ...O senhor não vai dizer. Está bem.', 'No livro ponho "uma devota". É assim que metade desta igreja foi erguida.']),
        choices: [{ label: 'E agora?', say: ['Agora eu subo à Queimada com um escrivão e duas testemunhas. E volto com um homem andando ao meu lado, não atrás.'] }] },
      diary: ['Uma quitandeira, um tropeiro e um ator compraram um homem de volta para ele mesmo.'] },

    { id: 'candeias', title: 'As candeias dos cruzeiros', giver: 'vigario', ask: 'Os cruzeiros do adro ficam apagados?',
      intro: ['Ficaram esta semana. O sacristão caiu da escada e está de cama. São três cruzes, cada uma com a sua candeia de azeite.', 'De noite é quase a única luz que a vila tem, filho: as candeias dos cruzeiros e dos oratórios. Quem desce a ladeira se guia por elas.'],
      yes: 'Eu acendo as três.', yesSay: ['O azeite já está na candeia. Deus lhe pague, porque a paróquia não pode.'], no: 'Hoje não posso.', noSay: ['Então rezemos por lua cheia.'], again: 'As candeias continuam apagadas?',
      steps: [{ id: 'acender', text: 'Acenda as três candeias do largo do Pilar', light: ['cr1', 'cr2', 'cr3'] }],
      end: { who: 'vigario', label: 'As três estão acesas.', text: 'Avise o padre Manuel, na porta do Pilar', say: ['Vi da porta. A sombra da cruz ficou comprida no chão, como deve ser.', 'O sacristão mandou perguntar se o senhor quer o emprego. Eu disse que o senhor tem cara de quem vai embora.'] },
      diary: ['De noite a vila inteira se guia por poucas candeias. Três foram minhas.'] },
  ],
  greets: [
    { who: 'faiscador_bento', flag: 'leu_alforria', text: '"Como se livre nascesse do ventre de sua mãe." Já sei de cor! Digo todo dia, antes de entrar na água.' },
    { who: 'faiscador_bento', flag: 'guardou_alforria', text: 'Olhe aqui: dois nós e um alfinete. Esse o rio não leva mais. Bom dia, meu amigo.' },
    { who: 'minerador_goncalo', flag: 'caixa_feita', text: 'Domingos veio com um escrivão. Assinaram hoje. Ainda estou aqui porque vim buscar a minha roupa. Só por isso. Diga-me: para que lado o senhor iria, se pudesse ir para qualquer um?' },
    { who: 'juiz', flag: 'caixa_feita', text: 'Salve Maria! Gonçalo carregou pedra aqui ontem. De graça, porque quis. Nunca vi ninguém tão contente com uma pedra nas costas.' },
    { who: 'quitandeira_inacia', flag: 'caixa_feita', not: 'calou_inacia', text: 'O senhor contou a Domingos, não foi? Ele tirou o chapéu para mim no meio da praça. Quase derrubei o tabuleiro!' },
    { who: 'quitandeira_inacia', flag: 'caixa_feita', not: 'contou_inacia', text: 'Bom dia, meu senhor que não sabe de nada! Hoje o pé de moleque é por minha conta.' },
    { who: 'vigario', flag: 'candeias_feita', text: 'Deus o guarde, filho. O sacristão já levanta, e diz que as suas candeias queimam melhor que as dele. Está com ciúme.' },
  ],
};
