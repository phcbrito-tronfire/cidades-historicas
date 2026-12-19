// Pós-processamento: cena com antisserrilhado (MSAA), oclusão de ambiente (sombras de contato), bloom, correção de
// cor, nitidez e vinheta
import * as THREE from 'three';
import { skirtNormalMaterial } from './gente.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { PROFILE } from './qualidade.js';

// A cena. O "antialias" do navegador não vale aqui (ele só alisa o que vai direto para a tela, e o jogo desenha
// primeiro numa imagem intermediária): as bordas de colunas, telhados e cordas ficavam serrilhadas e tremendo. Nos
// gráficos altos a cena é desenhada numa imagem com 4 amostras por pixel (MSAA) e copiada para o compositor; nos
// outros níveis vai direto, e quem alisa é o FXAA do passe final.
class ScenePass extends Pass {
  constructor(scene, camera) {
    super();
    this.scene = scene; this.camera = camera; this.needsSwap = false; this.samples = 0;
    this.rt = null; this.w = 1; this.h = 1;
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv); /* um brilho de sol muito forte (ou um valor inválido) num pixel só virava um clarão no bloom */ c.rgb = (c.r == c.r && c.g == c.g && c.b == c.b) ? clamp(c.rgb, 0.0, 12.0) : vec3(0.0); gl_FragColor = c; }',
    }));
  }
  setSamples(n) {
    if (n === this.samples) return; this.samples = n;
    if (this.rt) { this.rt.dispose(); this.rt = null; }
    if (n > 0) this.rt = new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: n, depthTexture: new THREE.DepthTexture(this.w, this.h, THREE.UnsignedIntType) }); // (a profundidade serve ao foco da câmera)
  }
  setSize(w, h) { this.w = w; this.h = h; if (this.rt) this.rt.setSize(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    const target = this.rt || readBuffer;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(this.scene, this.camera);
    if (this.rt) { this.copy.material.uniforms.t.value = this.rt.texture; renderer.setRenderTarget(readBuffer); this.copy.render(renderer); }
  }
  dispose() { if (this.rt) this.rt.dispose(); this.copy.dispose(); }
}

