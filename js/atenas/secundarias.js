// Atenas: bancos, inscrições em mármore, fogos para acender e as missões secundárias. Os pedidos são inventados; o
// decreto contra Mégara, a corrida de tochas e as três inscrições são conhecidos (uma delas ainda está no lugar).
import { carve } from '../comum/inscricoes.js';
// (as letras gravadas eram pintadas de vermelho)
const GREEK = "'Times New Roman', 'Noto Serif', serif";

export const PLACES = {
  benches: [
    { x: -227, z: -268, ry: 0, thought: 'Sentei à sombra de um plátano, ouvindo três conversas ao mesmo tempo. Em todas alguém discordava.' },
    { x: 58, z: -19, ry: -0.75, thought: 'O mármore ainda está branco e o azul das molduras, vivo. Só vi isto em ruína.' },
    { x: -283, z: 403, ry: 0.2, thought: 'O mar do Falero chega manso. Do outro lado da baía, barcos e mais barcos.' },
  ],
  plaques: [
    { id: 'horos', fixed: true, x: -325, z: -118, ry: Math.PI, on: [0.36, 0.8, 0, 0.62, 0.128], title: 'Eu sou o limite da ágora', era: 'Marco de pedra · cerca de 500 a.C.',
      draw: () => carve({ w: 256, h: 560, font: GREEK, ink: '#7c2a1c', size: 40, top: 60, lines: ['ΗΟΡΟΣ', 'ΕΙΜΙ ΤΕΣ', 'ΑΓΟΡΑΣ'] }),
      text: 'A pedra fala em primeira pessoa: "eu sou o limite da ágora". Daqui para dentro o chão é público e quase sagrado. Quem fugiu do exército ou maltratou os pais não pode passar.',
      foot: 'A pedra verdadeira foi achada em pé no mesmo lugar, ao lado da casa do sapateiro Simão, e continua lá.' },
    { id: 'contas', x: 24, z: -9.6, ry: Math.PI, title: 'As contas do Parthenon', era: 'Acrópole · mármore, 447 a 432 a.C.',
      draw: () => carve({ w: 512, h: 860, font: GREEK, ink: '#7c2a1c', size: 31, top: 40, gap: 1.5, align: 'left', lines: ['ΤΟΙΣ ΕΠΙΣΤΑΤΕΣΙ ΗΟΙΣ', 'ΛΕΜΜΑΤΑ ΤΟ ΕΝΙΑΥΤΟ', 'ΤΟΥΤΟ ΤΑΔΕ', 'ΧΧΧΧ   ΠΑΡΑ ΤΑΜΙΟΝ', 'ΗΟΙ ΤΑ ΤΕΣ ΘΕΟ', 'ΕΤΑΜΙΕΥΟΝ', 'ΑΝΑΛΟΜΑΤΑ', 'ΟΝΕΜΑΤΟΝ', 'ΜΙΣΘΟΜΑΤΟΝ', 'ΛΙΘΟΤΟΜΟΙΣ ΠΕΝΤΕΛΕΘΕΝ', 'ΛΙΘΑΓΟΓΙΑΣ', 'ΑΓΑΛΜΑΤΟΠΟΙΟΙΣ', 'ΕΝΑΙΕΤΙΟΝ ΜΙΣΘΟΣ', 'ΕΛΕΦΑΝΤΟΣ', 'ΧΡΥΣΙΟ ΣΤΑΘΜΟΝ'] }),
      text: 'Todo ano os fiscais da obra gravam quanto dinheiro entrou e em que foi gasto: a pedra do Pentélico, o transporte, o marfim, o ouro, o salário de quem esculpe os frontões. Qualquer cidadão pode parar aqui e conferir.',
      foot: 'Fragmentos dessas contas chegaram até hoje. É por eles que se sabe em que ano cada parte do templo foi feita.' },
    { id: 'potideia', x: -512, z: -417, ry: 0.85, title: 'Aos mortos de Potideia', era: 'Cerâmico · 432 a.C.',
      draw: () => carve({ w: 512, h: 860, font: GREEK, ink: '#7c2a1c', size: 33, top: 56, gap: 1.55, lines: [{ t: 'ΕΜ ΠΟΤΕΙΔΑΙΑΙ', k: 1.2 }, 'ΑΙΘΕΡ ΜΕΜ ΦΣΥΧΑΣ', 'ΥΠΕΔΕΧΣΑΤΟ', 'ΣΟΜΑΤΑ ΔΕ ΧΘΟΝ', 'ΤΟΝΔΕ', 'ΠΟΤΕΙΔΑΙΑΣ Δ ΑΜΦΙ', 'ΠΥΛΑΣ ΕΛΥΘΕΝ', 'ΕΧΘΡΟΝ Δ ΟΙ ΜΕΝ', 'ΕΧΟΣΙ ΤΑΦΟ ΜΕΡΟΣ'] }),
      text: 'Um poema gravado para os atenienses que morreram este ano diante de Potideia. Diz que o céu recebeu as almas e a terra, os corpos. O mármore ainda está limpo, e há fitas amarradas nele.',
      foot: 'A inscrição verdadeira está no Museu Britânico, em Londres. A guerra que começou ali duraria vinte e sete anos.' },
  ],
  torches: [{ id: 'dr1', x: -458.5, z: -380.5 }, { id: 'dr2', x: -444, z: -366.5 }, { id: 'dr3', x: -429, z: -353 }],
};

