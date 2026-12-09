// O chão da Quinta da Boa Vista, num futuro sem ninguém: o palácio no alto de uma colina baixa, com a esplanada
// de saibro na frente, a balaustrada das urnas na beira dela, o barranco de grama descendo para o parque, e a
// alameda reta de palmeiras-imperiais saindo do palácio para o portão. Tudo tomado pelo mato.
// Mundo: a fachada principal fica em z = 0 e olha para -z (o parque); o palácio vai para +z.
import * as THREE from 'three';
import { setTerrain, setWater } from '../comum/collision.js';
import { fbm, smoothstep } from '../comum/util.js';

export const PY = 6; // a altura da esplanada e do piso térreo do palácio
export const PARK = 1.4; // a altura média do parque, lá embaixo
export const BOUNDS = [-210, 210, -290, 150]; // x0, x1, z0, z1 andáveis
export const ESPLANADA = { x0: -84, x1: 84, z0: -16, z1: 118 }; // o plateau do palácio (a frente dele é a balaustrada)
export const ALAMEDA = 4.2; // a meia-largura da alameda central

// a distância (para fora) até o plateau: 0 dentro dele
const fora = (x, z) => { const E = ESPLANADA, dx = Math.max(E.x0 - x, 0, x - E.x1), dz = Math.max(E.z0 - z, 0, z - E.z1); return Math.hypot(dx, dz); };

export function terrainHeight(x, z) {
  const park = PARK + (fbm(x * 0.012 + 7, z * 0.012 + 3, 3) - 0.5) * 1.6 + smoothstep(170, 420, Math.hypot(x, z - 40)) * 14 * fbm(x * 0.004, z * 0.004, 2);
  const d = fora(x, z);
  if (d <= 0) return PY;
  // o barranco gramado: mais comprido na frente (desce até o parque ao longo de uns 30 m)
  return PY + (park - PY) * smoothstep(0, z < ESPLANADA.z0 ? 30 : 26, d);
}
// na alameda, a rampa é reta (o saibro desce em linha, sem os calombos do barranco)
export function groundHeight(x, z) {
  if (Math.abs(x) < ALAMEDA + 0.6 && z < ESPLANADA.z0 && z > -60) { const t = smoothstep(ESPLANADA.z0, -48, z); return PY - (PY - terrainHeight(x, -60)) * t; }
  return terrainHeight(x, z);
}
setTerrain(groundHeight);
setWater(() => -Infinity);

// o que cobre o chão: 0 grama alta, 1 saibro (a esplanada e a alameda), com o mato avançando sobre ele
export function saibroAt(x, z) {
  const E = ESPLANADA;
  let s = 0;
  if (z > E.z0 + 0.2 && z < 0 && x > E.x0 + 2 && x < E.x1 - 2) s = 1; // a esplanada, entre a balaustrada e o palácio
  if (Math.abs(x) < ALAMEDA && z < E.z0 + 0.3 && z > -280) s = 1; // a alameda central
  if (Math.abs(z + 130) < 3 && Math.abs(x) < 120) s = 1; // a alameda que cruza
  if (!s) return 0;
  const mato = fbm(x * 0.09 + 11, z * 0.09 + 5, 3);
  return Math.max(0, Math.min(1, 1.75 - mato * 1.7 - (z < -60 ? 0.3 : 0))); // (manchas de capim no meio do saibro)
}

