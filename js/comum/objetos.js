// Os objetos com que se interage, no estilo de cada cidade: bancos, inscrições (estela, álbum, kōsatsu, edital),
// suportes de fogo para acender e as coisas perdidas das missões. Os fixos entram no mesmo Batcher da cidade (mesmos
// materiais, uma malha por material); o contorno de destaque é uma casca à parte, que só aparece de perto.
import * as THREE from 'three';
import { QS } from './qualidade.js';
import { Batcher, mat4 } from './batcher.js';
import { addRotBox, addCircle } from './collision.js';
import { flameGeometry, flameMaterial } from './fogo.js';
import { mulberry32 } from './util.js';

const V3 = THREE.Vector3;
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const std = (color, rough = 0.85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

// ---- pedra lisa, de um bloco só: as texturas de parede da cidade têm juntas, e uma estela parecia feita de tijolos
const SMOOTH = new Map();
function smooth(color, rough = 0.85, vein = 0) {
  const k = color + ':' + vein; if (SMOOTH.has(k)) return SMOOTH.get(k);
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const p = c.getContext('2d'), r = mulberry32(color + 7);
  p.fillStyle = '#e9e9e9'; p.fillRect(0, 0, S, S);
  const blob = (x, y, R, v, a) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const g = p.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R); g.addColorStop(0, `rgba(${v},${v},${v},${a})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); p.fillStyle = g; p.fillRect(x + dx - R, y + dy - R, R * 2, R * 2); } };
  for (let i = 0; i < 70; i++) blob(r() * S, r() * S, 14 + r() * 46, r() < 0.5 ? 255 : 150, 0.16);
  for (let i = 0; i < 2600; i++) { p.fillStyle = `rgba(${r() < 0.6 ? '70,66,58' : '255,255,255'},${0.06 + r() * 0.16})`; p.fillRect(r() * S, r() * S, 1 + r() * 1.6, 1 + r() * 1.2); }
  p.strokeStyle = 'rgba(96,94,100,0.22)'; for (let i = 0; i < vein; i++) { p.lineWidth = 0.6 + r() * 1.6; p.beginPath(); let x = r() * S, y = r() * S; p.moveTo(x, y); for (let j = 0; j < 9; j++) { x += 8 + r() * 14; y += (r() - 0.35) * 22; p.lineTo(x, y); } p.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ color, map: t, bumpMap: t, bumpScale: 0.6, roughness: rough }); m.userData.uv = { s: 1.3 }; SMOOTH.set(k, m); return m;
}
const BARRO = smooth.bind(null, 0xa8663f, 0.9), CALCARIO = () => smooth(0xd9c49a, 0.9), MARMORE = () => smooth(0xe6e0d2, 0.6, 9), TRAVERTINO = () => smooth(0xd4c6a8, 0.75, 3), GRANITO = () => smooth(0x66645d, 0.94);

// ---- contorno dourado: a mesma forma, inchada ao longo da normal e virada do avesso (sobra só a beirada)
export function outlineMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: 0xffd98a, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;'); };
  return m;
}

// peças: [geometria, material, x, y, z, rx, ry, rz] no quadro do objeto (y = 0 no chão; a frente olha para +z)
const BENCH = {
  // banco maciço de calcário, com a esteira em cima
  egito: (M) => [[box(1.7, 0.4, 0.5), CALCARIO(), 0, 0.2, 0], [box(1.78, 0.06, 0.58), CALCARIO(), 0, 0.43, 0], [box(1.2, 0.025, 0.46), M.esteira, 0, 0.472, 0]],
  // banco de pedra lisa sobre dois apoios
  atenas: (M) => [[box(1.7, 0.1, 0.5), MARMORE(), 0, 0.41, 0], [box(0.2, 0.36, 0.42), MARMORE(), -0.6, 0.18, 0], [box(0.2, 0.36, 0.42), MARMORE(), 0.6, 0.18, 0]],
  roma: (M) => [[box(1.8, 0.11, 0.54), MARMORE(), 0, 0.405, 0], [box(0.16, 0.35, 0.46), TRAVERTINO(), -0.66, 0.175, 0], [box(0.16, 0.35, 0.46), TRAVERTINO(), 0.66, 0.175, 0], [box(0.3, 0.07, 0.5), TRAVERTINO(), -0.66, 0.035, 0], [box(0.3, 0.07, 0.5), TRAVERTINO(), 0.66, 0.035, 0]],
  // shōgi: o banco baixo com pano vermelho
  japao: (M) => [[box(1.8, 0.07, 0.66), M.wood, 0, 0.385, 0], ...[[-0.8, -0.26], [0.8, -0.26], [-0.8, 0.26], [0.8, 0.26]].map(([x, z]) => [box(0.07, 0.36, 0.07), M.wood, x, 0.18, z]), [box(1.6, 0.05, 0.06), M.wood, 0, 0.14, 0], [box(1.84, 0.025, 0.7), M.redCloth, 0, 0.435, 0], [box(1.84, 0.14, 0.015), M.redCloth, 0, 0.375, 0.348]],
  // banco de tábua grossa
  ouropreto: (M) => [[box(1.8, 0.08, 0.4), M.madeira, 0, 0.41, 0], [box(0.08, 0.37, 0.34), M.madeiraEsc, -0.7, 0.185, 0], [box(0.08, 0.37, 0.34), M.madeiraEsc, 0.7, 0.185, 0], [box(1.34, 0.08, 0.05), M.madeiraEsc, 0, 0.2, 0]],
};

// onde o fogo fica (altura e tamanho) e as peças do suporte
const TORCH = {
  // pé alto de cerâmica com a tigela de óleo
  egito: (M) => ({ fy: 1.07, k: 0.85, parts: [[new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.2, 0.06], [0.1, 0.2], [0.075, 0.6], [0.11, 0.86], [0.13, 0.9], [0, 0.9]].map(([x, y]) => new THREE.Vector2(x, y)), 18), BARRO(), 0, 0, 0], [new THREE.LatheGeometry([[0, 0.9], [0.13, 0.9], [0.25, 1.0], [0.27, 1.08], [0.24, 1.08], [0.2, 1.02], [0, 1.0]].map(([x, y]) => new THREE.Vector2(x, y)), 18), BARRO(), 0, 0, 0]] }),
  // trípode de bronze
  atenas: (M) => ({ fy: 1.1, k: 0.9, parts: [...[0, 1, 2].map((i) => { const a = i * 2.094 + 0.5; return [cyl(0.02, 0.028, 1.04, 8), M.bronze, Math.cos(a) * 0.2, 0.51, Math.sin(a) * 0.2, Math.sin(a) * 0.13, 0, -Math.cos(a) * 0.13]; }), [new THREE.TorusGeometry(0.17, 0.014, 6, 20), M.bronze, 0, 0.45, 0, Math.PI / 2], [new THREE.LatheGeometry([[0, 0.94], [0.14, 0.96], [0.25, 1.04], [0.28, 1.12], [0.25, 1.12], [0.2, 1.05], [0, 1.03]].map(([x, y]) => new THREE.Vector2(x, y)), 20), M.bronze, 0, 0, 0]] }),
  // candelabro de bronze com o prato
  roma: (M) => ({ fy: 1.24, k: 0.9, parts: [...[0, 1, 2].map((i) => { const a = i * 2.094; return [box(0.3, 0.05, 0.05), M.bronze, Math.cos(a) * 0.13, 0.04, Math.sin(a) * 0.13, 0, -a, 0]; }), [new THREE.LatheGeometry([[0, 0.05], [0.09, 0.05], [0.05, 0.14], [0.035, 0.3], [0.045, 0.36], [0.032, 0.42], [0.028, 0.95], [0.06, 1.04], [0, 1.04]].map(([x, y]) => new THREE.Vector2(x, y)), 14), M.bronze, 0, 0, 0], [new THREE.LatheGeometry([[0, 1.04], [0.06, 1.04], [0.22, 1.14], [0.27, 1.24], [0.24, 1.24], [0.18, 1.18], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x, y)), 20), M.bronze, 0, 0, 0]] }),
  // ishidōrō: a lanterna de pedra, com a luz dentro da caixa
  japao: (M) => M.toroParts ? { fy: 1.17, k: 0.42, parts: M.toroParts() } : ({ fy: 1.2, k: 0.42, parts: [[cyl(0.34, 0.4, 0.18, 6), GRANITO(), 0, 0.09, 0], [cyl(0.13, 0.15, 0.82, 12), GRANITO(), 0, 0.59, 0], [cyl(0.34, 0.2, 0.16, 6), GRANITO(), 0, 1.08, 0], ...[0, 1, 2, 3].map((i) => [box(0.08, 0.32, 0.08), GRANITO(), (i & 1 ? 1 : -1) * 0.17, 1.32, (i & 2 ? 1 : -1) * 0.17]), [cyl(0.1, 0.46, 0.24, 6), GRANITO(), 0, 1.6, 0], [new THREE.SphereGeometry(0.09, 10, 8), GRANITO(), 0, 1.78, 0]] }),
  // cruzeiro de madeira sobre degraus de pedra, com a candeia de azeite pendurada
  ouropreto: (M) => ({ fy: 1.36, fz: 0.21, k: 0.34, parts: [[box(0.95, 0.2, 0.95), M.cantaria, 0, 0.1, 0], [box(0.62, 0.22, 0.62), M.cantaria, 0, 0.31, 0], [box(0.14, 2.3, 0.14), M.madeiraEsc, 0, 1.57, 0], [box(0.98, 0.13, 0.12), M.madeiraEsc, 0, 2.12, 0], [box(0.035, 0.035, 0.24), M.ferro, 0, 1.78, 0.15], [box(0.2, 0.02, 0.2), M.ferro, 0, 1.33, 0.21], [cyl(0.02, 0.15, 0.1, 4), M.ferro, 0, 1.71, 0.21, 0, Math.PI / 4], ...[0, 1, 2, 3].map((i) => [box(0.014, 0.33, 0.014), M.ferro, (i & 1 ? 1 : -1) * 0.09, 1.5, 0.21 + (i & 2 ? 1 : -1) * 0.09])] }),
};

// inscrições: peças + onde vai o texto [largura, altura, x, y, z, inclinação]
const PLAQUE = {
  egito: (M) => ({ face: [0.78, 1.2, 0, 0.82, 0.092], parts: [[box(1.1, 0.16, 0.44), CALCARIO(), 0, 0.08, 0], [box(0.86, 1.02, 0.18), CALCARIO(), 0, 0.67, 0], [new THREE.CylinderGeometry(0.43, 0.43, 0.18, 26, 1, false, 0, Math.PI), CALCARIO(), 0, 1.18, 0, 0, Math.PI / 2, Math.PI / 2]] }),
  atenas: (M) => ({ face: [0.62, 1.05, 0, 0.83, 0.092], parts: [[box(1.0, 0.2, 0.46), TRAVERTINO(), 0, 0.1, 0], [box(0.72, 1.3, 0.18), MARMORE(), 0, 0.85, 0], [box(0.82, 0.07, 0.26), MARMORE(), 0, 1.53, 0], [cyl(0.41, 0.41, 0.22, 3), MARMORE(), 0, 1.64, 0, -Math.PI / 2, 0, 0, null, [1, 1, 0.36]]] }),
  // o "álbum": a tábua caiada onde se escreviam os avisos públicos
  roma: (M) => ({ face: [1.24, 0.86, 0, 1.32, 0.052], parts: [[box(0.09, 1.95, 0.09), M.darkWood, -0.7, 0.97, 0], [box(0.09, 1.95, 0.09), M.darkWood, 0.7, 0.97, 0], [box(1.4, 0.98, 0.05), M.wood, 0, 1.32, 0.02], [box(1.56, 0.06, 0.14), M.darkWood, 0, 1.86, 0.02]] }),
  // kōsatsu: a tábua dos decretos, com telhadinho
  japao: (M) => ({ face: [1.14, 0.62, 0, 1.55, 0.052], parts: [[box(0.1, 1.95, 0.1), M.darkWood, -0.62, 0.97, 0], [box(0.1, 1.95, 0.1), M.darkWood, 0.62, 0.97, 0], [box(1.2, 0.7, 0.05), M.wood, 0, 1.55, 0.02], [box(1.6, 0.05, 0.34), M.darkWood, 0, 2.03, 0.13, 0.42], [box(1.6, 0.05, 0.34), M.darkWood, 0, 2.03, -0.13, -0.42], [box(1.64, 0.07, 0.08), M.darkWood, 0, 2.11, 0], [box(1.5, 0.14, 0.5), M.stone, 0, 0.07, 0]] }),
  ouropreto: (M) => ({ face: [0.6, 0.8, 0, 1.42, 0.052], parts: [[box(0.1, 1.95, 0.1), M.madeiraEsc, -0.42, 0.97, 0], [box(0.1, 1.95, 0.1), M.madeiraEsc, 0.42, 0.97, 0], [box(0.78, 0.98, 0.05), M.madeira, 0, 1.42, 0.02], [box(1.06, 0.06, 0.2), M.madeiraEsc, 0, 1.97, 0.02]] }),
};

// pedra em pé, com a frase de cima a baixo (o portão dos templos zen)
PLAQUE.pilar = (M) => ({ w: 0.4, face: [0.26, 1.14, 0, 0.98, 0.152], parts: [[box(0.62, 0.22, 0.56), GRANITO(), 0, 0.11, 0], [box(0.34, 1.5, 0.3), GRANITO(), 0, 0.95, 0], [cyl(0.02, 0.235, 0.12, 4), GRANITO(), 0, 1.76, 0, 0, Math.PI / 4]] });

// as coisas perdidas das missões (no chão), com materiais próprios
const ITEM = {
  sistro: () => { const br = std(0xb98a42, 0.32, 0.85); return [[cyl(0.016, 0.02, 0.2, 10), std(0x24485a, 0.6), 0, 0.02, 0.17, Math.PI / 2], [new THREE.TorusGeometry(0.075, 0.009, 8, 26), br, 0, 0.022, -0.01, Math.PI / 2], ...[-0.035, 0, 0.035].map((z) => [cyl(0.004, 0.004, 0.2, 6), br, 0, 0.026, z - 0.01, 0, 0, Math.PI / 2]), ...[-0.05, 0.0, 0.05].map((x) => [cyl(0.014, 0.014, 0.004, 10), br, x, 0.03, -0.01, Math.PI / 2])]; },
  rolo: () => { const p = std(0xd9c596, 0.95); return [[cyl(0.032, 0.032, 0.3, 14), p, 0, 0.035, 0, 0, 0, Math.PI / 2], [cyl(0.026, 0.026, 0.3, 14), p, 0, 0.03, 0.07, 0, 0, Math.PI / 2], [box(0.29, 0.003, 0.08), p, 0, 0.055, 0.035], [cyl(0.0335, 0.0335, 0.02, 14), std(0x8a2a22, 0.8), 0.03, 0.035, 0, 0, 0, Math.PI / 2]]; },
  nemesis: () => { const b = std(0xb4643e, 0.9); return [[box(0.09, 0.03, 0.07), b, 0, 0.015, 0], [new THREE.LatheGeometry([[0, 0.03], [0.036, 0.03], [0.03, 0.08], [0.02, 0.12], [0.026, 0.15], [0.012, 0.175], [0, 0.178]].map(([x, y]) => new THREE.Vector2(x, y)), 12), b, 0, 0, 0], [new THREE.SphereGeometry(0.017, 10, 8), b, 0, 0.192, 0], ...[-1, 1].map((s) => [box(0.05, 0.075, 0.008), b, s * 0.036, 0.135, -0.014, 0.1, s * 0.5, s * -0.35])]; },
  caderno: () => { const p = std(0xe9dfc4, 0.95); return [[box(0.15, 0.022, 0.21), p, 0, 0.018, 0, 0, 0.2], [box(0.154, 0.005, 0.214), std(0x1d2a40, 0.85), 0, 0.032, 0, 0, 0.2], [box(0.05, 0.003, 0.14), p, -0.03, 0.036, 0, 0, 0.2]]; },
  canudo: () => { const l = std(0x7d8180, 0.5, 0.7); return [[cyl(0.028, 0.028, 0.26, 16), l, 0, 0.03, 0, 0, 0.3, Math.PI / 2, 'YXZ'], [cyl(0.031, 0.031, 0.07, 16), l, 0.095, 0.03, -0.029, 0, 0.3, Math.PI / 2, 'YXZ'], [new THREE.TorusGeometry(0.09, 0.005, 5, 18), std(0x5a3a22, 0.9), -0.05, 0.008, 0.09, Math.PI / 2]]; },
};

const matrixOf = ([, , x, y, z, rx = 0, ry = 0, rz = 0, order = 'XYZ', s]) => mat4(x, y, z, rx, ry, rz, ...(s || [1, 1, 1]), order || 'XYZ');

// uma fábrica por cidade; tudo que for criado entra na cena de uma vez em build()
export function createObjects({ city, scene, M, sky, glowMap }) {
  const B = new Batcher(), outline = outlineMaterial(), later = [];
  const frameOf = (x, y, z, ry) => mat4(x, y, z, 0, ry, 0);
  // a casca de destaque: as mesmas peças, juntas num grupo que começa escondido
  const shell = (parts, frame) => {
    const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(frame); g.visible = false;
    for (const p of parts) { const m = new THREE.Mesh(p[0], outline); m.matrixAutoUpdate = false; m.matrix.copy(matrixOf(p)); m.layers.set(1); m.renderOrder = 3; g.add(m); }
    later.push(g); return g;
  };
  const fixed = (parts, x, y, z, ry) => {
    const frame = frameOf(x, y, z, ry);
    for (const p of parts) B.add(p[0], p[1] || M.wood || M.marble, frame.clone().multiply(matrixOf(p)));
    return shell(parts, frame);
  };

  const cheap = QS.level === 'minimo' || QS.level === 'celular', cone = new THREE.ConeGeometry(0.16, 0.55, 9, 1); cone.translate(0, 0.27, 0);
  const glowMat = new THREE.SpriteMaterial({ map: glowMap || null, color: 0xff9a40, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });

  return {
    bench(x, y, z, ry) { addRotBox(x, z, 1.7, 0.5, ry, y - 1, y + 0.46); return { mesh: fixed(BENCH[city](M), x, y, z, ry), seat: new V3(x + Math.sin(ry) * 0.02, y + 0.46, z + Math.cos(ry) * 0.02) }; },
    torch(x, y, z, ry) {
      const T = TORCH[city](M); addCircle(x, z, city === 'ouropreto' ? 0.5 : 0.28, y - 1, y + 1.2);
      const mesh = fixed(T.parts, x, y, z, ry), fire = new THREE.Group(), fz = T.fz || 0;
      fire.position.set(x + Math.sin(ry) * fz, y + T.fy, z + Math.cos(ry) * fz);
      const glow = new THREE.Sprite(glowMat); glow.scale.setScalar(2.6); glow.position.y = 0.3; glow.layers.set(1);
      const flame = cheap ? new THREE.Mesh(cone, sky.flameMat) : new THREE.Mesh(flameGeometry(), flameMaterial()); if (!cheap) { flame.layers.set(1); flame.renderOrder = 2; } fire.add(flame, glow); fire.visible = false; later.push(fire);
      return { mesh, fire, k: T.k };
    },
    plaque(x, y, z, ry, canvas, shape) {
      const P = (PLAQUE[shape] || PLAQUE[city])(M), [w, h, px, py, pz] = P.face, mesh = fixed(P.parts, x, y, z, ry);
      addRotBox(x, z, P.w || 1.1, 0.3, ry, y - 1, y + 1.6); this.text(x, y, z, ry, canvas, w, h, px, py, pz); return { mesh };
    },
    // só o texto, sobre uma pedra que já existe na cidade
    text(x, y, z, ry, canvas, w, h, px = 0, py = 0, pz = 0) {
      const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, color: canvas.opaque ? 0xb9b4aa : 0xffffff, roughness: 0.92, ...(canvas.opaque ? {} : { transparent: true, depthWrite: false }) }));
      m.matrixAutoUpdate = false; m.matrix.copy(frameOf(x, y, z, ry).multiply(mat4(px, py, pz))); m.receiveShadow = true; if (!canvas.opaque) m.layers.set(1); later.push(m);
      m.userData.far = 60; return m;
    },
    item(kind, x, y, z, ry, h) {
      // (h: altura do chão; a peça deita na inclinação do terreno, senão metade dela sumia na ladeira)
      const parts = ITEM[kind](), g = new THREE.Group(), e = 0.2, up = new V3(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
      const frame = new THREE.Matrix4().compose(new V3(x, y + 0.006, z), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), up), new V3(1.35, 1.35, 1.35)).multiply(mat4(0, 0, 0, 0, ry, 0));
      for (const p of parts) { const m = new THREE.Mesh(p[0], p[1]); m.matrixAutoUpdate = false; m.matrix.copy(matrixOf(p)); m.castShadow = true; g.add(m); }
      g.matrixAutoUpdate = false; g.matrix.copy(frame); later.push(g);
      return { mesh: shell(parts, frame), body: g };
    },
    outline, glowMat,
    build() { B.build(scene); for (const o of later) { scene.add(o); o.updateMatrixWorld(true); } later.length = 0; },
  };
}
