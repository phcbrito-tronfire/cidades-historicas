// Luz do ambiente, contraluz e sombra macia (o mesmo motor nas cinco cidades e no museu).
//  - ambiente: três mapas (manhã, tarde, noite) tirados do céu que se vê no jogo (comum/ceu.js), com as nuvens e a cor do
//    chão de cada cidade. Antes havia um só, o da tarde, feito com um céu que o jogo nem desenhava mais;
//  - contraluz: um fio de luz na silhueta (gente, colunas, estátuas, beirais), mais forte contra o sol. É calculado no
//    shader: uma segunda luz de verdade, sem sombra, atravessaria as paredes e clarearia o interior das casas;
//  - sombra macia: só nos gráficos altos. Nítida no pé do objeto, cada vez mais difusa longe dele, como a do sol.
// Importar DEPOIS de ceu.js (os dois põem valores comuns em todos os materiais, pelo onBuild).
import * as THREE from 'three';
import './ceu.js';

const C = THREE.ShaderChunk;

// ---------------- lanternas, tochas e fogueiras em laço ----------------
// O three.js escreve a conta da luz por extenso, uma vez para cada luz de ponto: com 19 luzes, cada programa ficava enorme e
// a placa levava 30% mais tempo para compilar. Num laço a conta é a mesma; e a luz que não chega ao ponto (apagada ou longe)
// nem é calculada. Com sombra nas luzes de ponto (nenhuma cidade usa) continua por extenso, como o three.js precisa.
{ const s = C.lights_fragment_begin, a = s.indexOf('#pragma unroll_loop_start'), e = '#pragma unroll_loop_end', b = s.indexOf(e, a), head = s.slice(0, a);
  if (a > 0 && b > a && head.includes('PointLight pointLight;') && s.slice(a, b).includes('pointLight = pointLights[ i ]')) C.lights_fragment_begin = head + /* glsl */`#if NUM_POINT_LIGHT_SHADOWS > 0
	` + s.slice(a, b + e.length) + /* glsl */`
	#else
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		if ( directLight.visible ) { RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
	}
	#endif` + s.slice(b + e.length);
  else console.warn('luzes em laço: o trecho do three.js mudou; ficam por extenso'); }

// ---------------- contraluz ----------------
export const RIM = {
  sun: { value: new THREE.Vector3(0.3, 0.8, 0.5) }, // direção do sol ou da lua, no mundo
  key: { value: new THREE.Color(0, 0, 0) }, // cor da contraluz do sol (já com a força)
  sky: { value: new THREE.Color(0, 0, 0) }, // cor do fio de luz que vem do céu (o que separa a pessoa do fundo escuro)
};
C.lights_physical_pars_fragment = 'uniform vec3 uRimSun;\nuniform vec3 uRimKey;\nuniform vec3 uRimSky;\n' + C.lights_physical_pars_fragment;
C.lights_fragment_end += /* glsl */`
#ifdef STANDARD // (só os materiais PBR: os simples não têm os valores acima)
{
  // quanto a superfície está de lado para quem olha (1 na silhueta). O chão e o que aponta para cima ficam de fora:
  // de longe o chão inteiro é visto de lado e viraria uma faixa clara
  float rimF = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
  rimF *= rimF; rimF *= rimF;
  float rimUp = dot( geometryNormal, viewMatrix[ 1 ].xyz );
  rimF *= 1.0 - smoothstep( 0.55, 0.9, rimUp );
  vec3 rimL = ( viewMatrix * vec4( uRimSun, 0.0 ) ).xyz;
  // contra o sol: forte com o sol atrás do objeto, e só do lado em que ele bate
  float rimBack = saturate( 0.35 - dot( geometryViewDir, rimL ) ) * smoothstep( -0.15, 0.5, dot( geometryNormal, rimL ) );
  // na sombra de um prédio não há sol para fazer contraluz: a luz direta que já chegou no ponto diz se ele está ao sol
  float rimLit = smoothstep( 0.0, 0.12, dot( reflectedLight.directDiffuse, vec3( 0.333 ) ) );
  vec3 rimBase = mix( vec3( 0.35 ), material.diffuseColor, 0.6 );
  reflectedLight.directDiffuse += rimBase * rimF * ( uRimKey * rimBack * rimLit + uRimSky * ( 0.5 + 0.5 * rimUp ) );
}
#endif
`;
{ const prev = THREE.Material.prototype.onBuild;
  THREE.Material.prototype.onBuild = function (object, parameters, renderer) {
    prev.call(this, object, parameters, renderer);
    const u = parameters && parameters.uniforms; if (!u) return;
    u.uRimSun = RIM.sun; u.uRimKey = RIM.key; u.uRimSky = RIM.sky;
  }; }