function terrainMaterial(tex) {
  const P = tex.pbr, g = P.sparse_grass, s = P.rocky_trail;
  const mat = new THREE.MeshStandardMaterial({ map: g.map, normalMap: g.normalMap, roughness: 1, vertexColors: true });
  mat.userData.noMacro = true;
  const U = { uSaibro: { value: s.map } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float saibro;\nvarying float vSaibro;\nvarying vec2 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSaibro = saibro;\nvW = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSaibro;\nvarying float vSaibro;\nvarying vec2 vW;')
      .replace('#include <map_fragment>', `
        vec4 gA = texture2D(map, vW / 3.2);
        vec4 gB = texture2D(map, vW / 11.0 + 0.37);
        vec3 grama = mix(mix(gA.rgb, gB.rgb, 0.35), vec3(0.24, 0.34, 0.13), 0.45) * 1.15; // (o gramado que virou pasto: mais verde que a terra da foto)
        vec3 saib = texture2D(uSaibro, vW / 3.5).rgb * vec3(1.08, 0.98, 0.86);
        diffuseColor.rgb *= mix(grama, saib, smoothstep(0.25, 0.75, vSaibro));`);
  };
  return mat;
}

function terrainMesh(mat, x0, x1, z0, z1, step, far = false) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), sb = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, groundHeight(x, z) - (far ? 0.6 : 0));
    const v = 0.82 + fbm(x * 0.05, z * 0.05, 2) * 0.3, seco = fbm(x * 0.02 + 40, z * 0.02, 2);
    col[i * 3] = v * (0.95 + seco * 0.2); col[i * 3 + 1] = v; col[i * 3 + 2] = v * 0.9;
    sb[i] = far ? 0 : saibroAt(x, z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('saibro', new THREE.BufferAttribute(sb, 1));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
  return m;
}

export function buildTerrain(scene, tex) {
  const mat = terrainMaterial(tex);
  const near = terrainMesh(mat, -240, 240, -320, 180, 1);
  const far = terrainMesh(mat, -3000, 3000, -3000, 3000, 30, true);
  far.receiveShadow = false;
  scene.add(near, far);
  return { terrain: near, far, mat };
}

// os morros do Rio no horizonte: a Serra da Tijuca a sudoeste, o maciço do Corcovado a sul, verdes e azulados
export function buildHorizon(scene) {
  const R = 5200, SEG = 360, ROWS = 6;
  const geo = new THREE.CylinderGeometry(R, R, 1, SEG, ROWS, true);
  const p = geo.attributes.position, colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i) + 0.5, a = Math.atan2(z, x), dx = Math.cos(a), dz = Math.sin(a);
    const serra = Math.max(0, -Math.sin(a + 0.5)); // (mais alto para o sul e o oeste: a serra; ao norte, morros baixos)
    const ridge = 1 - Math.abs(2 * fbm(dx * 3 + 2, dz * 3 + 9, 4) - 1);
    const top = 60 + serra * (260 + ridge * 420) + ridge * 90 + fbm(a * 22, 1, 2) * 50;
    const k = 1 - y * 0.08;
    p.setXYZ(i, x * k, -20 + y * top, z * k);
    const shade = 0.68 + y * 0.3; colors[i * 3] = 0.44 * shade; colors[i * 3 + 1] = 0.54 * shade; colors[i * 3 + 2] = 0.5 * shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, side: THREE.DoubleSide });
  const U = { uHaze: { value: new THREE.Color(0xc4cfd6) } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHaze;\nvarying float vH;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nfloat hz = 0.45 + 0.4 * (1.0 - smoothstep(0.0, 500.0, vH));\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, hz);');
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.userData.haze = U.uHaze;
  scene.add(mesh);
  return mesh;
}

export function placeName(x, z) {
  if (z > 0.9 && z < 16 && Math.abs(x) < 11.5) return 'Saguão do Museu Nacional';
  if (z > 0.9 && z < 16 && x < -11.5 && x > -51.2) return x > -37.2 ? 'Salas do museu' : x > -44.3 ? 'Sala das expedições' : 'Sala da ampulheta';
  if (z > -1 && z < 118 && Math.abs(x) < 60) return 'Paço de São Cristóvão';
  if (z > ESPLANADA.z0 && z <= 0) return 'Esplanada do palácio';
  if (Math.abs(x) < ALAMEDA + 1 && z < ESPLANADA.z0) return 'Alameda das palmeiras';
  return 'Quinta da Boa Vista';
}
