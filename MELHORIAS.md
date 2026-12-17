# Melhorias de dezembro de 2026

Trabalho em oito fases sobre a versão publicada em 14/12/2026 (`d5a650e`, marcada com a etiqueta `original-2026-12-16`).
Publicado em 16/12/2026. Para voltar ao original, a etiqueta marca o ponto exato.

Sem bibliotecas novas. Nenhuma função pública mudou de nome (`setQuality` continua valendo, agora como apelido de
`setPostQuality`). O sistema que desce a qualidade sozinho (`slowWatch`) não foi mexido.

## O que mudou, e como testar

| Fase | Arquivos | Como testar |
|---|---|---|
| 1 · Luz | `js/comum/ambiente.js`, `main.js` das cidades, `sculptures.js` | Tecla C (hora do dia) na avenida de Mênfis: sombra nítida no pé e macia longe; fio de luz na silhueta contra o sol |
| 2 · Materiais | `superficie.js`, `vento.js`, `textures.js` | Chegar perto de uma parede no gráfico alto: pé encardido, escorridos, frestas. Parar diante de árvores e capim: balançam |
| 3 · Imagem | `post.js`, `ui.js` | Conversar com alguém no gráfico alto: o fundo desfoca |
| 4 · Controles | `controle.js`, `opcoes.js`, `player.js` | Ligar um controle; X troca 1ª e 3ª pessoa; Esc → Opções e acessibilidade → sensibilidade |
| 5 · Orientação | `navegacao.js` | Faixa com seta e distância no alto; coluna de luz no objetivo, que some de perto; Z alterna mapa e bússola; N troca o objetivo |
| 6 · Missões | `estado.js`, `missoes.js`, `interacao.js`, `objetos.js`, `inscricoes.js`, `fogo.js`, `secundarias.js` de cada cidade | Falar com quem tem o losango roxo na bússola; sentar num banco, ler uma inscrição, acender um fogo (E) |
| 7 · Retorno e acessibilidade | `efeitos.js`, `css/game.css` | Concluir algo: partículas e clarão. Opções: letras maiores, alto contraste, legendas dos sons, sem clarões |
| 8 · Desempenho e testes | `lod.js`, `desempenho.js`, `qualidade.js`, `tools/missoes.js`, `tools/missoes.mjs` | `await (await import('./tools/missoes.js')).run()` no console da cidade |

### As 15 missões

Mênfis: o sistro de Nebet, o recado, os fogos da avenida. Atenas: o rolo de Heródoto, as três vozes, o caminho da
corrida. Roma: a figura de Nêmesis, os selos, a ronda do anfiteatro. Japão: o caderno de nomes, o mestre, as lanternas do
santuário. Vila Rica: o canudo de lata de Bento, a caixa, as candeias dos cruzeiros. Há quatro tipos de tarefa (achar,
falar com três pessoas, entregar, acender), escolhas que ficam guardadas e gente que responde de outro jeito depois.

## Medições

Quadro inteiro com espera da placa, 1920×1080, gráfico alto, à tarde, no notebook de desenvolvimento (o melhor de duas
rodadas alternadas; a variação entre rodadas chega a 2 ms).

| Lugar | Original | Nova |
|---|---|---|
| Mênfis, avenida / pátio / rio | 15,4 / 15,9 / 12,4 ms | 15,1 / 15,3 / 15,2 ms |
| Atenas, Acrópole / ágora / praia | 19,7 / 15,4 / 13,2 | 19,5 / 15,9 / 12,2 |
| Roma, Coliseu / fórum / Meta Sudans | 19,9 / 16,2 / 19,5 | 20,0 / 17,8 / 19,2 |
| Japão, rua / santuário / templo | 16,7 / 16,5 / 13,4 | 18,4 / 15,2 / 15,4 |
| Vila Rica, praça / Pilar / largo | 12,6 / 12,8 / 13,6 | 13,0 / 14,1 / 14,6 |
| Museu | 12,5 | 14,0 |

Leve (1366×768) e celular emulado: iguais ao original, dentro da variação da medida. O teste automático passou nas cinco cidades nos níveis
alto, leve e mínimo (167 verificações em cada).

