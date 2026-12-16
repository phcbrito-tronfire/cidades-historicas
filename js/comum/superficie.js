// Detalhe das construções (os materiais do Batcher), só nos gráficos altos, sem nenhuma textura nova:
//  - sujeira e umidade no pé das paredes: sobe até ~1,3 m do chão de verdade (um mapa de alturas do terreno diz onde ele
//    está), com a borda irregular; e escorridos de chuva, de leve, parede abaixo;
//  - rugosidade que varia de ponto a ponto (nada brilha por igual);
//  - frestas escuras: o rejunte e as covas da pedra recebem menos luz do céu. Faz o papel do aoMap, que as texturas não
//    trazem: o que é mais escuro do que a vizinhança na própria foto é fundo.
// É a continuação do MACRO_VAR (batcher.js), que varia o tom; o DETALHE só existe junto com ele.
import * as THREE from 'three';
import './ceu.js';
import { terrainAt } from './collision.js';
import { QS } from './qualidade.js';

const blank = new THREE.DataTexture(new Float32Array([0]), 1, 1, THREE.RedFormat, THREE.FloatType); blank.needsUpdate = true;
export const GROUND = {
  map: { value: blank }, // altura do terreno (m)
  box: { value: new THREE.Vector4(0, 0, 1, 1) }, // x0, z0, largura, comprimento
  dirt: { value: new THREE.Vector4(0.6, 0.53, 0.45, 0) }, // cor que multiplica a parede · w: força (0 = desligado)
};

let done = false;
// o batcher chama logo depois de instalar o MACRO_VAR (o DETALHE usa o ruído dele)
export function installDetail() {
if (done) return; done = true;
const C = THREE.ShaderChunk;
C.map_pars_fragment += `
#ifdef DETALHE
	uniform highp sampler2D uGroundMap;
	uniform vec4 uGroundBox;
	uniform vec4 uGroundDirt;
#endif`;
C.map_fragment += `
#if defined( DETALHE ) && defined( MACRO_VAR ) && defined( USE_FOG )
	float dtCav = 1.0, dtDirt = 0.0, dtNoise = 0.5;
	{
		vec3 w = cameraPosition + vFogRay;
		#ifdef USE_MAP
			vec4 dtSoft = texture2D( map, vMapUv, 3.5 );
			// (no reboco claro o relevo é raso: ali a mancha da foto não é fresta, e a parede caiada ficava com cara de mofo)
			float dtPale = smoothstep( 0.18, 0.5, dot( dtSoft.rgb, vec3( 0.333 ) ) );
			dtCav = clamp( 1.0 + dot( sampledDiffuseColor.rgb - dtSoft.rgb, vec3( 0.333 ) ) * mix( 1.7, 0.35, dtPale ), 0.6, 1.1 );
		#endif
		vec3 dtN = normalize( cross( dFdx( vFogRay ), dFdy( vFogRay ) ) );
		float wall = 1.0 - smoothstep( 0.35, 0.7, abs( dtN.y ) );
		dtNoise = mvNoise( w * 2.3 + 11.0 );
		vec2 g = ( w.xz - uGroundBox.xy ) / uGroundBox.zw;
		float h = w.y - texture2D( uGroundMap, g ).r;
		float inside = step( 0.0, g.x ) * step( g.x, 1.0 ) * step( 0.0, g.y ) * step( g.y, 1.0 );
		dtDirt = ( 1.0 - smoothstep( 0.05, 1.35, h + ( dtNoise - 0.5 ) * 0.9 ) ) * wall * inside * uGroundDirt.w;
		float streak = mvNoise( vec3( w.x * 2.4, w.y * 0.14, w.z * 2.4 ) );
		diffuseColor.rgb *= 1.0 - 0.07 * wall * smoothstep( 0.55, 0.85, streak ) * step( 0.001, uGroundDirt.w );
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uGroundDirt.rgb, dtDirt );
	}
#endif`;
C.roughnessmap_fragment += `
#if defined( DETALHE ) && defined( MACRO_VAR ) && defined( USE_FOG )
	roughnessFactor = clamp( roughnessFactor * ( 0.84 + 0.3 * dtNoise ) + dtDirt * 0.12, 0.04, 1.0 );
#endif`;
C.aomap_fragment += `
#if defined( DETALHE ) && defined( MACRO_VAR ) && defined( USE_FOG ) && defined( STANDARD )
	reflectedLight.indirectDiffuse *= dtCav;
	reflectedLight.indirectSpecular *= dtCav * dtCav;
	reflectedLight.directDiffuse *= mix( 1.0, dtCav, 0.35 );
#endif`;
}
{ const prev = THREE.Material.prototype.onBuild;
  THREE.Material.prototype.onBuild = function (object, parameters, renderer) {
    prev.call(this, object, parameters, renderer);
    const u = parameters && parameters.uniforms; if (!u || !(this.defines && 'DETALHE' in this.defines)) return;
    u.uGroundMap = GROUND.map; u.uGroundBox = GROUND.box; u.uGroundDirt = GROUND.dirt;
  }; }

// o batcher chama para cada material de construção
export function markDetail(mat) { if (QS.level === 'alto' && mat.defines && 'MACRO_VAR' in mat.defines) mat.defines = { ...mat.defines, DETALHE: 1 }; }

// depois do terreno pronto: box = [x0, x1, z0, z1]; dirt: [r, g, b, força]
export function setupGround(box, dirt) {
  if (QS.level !== 'alto') return;
  const [x0, x1, z0, z1] = box, w = x1 - x0, d = z1 - z0, N = 1024, nx = Math.min(N, Math.ceil(w / 1.4)), nz = Math.min(N, Math.ceil(d / 1.4));
  const data = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) data[j * nx + i] = terrainAt(x0 + ((i + 0.5) / nx) * w, z0 + ((j + 0.5) / nz) * d);
  const t = new THREE.DataTexture(data, nx, nz, THREE.RedFormat, THREE.FloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; // (linear em float: existe em toda placa do nível alto)
  GROUND.map.value = t; GROUND.box.value.set(x0, z0, w, d); if (dirt) GROUND.dirt.value.set(...dirt); else GROUND.dirt.value.w = 0.75;
}