export const DATA = {
  missions: [
    { id: 'rolo', title: 'O rolo perdido de Heródoto', giver: 'herodoto', ask: 'O senhor procura alguma coisa?',
      intro: ['Um rolo de papiro. Ontem li em voz alta para uns rapazes, perto da casa do sapateiro Simão, e voltei com um rolo a menos.', 'É sobre um povo que conheci nas viagens. Escrevi uma coisa ali de que não tenho certeza. Se achar, peço só isto: traga sem ler.'],
      yes: 'Eu procuro o rolo.', yesSay: ['Perto de Simão, ao sul da ágora, depois do prédio redondo. Papiro fechado com um fio vermelho.'], no: 'Agora não.', noSay: ['Então conto de memória. É assim que os erros nascem.'], again: 'Já achou o rolo?',
      steps: [{ id: 'achar', text: 'Procure o rolo de Heródoto perto da casa de Simão', find: { kind: 'rolo', name: 'o rolo de papiro', x: -317, z: -104, ry: 0.4, thought: 'Um livro inteiro na palma da mão. No meu tempo não sobrou nenhum.' } }],
      end: { who: 'herodoto', label: 'Aqui está o seu rolo.', text: 'Devolva o rolo a Heródoto, na ágora', say: ['É este! E inteiro. Diga a verdade, de um curioso para outro: você leu?'],
        choices: [
          { label: 'Li. Não resisti.', flag: 'leu_rolo', say: ['Eu também teria lido. E o que achou dos homens que, dizem, dormem seis meses por ano?', 'Eu não acredito. Mas escrevo o que me contam e digo que não acredito. Assim quem vier depois decide por si.'] },
          { label: 'Não. O senhor pediu.', flag: 'nao_leu_rolo', say: ['Então conto eu. Ali está escrito que existe gente que dorme seis meses por ano. Contaram-me; eu não acredito.', 'Escrevo mesmo assim, com a minha dúvida ao lado. Calar o que ouvi seria decidir pelos outros.'] }] },
      diary: ['Heródoto escreve até o que não acredita, e avisa. Vou fazer igual neste caderno.'] },

    { id: 'vozes', title: 'Três vozes sobre a guerra', giver: 'aspasia', ask: 'A senhora queria saber de alguma coisa?',
      intro: ['Queria, e não posso perguntar eu mesma: quando pergunto, respondem o que Péricles gostaria de ouvir.', 'Os mercados foram fechados para Mégara, e fala-se em guerra. Pergunte a três pessoas o que elas acham. Uma vendedora, um soldado, um artesão. A um estrangeiro todo mundo diz a verdade.'],
      yes: 'Vou ouvir os três.', yesSay: ['Mírrina, no mercado. Dêmon, na porta do Dípilon. Cálias, no bairro dos oleiros. Guarde as palavras como foram ditas.'], no: 'Prefiro não me envolver.', noSay: ['É o que metade da cidade responde.'], again: 'Ainda quer saber o que a cidade pensa?',
      steps: [
        { id: 'mirrina', text: 'Ouça Mírrina, no mercado, sobre a guerra', talk: 'mirrina', label: 'O que acha da briga com Mégara?', say: ['Acho que o alho dobrou de preço! O melhor alho vinha de Mégara, e o sal, e os porquinhos. Agora, se um fiscal acha uma cebola de lá, confisca.', 'Tenho dois filhos, um na idade de remar. Escreva aí: a vendedora de figos não quer guerra nenhuma.'] },
        { id: 'demon', text: 'Ouça Dêmon, no Dípilon, sobre a guerra', talk: 'demon', label: 'Está com vontade de lutar?', say: ['Vontade? Ninguém que já esteve numa falange tem vontade. O que eu tenho é um escudo e uma cidade.', 'Se votarem pela guerra, eu vou. O meu campo fica em Acarnas, do lado de fora da muralha. Será o primeiro a queimar.'] },
        { id: 'calias', text: 'Ouça Cálias, no Cerâmico, sobre a guerra', talk: 'calias', label: 'A guerra atrapalha os seus vasos?', say: ['Metade do que eu faço vai de navio para longe. Com guerra, o mar é nosso, dizem. Dizem!', 'O meu pintor acha que vamos ganhar em um verão. Ele tem vinte anos. Eu já vi o que é um verão.'] },
      ],
      end: { who: 'aspasia', label: 'Ouvi os três.', text: 'Conte a Aspásia o que ouviu', say: ['O alho, o campo e os navios. Ninguém falou em glória. Péricles vai discursar na Pnyx e me perguntou o que a cidade sente.', 'O que eu digo a ele, viajante?'],
        choices: [
          { label: 'Que eles têm medo, e que ele devia dizer isso em voz alta.', flag: 'vozes_medo', say: ['Um estratego que admite o medo da cidade... Ele não vai gostar. Vou dizer mesmo assim.', 'Quem governa ouvindo só aplauso acaba surdo.'] },
          { label: 'Que eles irão, se ele pedir.', flag: 'vozes_coragem', say: ['É verdade também. E é a parte que ele já sabe.', 'Direi as duas coisas, nesta ordem: eles irão, e vai custar caro.'] }] },
      diary: ['Uma vendedora, um soldado e um oleiro. Os três sabiam mais da guerra do que os discursos.'] },

    { id: 'tochas', title: 'O caminho da corrida', giver: 'demon', ask: 'Para que são aquelas trípodes na estrada?',
      intro: ['Para a corrida de tochas. Os rapazes saem do altar, na Academia, e correm até a cidade passando o fogo de mão em mão. Ganha quem chega com ele aceso.', 'Hoje tem treino. As três trípodes da beira da estrada marcam o caminho, e eu não posso largar a porta.'],
      yes: 'Eu acendo as três.', yesSay: ['Da porta para a ágora, do lado esquerdo de quem entra. Cuidado com a barra da roupa.'], no: 'Fica para depois.', noSay: ['Eles correm no escuro, então. Bom para os tornozelos não é.'], again: 'As trípodes continuam apagadas?',
      steps: [{ id: 'acender', text: 'Acenda as três trípodes da estrada do Dípilon', light: ['dr1', 'dr2', 'dr3'] }],
      end: { who: 'demon', label: 'O caminho está aceso.', text: 'Avise Dêmon, na porta do Dípilon', say: ['Estou vendo daqui. O meu filho corre o segundo trecho. Da última vez chegou primeiro, com a tocha apagada.', 'Chegar depressa não adianta nada se o fogo se perde no caminho. Digo isso a ele todo ano.'] },
      diary: ['Chegar com o fogo aceso vale mais do que chegar primeiro. Pensei no meu próprio caminho.'] },
  ],
  greets: [
    { who: 'herodoto', flag: 'leu_rolo', text: 'Salve, leitor clandestino! Acrescentei uma linha ao rolo: "um estrangeiro também duvidou disto".' },
    { who: 'herodoto', flag: 'nao_leu_rolo', text: 'Salve, estrangeiro de palavra! Guardei o rolo com dois nós desta vez. Pergunte, que eu conto.' },
    { who: 'pericles', flag: 'vozes_medo', text: 'Então é você. Aspásia me fez riscar a primeira frase do discurso e começar pelo medo. Não lhe agradeço ainda; talvez agradeça depois.' },
    { who: 'pericles', flag: 'vozes_coragem', text: 'Então é você quem andou ouvindo o mercado por mim. Aspásia me disse: eles irão, e vai custar caro. Não durmo desde então.' },
    { who: 'mirrina', flag: 'vozes_feita', text: 'O meu recado chegou lá em cima? Se chegou, leve um figo. Se não chegou, leve dois e volte lá!' },
    { who: 'demon', flag: 'tochas_feita', text: 'Pode passar, acendedor de tochas! O meu rapaz chegou em segundo. Com o fogo aceso.' },
  ],
};