// ---------------- sombra macia (gráficos altos) ----------------
// Troca só o ramo PCF_SOFT do three.js, que é o tipo de sombra do nível alto; os outros níveis seguem com o deles.
// 1º procura quem faz a sombra e a que distância está; 2º abre o filtro na proporção dessa distância.
{ const s = C.shadowmap_pars_fragment, a = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  const start = 'bool inFrustum = shadowCoord.x >= 0.0';
  if (a > 0 && b > a && s.includes(start)) {
    const soft = /* glsl */`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 tx = 1.0 / shadowMapSize;
			float rot = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
			float zSum = 0.0, zN = 0.0;
			for ( int i = 0; i < 8; i ++ ) {
				float r = sqrt( ( float( i ) + 0.5 ) / 8.0 ), t = float( i ) * 2.3999632 + rot;
				vec2 o = vec2( cos( t ), sin( t ) ) * r * tx * 11.0;
				float z = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + o ) );
				if ( z < shadowCoord.z + dot( o, smSlope ) - 0.0002 ) { zSum += z; zN += 1.0; }
			}
			if ( zN > 0.5 ) {
				float wide = clamp( ( shadowCoord.z - zSum / zN ) * 0.07 / tx.x, 1.4, 11.0 );
				shadow = 0.0;
				for ( int i = 0; i < 14; i ++ ) {
					float r = sqrt( ( float( i ) + 0.5 ) / 14.0 ), t = float( i ) * 2.3999632 + rot;
					vec2 o = vec2( cos( t ), sin( t ) ) * r * tx * wide;
					shadow += texture2DCompare( shadowMap, shadowCoord.xy + o, shadowCoord.z + dot( o, smSlope ) );
				}
				shadow /= 14.0;
			}

		`;
    // inclinação da superfície vista do sol: sem ela o filtro largo pega a própria parede e a risca de escuro
    const slope = `#if defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec3 smX = dFdx( shadowCoord.xyz ), smY = dFdy( shadowCoord.xyz );
			float smD = smX.x * smY.y - smX.y * smY.x;
			vec2 smSlope = abs( smD ) < 1e-12 ? vec2( 0.0 ) : clamp( vec2( smY.y * smX.z - smX.y * smY.z, smX.x * smY.z - smY.x * smX.z ) / smD, vec2( -1.6 ), vec2( 1.6 ) );
		#endif
		`;
    C.shadowmap_pars_fragment = (s.slice(0, a) + soft + s.slice(b)).replace(start, slope + start);
  } else console.warn('sombra macia: o trecho do three.js mudou; fica a sombra comum');
}

// ---------------- ambiente ----------------
const smooth = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CUBEUV = { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false };

