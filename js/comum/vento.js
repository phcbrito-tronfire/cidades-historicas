// Vento na vegetação: as folhas, o capim, o trigo e as palmeiras balançam. Tudo no vertex shader: cada planta desloca os
// vértices conforme a altura deles (o pé não sai do lugar), com uma onda que atravessa o campo — as plantas não balançam
// todas juntas — e um tremor miúdo na ponta das folhas. Vale para o que é instanciado e é folhagem; a sombra
// recortada (customDepthMaterial) balança junto. Desligado no mínimo e no celular.
import * as THREE from 'three';
import './ceu.js';
import { QS } from './qualidade.js';

export const WIND = { value: new THREE.Vector4(0.8, 0.6, 0, 1) }; // direção (x, z), tempo, força

const C = THREE.ShaderChunk;
C.uv_pars_vertex += `
#ifdef VENTO
	uniform vec4 uWind;
#endif`;
C.begin_vertex += `
#if defined( VENTO ) && defined( USE_INSTANCING )
	{
		mat3 wM = mat3( instanceMatrix );
		vec3 wO = instanceMatrix[ 3 ].xyz, wP = wM * position;
		float wH = max( wP.y, 0.0 );
		float ph = dot( wO.xz, uWind.xy ) * 0.22 + fract( sin( dot( wO.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5 ) * 1.6;
		float gust = 0.55 + 0.45 * sin( uWind.z * 0.37 + dot( wO.xz, uWind.xy ) * 0.03 );
		// planta baixa dobra bastante para o tamanho dela; árvore alta, poucos centímetros (o tronco não balança)
		float amp = min( wH * 0.13, 0.05 + wH * 0.012 ) * gust;
		vec3 wD = vec3( uWind.x, 0.0, uWind.y ) * ( 0.45 + sin( uWind.z * 1.7 - ph ) ) * amp;
		wD += vec3( sin( uWind.z * 5.1 + wP.x * 4.0 + ph * 7.0 ), 0.6 * sin( uWind.z * 6.3 + wP.z * 5.0 + ph * 5.0 ), cos( uWind.z * 4.7 + wP.z * 4.0 + ph * 3.0 ) ) * min( wH * 0.03, 0.022 ) * gust;
		// do mundo para o eixo da instância (giro + escala por igual: a transposta, dividida pela escala ao quadrado)
		transformed += ( wD * uWind.w * wM ) / max( dot( wM[ 1 ], wM[ 1 ] ), 1e-6 );
	}
#endif`;
{ const prev = THREE.Material.prototype.onBuild;
  THREE.Material.prototype.onBuild = function (object, parameters, renderer) {
    prev.call(this, object, parameters, renderer);
    const u = parameters && parameters.uniforms; if (u && this.defines && 'VENTO' in this.defines) u.uWind = WIND;
  }; }

// marca a vegetação da cena. Chamar com todos os modelos carregados e ANTES do aquecimento (os shaders compilam lá)
export function setupWind(scene, { force = 1, dir = [0.8, 0.6] } = {}) {
  if (QS.level === 'minimo' || QS.level === 'celular') return { update() {} };
  const mark = (m) => { if (m.defines && 'VENTO' in m.defines) return; m.defines = { ...(m.defines || {}), VENTO: 1 }; m.needsUpdate = true; };
  let n = 0;
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !o.material || o.userData.noWind) return;
    const m = o.material; if (Array.isArray(m) || !m.isMeshStandardMaterial) return;
    // folha recortada (alphaTest), copa de volume (textura de folhagem + cor por vértice) ou o que pedir (userData.wind)
    if (!(m.alphaTest > 0 || (m.map && m.vertexColors && !m.flatShading) || m.userData.wind)) return;
    mark(m); if (o.customDepthMaterial) mark(o.customDepthMaterial); n++;
  });
  WIND.value.set(dir[0], dir[1], 0, force);
  console.info('vento: grupos de plantas', n);
  return { update(t) { WIND.value.z = t; } };
}