// Foco da câmera (profundidade de campo), só nos gráficos altos: nas conversas o fundo desfoca, como num filme, e quem
// fala se destaca. Só o que está ATRÁS do assunto desfoca: o explorador e o personagem ficam sempre nítidos. Fora das
// conversas o passe nem roda (custo zero).
class FocusPass extends Pass {
  constructor(camera, scenePass) {
    super();
    this.camera = camera; this.scenePass = scenePass; this.enabled = false; this.amount = 0; this.want = 0; this.dist = 5;
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2() }, uFocus: { value: 5 }, uAmount: { value: 0 } },
      depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D t; uniform highp sampler2D tDepth; uniform vec2 uPx, uNF; uniform float uFocus, uAmount; varying vec2 vUv;
        float dist(vec2 uv){ float z = texture2D(tDepth, uv).r * 2.0 - 1.0; return 2.0 * uNF.x * uNF.y / (uNF.y + uNF.x - z * (uNF.y - uNF.x)); }
        float coc(vec2 uv){ return smoothstep(1.4, 7.0, dist(uv) / uFocus); }
        void main(){
          vec4 c = texture2D(t, vUv); float r = coc(vUv) * uAmount;
          if (r < 0.02) { gl_FragColor = c; return; }
          vec3 sum = min(c.rgb, vec3(4.0)); float w = 1.0;
          for (int i = 1; i < 28; i++) { // espiral áurea: pontos bem espalhados num disco
            float fi = float(i), a = fi * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * sqrt(fi / 28.0) * r * uPx;
            float k = 0.02 + coc(uv); // (o que está nítido na frente não "vaza" para o fundo)
            sum += min(texture2D(t, uv).rgb, vec3(4.0)) * k; w += k;
          }
          gl_FragColor = vec4(sum / w, c.a);
        }`,
    }));
  }
  step(dt) { // a força sobe e desce devagar (uns 0,6 s), como quem puxa o foco
    const to = this.allowed && this.scenePass.rt ? this.want : 0;
    this.amount += Math.max(-dt * 1.7, Math.min(dt * 1.7, to - this.amount)); this.enabled = this.amount > 0.01;
  }
  render(renderer, writeBuffer, readBuffer) {
    const u = this.quad.material.uniforms, h = readBuffer.height;
    u.t.value = readBuffer.texture; u.tDepth.value = this.scenePass.rt ? this.scenePass.rt.depthTexture : null;
    u.uPx.value.set((h / readBuffer.width) * 0.0085, 0.0085); u.uNF.value.set(this.camera.near, this.camera.far);
    u.uFocus.value = this.dist; u.uAmount.value = this.amount;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer);
  }
  dispose() { this.quad.dispose(); }
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uNight: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uUnder: { value: 0 }, uUnderCol: { value: new THREE.Color(0.1, 0.45, 0.5) }, uWarm: { value: 1 }, uSat: { value: 1.12 },
    uFxaa: { value: 0 }, uSharp: { value: 0.35 }, uContrast: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uNight; uniform float uTime; uniform vec2 uRes; uniform float uUnder; uniform vec3 uUnderCol; uniform float uWarm; uniform float uSat; uniform float uFxaa; uniform float uSharp; uniform float uContrast;
    varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
    float luma(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    // FXAA (alisa as bordas na imagem pronta): para os níveis sem MSAA
    vec3 fxaa(vec2 uv, vec2 px, vec3 m){
      vec3 nw = texture2D(tDiffuse, uv + vec2(-1.0, -1.0) * px).rgb, ne = texture2D(tDiffuse, uv + vec2(1.0, -1.0) * px).rgb;
      vec3 sw = texture2D(tDiffuse, uv + vec2(-1.0, 1.0) * px).rgb, se = texture2D(tDiffuse, uv + vec2(1.0, 1.0) * px).rgb;
      float lnw = luma(nw), lne = luma(ne), lsw = luma(sw), lse = luma(se), lm = luma(m);
      float lmin = min(lm, min(min(lnw, lne), min(lsw, lse))), lmax = max(lm, max(max(lnw, lne), max(lsw, lse)));
      if (lmax - lmin < max(0.04, lmax * 0.12)) return m;
      vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
      float red = max((lnw + lne + lsw + lse) * 0.03125, 0.0078125);
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + red), vec2(-8.0), vec2(8.0)) * px;
      vec3 a = 0.5 * (texture2D(tDiffuse, uv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, uv + dir * (2.0 / 3.0 - 0.5)).rgb);
      vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, uv - dir * 0.5).rgb + texture2D(tDiffuse, uv + dir * 0.5).rgb);
      float lb = luma(b);
      return (lb < lmin || lb > lmax) ? a : b;
    }
    void main(){
      // debaixo d'água: a imagem ondula de leve
      vec2 uv = vUv + uUnder * vec2(sin(vUv.y * 38.0 + uTime * 2.1), cos(vUv.x * 31.0 + uTime * 1.7)) * 0.0022;
      vec2 px = 1.0 / uRes;
      vec3 c = texture2D(tDiffuse, uv).rgb;
      if (uFxaa > 0.5) c = fxaa(uv, px, c);
      // nitidez: realça o detalhe fino das texturas (pedra, tijolo, tecido), limitada pelos vizinhos para não criar halo
      if (uSharp > 0.0) {
        vec3 n = texture2D(tDiffuse, uv + vec2(0.0, -px.y)).rgb, s = texture2D(tDiffuse, uv + vec2(0.0, px.y)).rgb;
        vec3 w = texture2D(tDiffuse, uv + vec2(-px.x, 0.0)).rgb, e = texture2D(tDiffuse, uv + vec2(px.x, 0.0)).rgb;
        vec3 mn = min(c, min(min(n, s), min(w, e))), mx = max(c, max(max(n, s), max(w, e)));
        vec3 sh = c + (c - (n + s + w + e) * 0.25) * uSharp * (1.0 - uUnder);
        c = clamp(sh, mn, mx);
      }
      // contraste suave em curva S e saturação
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.42);
      float l = luma(c);
      c = mix(vec3(l), c, mix(uSat, 0.9, uNight));
      // dia: sombras levemente azuladas, luzes douradas (look de cinema); noite: azul frio
      vec3 dayTint = mix(vec3(1.0), mix(vec3(1.0, 0.97, 0.95), vec3(1.07, 1.0, 0.86), smoothstep(0.15, 0.75, l)), uWarm);
      vec3 nightTint = vec3(0.86, 0.94, 1.12);
      c *= mix(dayTint, nightTint, uNight);
      // alto contraste (acessibilidade): clareia a sombra, separa os tons e risca de escuro o contorno das coisas
      if (uContrast > 0.5) {
        vec2 e = px * 1.5; float a = luma(texture2D(tDiffuse, uv + vec2(e.x, 0.0)).rgb), b = luma(texture2D(tDiffuse, uv - vec2(e.x, 0.0)).rgb), d = luma(texture2D(tDiffuse, uv + vec2(0.0, e.y)).rgb), g = luma(texture2D(tDiffuse, uv - vec2(0.0, e.y)).rgb);
        float edge = length(vec2(sqrt(a) - sqrt(b), sqrt(d) - sqrt(g)));
        c = pow(max(c, 0.0), vec3(0.72)); float m = luma(c); c = mix(vec3(m), c, 1.25); c = mix(c, c * c * (3.0 - 2.0 * c), 0.55) + 0.02;
        c *= 1.0 - 0.75 * smoothstep(0.1, 0.32, edge);
      }
      // debaixo d'água: verde-azulado, menos contraste, luz vinda de cima
      c = mix(c, c * uUnderCol * 2.2 + uUnderCol * 0.08 * (0.6 + vUv.y), uUnder * 0.85);
      // vinheta
      vec2 q = vUv - 0.5;
      c *= 1.0 - dot(q, q) * mix(mix(0.5, 0.85, uNight), 1.4, uUnder);
      // granulação muito leve
      c += (rnd(vUv * uRes) - 0.5) * 0.014;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export async function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  const scenePass = new ScenePass(scene, camera);
  composer.addPass(scenePass);
  let ao = null;
  // a oclusão usa uma câmera que só vê a camada 0 (etiquetas, brilhos e partículas ficam na camada 1)
  const aoCam = camera.clone();
  camera.layers.enable(1); camera.layers.enable(2);
  try {
    const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
    ao = new GTAOPass(scene, aoCam, size.x, size.y);
    ao.output = GTAOPass.OUTPUT.Default;
    // desenha os dois lados (o avesso do pano aparece na barra das roupas) e o pano que segue a perna (gente.js);
    // as cúpulas do céu e das nuvens, vistas por dentro, ficam de fora logo abaixo
    skirtNormalMaterial(ao.normalMaterial); ao.normalMaterial.side = THREE.DoubleSide;
    ao.blendIntensity = 1.0;
    // (aoFloor, pedido pela cidade: nas dobras fundas do pano claro a luz rebate e nunca chega ao preto; 0 = a penumbra inteira, como sempre)
    ao.blendMaterial.uniforms.uFloor = { value: 0 };
    ao.blendMaterial.fragmentShader = ao.blendMaterial.fragmentShader.replace('uniform float intensity;', 'uniform float intensity; uniform float uFloor;').replace('texel.rgb, intensity', 'texel.rgb + uFloor * pow( 1. - texel.rgb, vec3( 3. ) ), intensity');
    // raio de 1,5 m: além da sombra de contato (o pé da parede, a quina), escurece um pouco os vãos — portas, arcos,
    // o fundo dos pórticos —, que é o que dá peso às construções
    ao.updateGtaoMaterial({ radius: 1.5, distanceExponent: 1.4, thickness: 1.4, scale: 1.15, samples: 12 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    // a oclusão é suave por natureza: calcular em meia resolução não muda o resultado e corta o custo por pixel
    const aoSetSize = ao.setSize.bind(ao);
    ao.setSize = (w, h) => aoSetSize(Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2)));
    // o GTAO esconde pontos e linhas varrendo a cena inteira duas vezes por quadro (~25 mil objetos, ~10 ms):
    // guarda a lista deles e só a refaz de vez em quando. (noAO: folhagem de cartões — aqui ela seria desenhada sem o
    // recorte, e cada cartão virava um retângulo escuro em volta das folhas, até no céu)
    let pl = null, plFrame = 0;
    ao.overrideVisibility = () => {
      if (!pl || ++plFrame % 300 === 0) { pl = []; scene.traverse((o) => { if (o.isPoints || o.isLine || o.material?.side === THREE.BackSide || o.material?.userData?.noAO) pl.push(o); }); }
      for (const o of pl) { o._aoVis = o.visible; o.visible = false; }
    };
    ao.restoreVisibility = () => { for (const o of pl) o.visible = o._aoVis; };
    // folhagem de cartões (noAO): fica fora do desenho comum acima e entra num segundo, só dela, com as folhas recortadas.
    // (uma cena à parte, que só aponta para essas peças: desenhar a cidade de novo só por elas percorria 25 mil objetos)
    const leafScene = new THREE.Scene(); leafScene.matrixWorldAutoUpdate = false;
    const over = ao.renderOverride.bind(ao); let leafN = null;
    ao.renderOverride = (r, mat, target, color, alpha) => {
      over(r, mat, target, color, alpha); if (mat !== ao.normalMaterial || !pl) return;
      const L = pl.filter((o) => o.material?.userData?.noAO && o._aoVis); if (!L.length) return;
      if (!leafN) { const map = { value: L[0].material.map }; leafN = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }); leafN.onBeforeCompile = (s) => { s.uniforms.tLeaf = map;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = uv;');
        s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( texture2D( tLeaf, vLeaf ).a < 0.36 ) discard;').replace('#include <normal_pars_fragment>', 'uniform sampler2D tLeaf; varying vec2 vLeaf;\n#include <normal_pars_fragment>').replace('packNormalToRGB( normal )', 'vec3( 0.5, 0.5, 1.0 )'); }; } // (a folha vale como virada para o olho: com a direção da copa inteira, as bordas saíam pretas)
      const auto = r.autoClear, sh = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.setRenderTarget(target);
      for (const o of L) o.visible = true; leafScene.children = L; leafScene.overrideMaterial = leafN; r.render(leafScene, aoCam);
      leafScene.children = []; for (const o of L) o.visible = false; r.autoClear = auto; r.shadowMap.autoUpdate = sh;
    };
    composer.addPass(ao);
  } catch (e) { console.warn('GTAO indisponível', e); }
  const focus = new FocusPass(camera, scenePass);
  composer.addPass(focus);
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.28, 0.55, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);

  const resize = () => {
    const s = renderer.getSize(new THREE.Vector2());
    const pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr);
    composer.setSize(s.x, s.y);
    grade.uniforms.uRes.value.set(s.x * pr, s.y * pr);
  };
  addEventListener('resize', resize);
  resize();

  let t = 0;
  return {
    composer, ao, bloom, grade, resize, scenePass, focus,
    render(dt, night, under = 0) {
      grade.uniforms.uUnder.value = under;
      t += dt;
      aoCam.copy(camera); aoCam.layers.set(0);
      grade.uniforms.uNight.value = night;
      grade.uniforms.uTime.value = t % 10;
      bloom.strength = 0.22 + night * 0.45;
      bloom.threshold = night > 0.5 ? 0.7 : 0.92;
      focus.step(dt);
      composer.render(dt);
    },
    // antisserrilhado: msaa = amostras por pixel da cena (0 = sem; aí entra o FXAA no passe final)
    setAA(msaa) {
      const max = renderer.capabilities.maxSamples || 0;
      const n = renderer.capabilities.isWebGL2 ? Math.min(msaa, max) : 0;
      scenePass.setSamples(n);
      grade.uniforms.uFxaa.value = n > 0 ? 0 : 1;
      grade.uniforms.uSharp.value = n > 0 ? 0.4 : 0.22;
      resize();
    },
    // todos os efeitos de um nível de gráfico de uma vez (tabela PROFILE do qualidade.js; quem chama é o applyQuality,
    // que também é quem desce o nível sozinho quando o jogo fica lento)
    setPostQuality(level) {
      const P = PROFILE[level] || PROFILE.leve;
      if (ao) ao.enabled = P.ao;
      bloom.enabled = P.bloom;
      focus.allowed = !!P.dof;
      this.setAA(P.msaa); // (MSAA nos gráficos altos, FXAA nos outros; já refaz os tamanhos)
    },
    setQuality(q) { this.setPostQuality(q); }, // (nome antigo)
    setAOFloor(v) { const u = ao?.blendMaterial.uniforms.uFloor; if (u) u.value = v; },
    // conversa aberta: o fundo desfoca a partir da distância (m) de quem fala; 0 = tudo nítido
    setFocus(dist) { focus.want = dist > 0 ? 1 : 0; if (dist > 0) focus.dist = Math.max(2.5, dist); },
  };
}