// sky: o TimeOfDay da cidade, já com upgradeSky · presets: os horários dela (sky.js) · opts:
//   fill: { manha, tarde, noite } multiplica a luz de preenchimento (hemisférica) · env: força dos três mapas
//   tint: [r, g, b] que corrige o tom de cada mapa · rim: força da contraluz (0 desliga)
//   windows: força das janelas acesas (o papel dos shōji, branco, estourava num clarão)
export function setupAmbiente(sky, presets, { fill = {}, env = {}, tint = {}, rim = 1, windows = 1 } = {}) {
  const { renderer, scene } = sky;
  const F = { manha: 1.25, tarde: 1.05, noite: 1.7, ...fill }, E = { manha: 3.9, tarde: 3.0, noite: 14, ...env };
  // o tom de cada mapa: a sombra ao ar livre é iluminada pelo alto do céu; onde o horizonte é muito alaranjado (Mênfis,
  // com a poeira do deserto) ele enche o mapa e avermelha tudo — ali o tom compensa
  const T = { manha: [0.88, 1, 1.12], tarde: [1.05, 1, 0.92], noite: [1.02, 1, 0.9], ...tint };
  const keys = ['manha', 'tarde', 'noite'];

  // --- os três mapas, do céu do próprio jogo
  const pm = new THREE.PMREMGenerator(renderer), bake = new THREE.Scene(), saved = sky.state;
  const dome = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sky.sky.material); dome.scale.setScalar(2000);
  const clouds = new THREE.Mesh(sky.clouds.geometry, sky.cloudMat);
  const ground = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false }));
  clouds.renderOrder = 1; ground.renderOrder = 2; bake.add(dome, clouds, ground);
  const maps = {}, elev = {};
  for (const k of keys) {
    const s = sky.snapshot(presets[k]); sky.apply(s);
    elev[k] = s.sun.y;
    sky.sky.material.uniforms.uDisc.value = 0; // (o disco do sol já é a luz direcional: no mapa ele contaria duas vezes)
    ground.material.color.copy(s.hemiGround).multiplyScalar(k === 'noite' ? 0.08 : k === 'manha' ? 0.55 : 0.9);
    maps[k] = pm.fromScene(bake, 0, 0.1, 9000).texture;
  }
  pm.dispose(); dome.geometry.dispose(); ground.geometry.dispose(); ground.material.dispose();

  // --- a mistura: um mapa só, redesenhado durante a passagem do tempo. Trocar a textura do ambiente faria todos os
  // materiais serem reavaliados no mesmo quadro (o tranco da virada para a noite); escrever por cima dela, não
  const img = maps.tarde.image;
  const rt = new THREE.WebGLRenderTarget(img.width, img.height, CUBEUV);
  rt.texture.mapping = THREE.CubeUVReflectionMapping; rt.texture.isPMREMTexture = true; rt.texture.name = 'ambiente';
  const mat = new THREE.ShaderMaterial({
    name: 'mistura-ambiente', depthTest: false, depthWrite: false, toneMapped: false, fog: false,
    uniforms: { a: { value: maps.manha }, b: { value: maps.tarde }, c: { value: maps.noite }, ta: { value: new THREE.Vector3() }, tb: { value: new THREE.Vector3() }, tc: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D a, b, c; uniform vec3 ta, tb, tc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(a, vUv).rgb * ta + texture2D(b, vUv).rgb * tb + texture2D(c, vUv).rgb * tc, 1.0); }',
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), last = new THREE.Vector3(-1, -1, -1);
  const blend = (w) => {
    // (o sky.js de cada cidade escurece os materiais em 85% à noite; aqui se compensa, porque o mapa da noite já é escuro)
    w.set(w.x * E.manha, w.y * E.tarde, w.z * E.noite / 0.15);
    if (w.distanceToSquared(last) < 1e-8) return;
    last.copy(w); const u = mat.uniforms;
    u.ta.value.fromArray(T.manha).multiplyScalar(w.x); u.tb.value.fromArray(T.tarde).multiplyScalar(w.y); u.tc.value.fromArray(T.noite).multiplyScalar(w.z);
    const prev = renderer.getRenderTarget(), auto = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt); renderer.render(qScene, qCam); renderer.setRenderTarget(prev);
    renderer.shadowMap.needsUpdate = auto;
  };
  scene.environment = rt.texture;

  // --- a cada mudança de horário: o ambiente, o preenchimento e a contraluz
  const w = new THREE.Vector3(), apply = sky.apply.bind(sky), cool = new THREE.Color();
  sky.apply = (s) => {
    apply(s);
    const n = s.night, day = (1 - n) * smooth(s.sun.y, elev.manha, elev.tarde), dawn = Math.max(0, 1 - n - day);
    blend(w.set(dawn, day, n));
    sky.hemi.intensity = s.hemiI * (dawn * F.manha + day * F.tarde + n * F.noite);
    if (windows !== 1 && sky.M?.window) sky.M.window.emissiveIntensity = s.windows * windows;
    RIM.sun.value.copy(sky.sunDir);
    RIM.key.value.copy(s.sunColor).multiplyScalar(s.sunI * rim * (1.1 * dawn + 0.75 * day + 0.9 * n));
    cool.copy(s.hemiSky).lerp(s.sunColor, 0.25);
    RIM.sky.value.copy(cool).multiplyScalar(rim * (0.35 * dawn + 0.22 * day + 1.1 * n));
  };
  sky.apply(saved);
  return (sky.ambiente = { maps, texture: rt.texture, env: E, fill: F, tint: T }); // (os testes ajustam env e fill ao vivo)
}
