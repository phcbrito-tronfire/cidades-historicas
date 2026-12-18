// Paredes rebocadas e telhados que medem a si mesmos (gráfico alto): o mesmo padrão em Roma e em Atenas.
//  A = { wallM, wallN (máscara e relevo da parede, 20 x 20 m), brick (o miolo da parede), paint (tinta), plaster (reboco) }
import * as THREE from 'three';
import { layerMaterial } from './camadas.js';

// A parede rebocada mede a si mesma: metros ao longo da parede e altura desde o pé (para o tijolo aparecer embaixo e a
// máscara de 20 x 20 m cair sempre na mesma escala); paredes redondas (cúpulas, tambores) medem pelo arco.
// (limit: até quantos cantos a peça é reta; lift: altura já contada embaixo da peça, conforme a altura dela)
export const measureWall = (limit, lift = null) => (g) => {
  g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, base = bb.min.y - (lift ? lift(bb.max.y - bb.min.y) : 0);
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, round = n > limit;
  const U = new Float32Array(n * 2), Mt = new Float32Array(n * 2), T = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    if (Math.abs(ny) > 0.7) { Mt[i * 2] = x; Mt[i * 2 + 1] = z; U[i * 2] = x / 20; U[i * 2 + 1] = z / 20; T[i * 3] = 1; continue; }
    const l = Math.hypot(nx, nz) || 1, tx = nz / l, tz = -nx / l;
    const u = round ? Math.atan2(z - cz, x - cx) * Math.hypot(x - cx, z - cz) : x * tx + z * tz, h = y - base;
    Mt[i * 2] = u; Mt[i * 2 + 1] = h; U[i * 2] = u / 20; U[i * 2 + 1] = h / 20; T[i * 3] = tx; T[i * 3 + 2] = tz;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('metros', new THREE.BufferAttribute(Mt, 2)); g.setAttribute('tanU', new THREE.BufferAttribute(T, 3));
};
export const wallAttrs = measureWall(24);

// reboco pintado sobre tijolo: tinta (tingida), reboco sem tinta onde ela gastou e tijolo onde o reboco caiu.
// tint = cor da tinta; wear = quanto a tinta gastou; fall = quanto o reboco caiu; dado = faixa de baixo (até 1,1 m); wash = quanto o encardido foi lavado
export function plasterWall(A, { tint, wear = 0, fall = 0, dado = null, clean = false, keep = 0, wash = 0.3 }) {
  const v = (a) => a.map((c) => c.toFixed(3)).join();
  const m = layerMaterial({ mask: A.wallM, normal: A.wallN, A: A.brick, B: A.paint, C: A.plaster, sA: 2.0, sB: 2.2, sC: 1.9, relief: 1.0, detail: [1, 0.7, 0.9], pre: `
wC = clamp( ( mk.g - 0.5 + ${wear.toFixed(2)} ) * 4.0 + ( nC.z - nB.z ) * 1.2 + 0.5, 0.0, 1.0 );
${fall > 0 ? `wA = max( wA, smoothstep( ${(0.8 - fall).toFixed(2)}, ${(0.86 - fall).toFixed(2)}, mk.g + ( nA.z - 0.5 ) * 0.3 ) );` : ''}
${clean ? 'wA *= smoothstep( 0.70, 0.76, mk.g ); mk.b = mix( mk.b, 1.0, 0.55 );' : ''}
${keep ? `wA *= smoothstep( ${(0.5 + keep).toFixed(2)}, ${(0.58 + keep).toFixed(2)}, mk.g ); mk.b = mix( mk.b, 1.0, ${wash.toFixed(2)} );` : ''}
wA = max( wA, smoothstep( 0.42, 0.12, vM.y + ( mk.g - 0.5 ) * 0.5 + ( nB.z - 0.5 ) * 0.2 ) );
cB *= vec3( ${v(tint)} );
${dado ? `cB *= mix( vec3( ${v(dado)} ), vec3( 1.0 ), smoothstep( 1.08, 1.14, vM.y ) );` : ''}
cC *= mix( vec3( 1.0 ), vec3( ${v(tint)} ), 0.6 ); // tinta desbotada, não reboco cru
mk.b *= 1.0 - 0.18 * smoothstep( 0.8, 0.0, vM.y );` });
  m.userData = { uv: { s: 1 }, attrs: wallAttrs, noMacro: true };
  return m;
}

// telhado: as telhas descem pela água do telhado, para o lado que for (medidas em metros ao longo da cumeeira e da descida)
export function roofAttrs(g) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, U = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i), l = Math.hypot(nx, nz);
    if (l < 0.03) { U[i * 2] = x; U[i * 2 + 1] = -z; continue; }
    const sx = nx / l, sz = nz / l; U[i * 2] = x * sz - z * sx; U[i * 2 + 1] = Math.abs(ny) > 0.3 ? -(x * sx + z * sz) / Math.abs(ny) : y;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
}
