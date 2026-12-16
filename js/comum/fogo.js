// A chama: em vez de dois cones lisos, um plano que gira para a câmera com o fogo desenhado no shader (ruído subindo,
// miolo claro, pontas que se soltam). Custa dois triângulos por tocha — menos que os cones — e entra também nas tochas
// que a cidade já tinha (upgradeFlames). No nível mínimo e no celular ficam os cones de antes.
import * as THREE from 'three';

const NOISE = 'float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }';
export const fireTime = { value: 0 };
let mat = null, geo = null;

export function flameMaterial() {
  return mat ||= new THREE.ShaderMaterial({
    uniforms: { uT: fireTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false,
    vertexShader: `varying vec2 vU; varying float vS; void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = m * instanceMatrix;
      #endif
      vec3 c = m[3].xyz; float sx = length(m[0].xyz), sy = length(m[1].xyz);
      vec3 d = cameraPosition - c; d.y = 0.0; d = normalize(d + vec3(1e-4, 0.0, 0.0)); vec3 r = vec3(d.z, 0.0, -d.x);
      vU = uv; vS = fract(sin(dot(c.xz, vec2(12.9, 78.2))) * 4375.5);
      vec3 w = c + r * position.x * sx + vec3(0.0, position.y * sy, 0.0) + d * 0.05 * sx;
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
    }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying float vS; ${NOISE}
    void main() {
      float y = vU.y, t = uT * 1.25 + vS * 37.0; vec2 q = vec2(vU.x * 2.0 - 1.0, y);
      q.x += (n2(vec2(y * 2.2 - t * 1.7, vS * 9.0)) - 0.5) * 0.75 * y;               // a chama inteira balança
      float a = n2(vec2(q.x * 2.6 + vS * 5.0, y * 2.4 - t * 2.6)), b = n2(vec2(q.x * 5.5, y * 5.0 - t * 4.2 + vS * 3.0)); float n = a * 0.65 + b * 0.35;
      float w = 0.62 * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.12, 0.2, y);      // larga embaixo, fina na ponta
      float f = 1.0 - abs(q.x) / max(w, 0.001); f += (n - 0.52) * (0.5 + y * 1.9);
      float body = smoothstep(0.0, 0.42, f), core = smoothstep(0.38, 1.05, f + (0.35 - y) * 0.55);
      vec3 col = mix(vec3(1.0, 0.16, 0.02), vec3(1.0, 0.48, 0.09), smoothstep(0.05, 0.6, f)); col = mix(col, vec3(1.0, 0.84, 0.42), core);
      float al = body * smoothstep(1.0, 0.72, y); if (al < 0.01) discard;
      gl_FragColor = vec4(col * (1.0 + core * 1.1) * al, al * 0.82);
    }`,
  });
}
export function flameGeometry() { if (!geo) { geo = new THREE.PlaneGeometry(0.62, 0.86); geo.translate(0, 0.37, 0); } return geo; }

// as tochas da cidade passam a usar a mesma chama (as instâncias das quatro cidades e os grupos de Mênfis)
export function upgradeFlames(sky) {
  const swap = (m) => { m.geometry = flameGeometry(); m.material = flameMaterial(); m.castShadow = false; m.layers.set(1); m.renderOrder = 2; };
  if (sky.flameI) { swap(sky.flameI[0]); sky.flameI[1].count = 0; }
  for (const f of sky.flameObjs || []) { swap(f.g.children[0]); f.g.children[1].scale.setScalar(0); }
}
// a tocha que o explorador leva na mão à noite (a lanterna de papel do Japão fica como é)
export function upgradeHandTorch(player) {
  const T = player.torch; if (!T || T.style === 'chochin') return;
  const g = flameGeometry().clone(); g.scale(0.42, 0.42, 1); T.f1.geometry = g; T.f1.material = flameMaterial(); T.f1.layers.set(1); T.f1.renderOrder = 2;
  for (const m of T.flame.children) if (m.isMesh && m !== T.f1) { m.userData.off = true; m.visible = false; }
}
