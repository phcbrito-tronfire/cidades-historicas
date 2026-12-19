# Cidades Históricas

Viagem interativa no tempo: explore em 3D, no navegador, grandes cidades da história no auge do seu esplendor.
Converse com quem viveu lá, colete artefatos reais e descubra como era a vida, a comida e a fé de cada época.

### ▶ Jogar agora: https://phcbrito-tronfire.github.io/cidades-historicas/

Funciona no navegador do computador (Chrome ou Edge atualizados). O primeiro carregamento baixa uns 45 MB.

**Disponível:** Mênfis, Egito Antigo (c. 1250 a.C., 30º ano de Ramsés II).
**Em produção:** Roma, Atenas, Tenochtitlan, Babilônia, Cusco, Constantinopla e Chang'an.

## Como rodar

Precisa do [Node.js](https://nodejs.org). Na pasta do projeto:

```bash
node serve.js
```

Depois abra http://localhost:8123 no Chrome ou no Edge (computador).

## Controles (Mênfis)

| Tecla | Ação |
|---|---|
| Setas / WASD | mover (relativo à câmera) |
| Shift | correr / nadar forte |
| Ctrl | caminhar devagar |
| Espaço | pular |
| E | conversar |
| P / R | pegar-soltar / usar-comer objetos |
| C | manhã · tarde · noite |
| J / K / M | diário · coleção de artefatos · mapa |
| Mouse (arrastar) e roda | câmera e zoom |

## Publicar

Antes de cada envio ao GitHub, carimbe uma versão nova (faz o navegador de quem joga buscar os arquivos novos em vez de usar o cache):

```bash
node tools/versao.mjs
```

## Estrutura

- `index.html`, `css/home.css`, `js/home.js` — tela de entrada e escolha da cidade
- `egito.html`, `css/game.css`, `js/egito/` — Mênfis (Three.js r160 via CDN, sem etapa de build)
- `assets/textures/` — texturas fotográficas PBR
- `assets/models/` — personagens e animações
- `serve.js` — servidor local sem dependências

## Créditos e licenças

- Texturas: [Poly Haven](https://polyhaven.com) — CC0
- Mênfis no gráfico alto: pessoas geradas com [MakeHuman](http://www.makehumancommunity.org) (CC0), com roupa e cabelo feitos para o jogo; pedras, cesto e fotos de material do Poly Haven (CC0); os relevos do templo são calculados a partir da fonte Noto Sans Egyptian Hieroglyphs (OFL); mercadorias, sicômoros, esteiras e jarros feitos em código
- Roma no gráfico alto: pessoas geradas com [MakeHuman](http://www.makehumancommunity.org) (CC0), com toga, palla, túnica, armadura e cabelo feitos para o jogo; travertino, mármore, tijolo, basalto, telhas, reboco, casca e folhas das árvores calculados por programas próprios, com fotos de material do Poly Haven (CC0); barracas, mercadorias, janelas e lojas feitas em código
- Atenas no gráfico alto: pessoas geradas com [MakeHuman](http://www.makehumancommunity.org) (CC0), com himation, peplo, exomis, couraça de linho, elmo e cabelo feitos para o jogo; mármore, pedra poligonal, reboco, telhas, terra, casca e folhas das árvores calculados por programas próprios, com fotos de material do Poly Haven (CC0); o friso, as métopas, os quadros da Stoa Pintada e os vasos são desenhados a partir do perfil das próprias pessoas e do cavalo do jogo; barracas e mercadorias feitas em código
- Japão no gráfico alto: pessoas geradas com [MakeHuman](http://www.makehumancommunity.org) (CC0), com quimono, hakama, haori, chapéu de palha, sandália e cabelo feitos para o jogo; madeira de cedro, cal, barro, telhas, palha, casca de cipreste, tatame, portas de papel, pedra, terra, relva, casca e folhas das árvores, bambu e arroz calculados por programas próprios, com fotos de material do Poly Haven (CC0); lojas, mercadorias, lanternas e cortinas feitas em código
- Personagens e animações: [Mixamo](https://www.mixamo.com) (Adobe) — explorador e moradores, com animações de captura de movimento; versões anteriores usaram a Universal Animation Library da [Quaternius](https://quaternius.com) (CC0)
- Cabeça escaneada "Infinite, 3D Head Scan" de Lee Perry-Smith (Infinite Realities), via repositório do three.js — [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Esculturas e barcos: [Sketchfab](https://sketchfab.com), licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) — ["Great Sphinx of Giza"](https://sketchfab.com/3d-models/47ee84fca9b44664a2ccb166a21e4c02) de afarokhyans, ["Egyptian-style sphinx statue"](https://sketchfab.com/3d-models/9003a8376d7444bfb435391333116ef7) de sofianasopoulou, ["Anubis"](https://sketchfab.com/3d-models/ccdb1d12838040d49d31091d25426631) de milan.varcholak, ["Anubis"](https://sketchfab.com/3d-models/5dff8f89fae54c229ac0641a9f57dba4) (deitado) de pankras, ["Egyptian Boat"](https://sketchfab.com/3d-models/e1fe51efcfaf4c0da17b9ccd505691f5) de anybody, ["PHARAOH’S CHAIR"](https://sketchfab.com/3d-models/a7316164ed2543aeb2b729195f166930) de rp02908, ["Egyptian Ship"](https://sketchfab.com/3d-models/aefb6d69d12c41eda806350f419cb81f) de frankestudios71, ["Egyptien antique ship"](https://sketchfab.com/3d-models/54dd11bb83fc479fa0c6c713629300d2) de pandrianoff, ["Crocodile"](https://sketchfab.com/3d-models/3598556091cf45a4aedddf15c4609f4f) de planeta-elefante (o crocodilo do Nilo, também na caçada de Roma), ["Hippopotamus"](https://sketchfab.com/3d-models/2c17c7510829492cb3b2c348ae85a365) de planeta-elefante, ["Animated Realistic Donkey – 3D Animal Model"](https://sketchfab.com/3d-models/32ce1c2f276a4e27bb26b8bb99439bb7) de AnimalMesh3D e ["Fedora Hat"](https://sketchfab.com/3d-models/bff84a883a65460790e186bfb63f7581) de denj666; reduzidos e recoloridos para o jogo
- Atenas — modelos do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): ["Athena State Model_ Smoothed"](https://sketchfab.com/3d-models/d45809fef4554f9397a3360b8d9b9130) de jiayi.hou, ["Athena Promachos"](https://sketchfab.com/3d-models/5e758cdc4898461886b81a8b232dde74) de Avramidoum, ["Parthenon Sculptures East Pediment"](https://sketchfab.com/3d-models/805b4bec22c54c78bb6ef0124e8695b8) de artfletch, ["Trireme"](https://sketchfab.com/3d-models/819cbb5ad54646c191b1ed1f8ced9b5e) de agt14032013, ["Uluburun, Bronze Age Merchant - Stormworks"](https://sketchfab.com/3d-models/9208d2cc50214a4aad3c8fc137050292) de ThalesMML, ["Wooden Boat"](https://sketchfab.com/3d-models/627ba38e06aa4536b90706a8626c74d4) de donnichols, ["Fantasy Fishing Boat"](https://sketchfab.com/3d-models/bf7d68cb9db5469a9895064de1499d68) de E.A.Cornell, ["PBR Corinthian Helmet"](https://sketchfab.com/3d-models/793a3eb779454e8db5552ac934f20098) de timothyhsu, ["Old olive tree"](https://sketchfab.com/3d-models/6328df8a0f214143a880a72b86db2ab4) de greg-l, ["Cypress tree"](https://sketchfab.com/3d-models/249d8cb553a8469e9d645713f8e96ed1) de ElectroNick, ["Marble Kouros"](https://sketchfab.com/3d-models/b9ba76d670ec4e95b88e45d1e9f0a981) de moshecaine, ["Marble Statue of a Lion"](https://sketchfab.com/3d-models/d5131a4f3cad4e2ea93be4d0231072da) de cachgill, ["Greek Amphoras_Set 02"](https://sketchfab.com/3d-models/e114a15c0857459786e351d8a39f7036) de intervirtual, ["GREEK JAR"](https://sketchfab.com/3d-models/f8d95e9ae0324e69b257a5e50adeca0e) de Davide.Specchi; em domínio público (CC0): ["Doryphoros"](https://sketchfab.com/3d-models/5647b4e28f1a41b0a47774361dd69ab7) de smkmuseum, ["Zeus or Poseidon from the Artemision"](https://sketchfab.com/3d-models/d4876aa609304682945145debedfc77e) de smkmuseum, ["Discobolus"](https://sketchfab.com/3d-models/50f50abf45414ad8a658325df7a5fcb3) de smkmuseum, ["Kore dressed in chiton and cape"](https://sketchfab.com/3d-models/185f351f4d1249749b4c88b0d2c27511) de smkmuseum, ["1970.16 Neck Amphora"](https://sketchfab.com/3d-models/0bb2525bdd734bf69d5a7b2b051928ad) de clevelandart. Vida marinha (CC BY 4.0): ["School of Herring"](https://sketchfab.com/3d-models/9805dabc1d3f4cc1a09367fb5afad980) de radiator, ["Bream Fish ( Dorade Royale)"](https://sketchfab.com/3d-models/a3d0e1a597794a9bb74739a13cfc8b77) de BlueMesh, ["Game-Ready dolphin (Swimming)"](https://sketchfab.com/3d-models/b621ec8894734bc79c04338edff3cd0d) de Allie2k, ["Sea Turtle Lowpoly Animated"](https://sketchfab.com/3d-models/ea29d144296245c4bab3484575f2ffca) de kenchoo, ["jellyfish"](https://sketchfab.com/3d-models/d06a5a553fe641ab92f720527b2278f3) de yanix, ["Marine-Encrusted Amphora – Lefkada"](https://sketchfab.com/3d-models/4cf47b5d96b949f5bb1a12205676ed95) de iedu360.eu, ["Starfish"](https://sketchfab.com/3d-models/7f791ca21f494f548e9d6657d6c6507c) de Rigsters. Ruínas no fundo da baía (CC BY 4.0): ["Column drum, Ephesus"](https://sketchfab.com/3d-models/b331680caa9d4024a02509e9198547f6) de danielpett, ["Ionic Marble Column Fragment"](https://sketchfab.com/3d-models/362a1c36dde64c0eac57da4c051ccb81) de iedu360.eu, ["Ionic Capital"](https://sketchfab.com/3d-models/013efb95bcc74ddb8877be527a62b2b2) de GlobalDigitalHeritage e ["Kyrenia"](https://sketchfab.com/3d-models/0a943be6f61640009f348cfae32215a5) de agt14032013 (sem vela e mastro, como naufrágio). Montaria (CC BY 4.0): ["Horse"](https://sketchfab.com/3d-models/a6f860e43e364619bccb174a1ac7d0c9) de henry_7 (sem a sela e as ferraduras modernas). Reduzidos e ajustados para o jogo. Texturas novas (mármore, calcário, telhas, areia da praia) também do Poly Haven (CC0).
- Roma — além dos modelos de Atenas que reaproveita (navios, ruínas, cavalo, peixes), também do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): ["Doryphoros"](https://sketchfab.com/3d-models/5647b4e28f1a41b0a47774361dd69ab7) de smkmuseum (o Colosso), ["Lion"](https://sketchfab.com/3d-models/ed9bf3c493d0480fa24f71a575953ca9) de planeta-elefante, ["Tiger"](https://sketchfab.com/3d-models/67bbedd727a047869ef7c7b608445484) de moizmuhammad373, ["Wild Boar - Male"](https://sketchfab.com/3d-models/12f708036ee4452b96c0352acb1c6fbf) de Dakta.Grower.Nzl, ["African Elephant"](https://sketchfab.com/3d-models/b960467b14f34cfc84feeb3361a21f54) de jimmyho905, ["Rhino Rebuilt"](https://sketchfab.com/3d-models/5626816de2734e748f68cb0c00151d3b) de kenchoo, ["Realistic Animated Bear 3D Model"](https://sketchfab.com/3d-models/bffc3c87d2d148ff8533e1cc8a11c9f1) de WildMesh_3D , ["Bull"](https://sketchfab.com/3d-models/d0f2ff31252a4c9cb084b1ac3a2e4d8b) de stealth86, ["Quadrireme"](https://sketchfab.com/3d-models/2bb1af64f1384bcda66f8626d7121b76) de jaromir.ternavskiy, ["Roman Liburna"](https://sketchfab.com/3d-models/0d84c39a677e41e8964cc4f1ea51f504) de agt14032013.
- Vozes das feras (Roma e Egito): gravações do Wikimedia Commons em domínio público (CC0) de Zagzav12 — ["Lion sound effect"](https://commons.wikimedia.org/wiki/File:Lion_sound_effect.wav), ["Tiger sound effect"](https://commons.wikimedia.org/wiki/File:Tiger_sound_effect.wav), ["Grizzly bear sound effect"](https://commons.wikimedia.org/wiki/File:Grizzly_bear_sound_effect.wav), ["Elephant sound effect"](https://commons.wikimedia.org/wiki/File:Elephant_sound_effect.wav), ["Rhinoceros sound effect"](https://commons.wikimedia.org/wiki/File:Rhinoceros_sound_effect.wav), ["Hippopotamus sound effect"](https://commons.wikimedia.org/wiki/File:Hippopotamus_sound_effect.wav), ["Crocodilian sound effect"](https://commons.wikimedia.org/wiki/File:Crocodilian_sound_effect.wav), ["Buffalo and bison sound effect"](https://commons.wikimedia.org/wiki/File:Buffalo_and_bison_sound_effect.wav) (o touro) — e ["Pig grunt"](https://commons.wikimedia.org/wiki/File:Pig_grunt_-_Erdie.ogg) de Erdie, licença [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) (o javali). Recortadas em trechos curtos.
- Vila Rica (Ouro Preto) — do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): ["Igreja São Francisco de Assis 2.0"](https://sketchfab.com/3d-models/3fd6a9706eaa46ec8eb6cf50da63753f) de Celso.Constancio (fotogrametria; recortada só na igreja, reduzida e com as torres cortadas na altura que tinham em 1789, quando ainda estavam em obra). Imagens dos altares (madeira policromada escaneada, reduzidas): ["Inmaculada Concepción"](https://sketchfab.com/3d-models/48cf2d97258246e19cf0c3a347c302ab) de herrera, ["Mare de Déu del Roser"](https://sketchfab.com/3d-models/fad7b6f9d82a411c95cac3919cb24228) de despertaelpatrimoni, ["Sant Antoni de Pàdua (Lluís Bonifàs, 1766, Museu de Valls)"](https://sketchfab.com/3d-models/0e1ad04881794c9b87d35baeec5e274d) de giravolt, ["Sant Francesc de Paula (Lluís Bonifàs, Museu de Valls)"](https://sketchfab.com/3d-models/95e401739bc44127bb6811366dfec5eb) de giravolt, ["Sant Pau (Lluís Bonifàs, Museu de Valls)"](https://sketchfab.com/3d-models/6fc9d9fc4d6341a9ae8eef500a80a1e4) de giravolt, ["Sant Pere d'Alcàntara (Pedro de Mena, Museu Frederic Marès)"](https://sketchfab.com/3d-models/1a74f5182b6f4ec88452edd4d5e6db6e) de giravolt, ["Sant Roc (Domènec Rovira)"](https://sketchfab.com/3d-models/b32fd59fc7ac42c0b89008aef5553199) de giravolt, ["San Benito de Palermo (La Candelaria)"](https://sketchfab.com/3d-models/2e2e8d6b51d146a2bbaee951b00e1387) de tatomaffini. Casas, igrejas, retábulos, Palácio, Câmara em obra, Casa da Ópera, pontes, chafarizes e paisagem feitos em código.
- Roupas do explorador (todas as cidades), do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): o chapéu "Hat" de Emiliano.Herrera.Galindo e a gálea "Roman Legionnaire Helmet" de AlbertoGalindo3D; o resto das roupas (jaqueta, coldres, couraças, grevas, linho egípcio) é moldado em código sobre o corpo do personagem.
- Armadura de samurai (prêmio do Japão), do Sketchfab, licença [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): o capacete com a máscara "Samurai Helmet" de I_Live e as espadas "Katanas" de Andrewlxlxl99. Golpes de katana: pacote "Great Sword" do Mixamo (Adobe), exportado no Josh. Dança kagura: "Quick Formal Bow", "Praying", "Turning" e "Hand Raising" do Mixamo.
- Motor 3D: [three.js](https://threejs.org) — MIT
- Conteúdo histórico (diálogos e fichas de artefatos): escrito para o projeto, com base em fatos do Novo Império egípcio; reconstruções com liberdades artísticas para a exploração.