## Decisões

- **Névoa FogExp2: não.** Esconderia o Fuji e as pirâmides. A névoa atual já engrossa com a altura e clareia perto do sol.
- **Sombra das tochas: não.** Cada tocha com sombra redesenha a cidade seis vezes por quadro.
- **Contraluz no shader, não como segunda luz.** Uma luz de verdade sem sombra atravessaria as paredes.
- **`aoMap`: não existe nas texturas usadas.** As frestas escuras são tiradas da própria foto da pedra.
- **Limite de 16 ms: não virou gatilho.** Num monitor de 60 Hz o quadro dura 16,7 ms mesmo com a placa folgada, e o jogo
  desceria de nível sempre. Ficou o vigia que já existia (média acima de 32 ms por 4 s).
- **Pessoas a mais de 80 m:** quem anda na rua já aparecia só até 60 m. O corte das demais ficou em 110 m no alto (55 a 75 m
  nos outros níveis), porque a 80 m ainda se nota alguém sumindo.
- **Miudezas:** no alto deixa de ser desenhado o que teria menos de 3 pixels na tela. Na Meta Sudans, em Roma, os desenhos por quadro caem pela metade (1691 para 850, com o corte e o LOD).
- **Versão simples de longe (LOD):** gerada pelo próprio jogo, em segundo plano, com erro de até 1 pixel na distância da
  troca (150 m nos prédios, 90 m nas árvores). Nenhum modelo novo para baixar.
- **Legendas:** as conversas já são texto. "Ligar e desligar legendas" virou **legendas dos sons**, com o lado de onde vem
  a fera. A velocidade do texto tem quatro opções.
- **Tecla E:** quem só passa na rua não toma mais a tecla de um objeto ao alcance; personagem com nome, sim.

## Mênfis no gráfico alto (padrão da avenida das esfinges, dezembro de 2026)

Só em Mênfis e só no gráfico alto; leve, mínimo e celular seguem como eram.

- **Templo:** cenas e textos escavados na pedra, com junta, lasca e tinta gasta; obeliscos de granito.
- **Casas e chão:** reboco caído sobre tijolo cru, cal gasta, terra batida com areia.
- **Gente:** 14 pessoas novas (povo, soldados, sacerdotes, crianças, o faraó e a rainha), com a saia que segue a perna e uma versão
  leve para mais de 13 m.
  Pele do moreno ao negro (a foto de algumas pessoas era clara demais para o vale do Nilo).
- **Mercado e casas por dentro:** pães, frutas, peixes, panos, jarros, cestos, esteiras e barracas com forma própria; o
  jumento de carga do modelo da montaria.
- **Plantas e relevo:** palmeiras, papiros, sicômoros e montanhas.

## O que já existia e foi mantido como estava

Tons ACES e exposição por horário; luz hemisférica; céu, nuvens e névoa próprios; normal e rugosidade nas texturas; água
com reflexo, ondas e espuma; EffectComposer com oclusão (GTAO, melhor que o SSAO pedido), brilho, vinheta, grão e
OutputPass; colisão da câmera; minimapa, mapa grande e viagem rápida; aviso "E" na tela; sons de coletar e de concluir;
versão simples das pessoas de longe; vigia de lentidão.

## Corrigido de passagem

A oclusão de ambiente (penumbra) agora desenha os dois lados de cada superfície e o pano que segue a perna: antes ela
via a saia parada na pose padrão e manchava de preto a roupa de quem estava sentado (o faraó no trono). As cúpulas do céu
ficam de fora dela (vistas por dentro, escureciam uma faixa do céu). Vale para as
cinco cidades no gráfico alto, sem custo medido.

Esculturas que saíam pretas (os Anúbis do templo de Ptah, o frontão e o leão de Atenas); nomes cortados nas etiquetas; a
linha de artefatos, que passava por baixo da barra de vida; o explorador de braços abertos e com a tocha acesa atrás do cartão de chegada (Atenas e museu).

## Não testado

Controle de videogame de verdade (só simulado), celular de verdade (só emulado no Edge), Firefox e Safari, e o som, porque
os testes rodam mudos.
