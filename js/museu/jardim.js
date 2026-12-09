// O jardim da Quinta, sem jardineiro há muito tempo: a balaustrada da esplanada com as urnas de terracota (umas
// caídas), os postes de ferro tortos, a alameda de palmeiras-imperiais — a palmeira que D. João trouxe e que virou
// a marca dos jardins do Império —, as árvores grandes do parque (mangueiras e figueiras), o capim alto tomando tudo
// e os urubus rodando no céu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batcher } from '../comum/batcher.js';
import { addBox, addCircle } from '../comum/collision.js';
import { toTexture } from '../ouropreto/textures.js';
import { fbm, mulberry32 } from '../comum/util.js';
import { PY, ESPLANADA, ALAMEDA, groundHeight, saibroAt } from './terreno.js';
import { PAL, URNA_P } from './palacio.js';

const R = mulberry32(1808);
const rr = (a, b) => a + R() * (b - a);
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------- texturas ----------------
// o tronco da palmeira-imperial: cinza-claro, liso, com os anéis das folhas que caíram; em cima, o palmito verde
function palmTrunkTex() {
  return toTexture(cv(64, 512, (x, W, H) => {
    x.fillStyle = '#b8b2a6'; x.fillRect(0, 0, W, H);
    for (let y = H * 0.16; y < H; y += 5 + R() * 4) { x.fillStyle = `rgba(60,56,48,${0.15 + R() * 0.2})`; x.fillRect(0, y, W, 1.5); }
    for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '255,255,250' : '70,70,60'},0.08)`; x.fillRect(R() * W, H * 0.16 + R() * H * 0.84, 3, 6); }
    const g = x.createLinearGradient(0, 0, 0, H * 0.16); g.addColorStop(0, '#5f7a3a'); g.addColorStop(0.85, '#6e8a44'); g.addColorStop(1, '#8a8a6a'); x.fillStyle = g; x.fillRect(0, 0, W, H * 0.16);
  }));
}
// a folha da palmeira: a nervura e os folíolos pendentes dos dois lados (o fundo transparente)
function frondTex() {
  const t = toTexture(cv(512, 128, (x, W, H) => {
    for (let i = 6; i < W - 4; i += 4) {
      const l = 58 * Math.sin((i / W) * Math.PI * 0.95 + 0.1) + 6;
      for (const sg of [-1, 1]) { x.strokeStyle = ['#3e5a24', '#4a6a2a', '#577832', '#36501e'][(i / 4 + (sg > 0 ? 1 : 0)) % 4 | 0]; x.lineWidth = 2.6; x.beginPath(); x.moveTo(i, H / 2); x.quadraticCurveTo(i + 6, H / 2 + sg * l * 0.5, i + 10, H / 2 + sg * l); x.stroke(); }
    }
    x.strokeStyle = '#8a8a5a'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
  }));
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// as folhas das árvores grandes: manchas verdes miúdas
function leafTex(base, dots, seed) {
  const r = mulberry32(seed);
  const t = toTexture(cv(256, 256, (x, S) => {
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = dots[v < 0.45 ? 0 : v < 0.8 ? 1 : 2]; x.beginPath(); x.ellipse(r() * S, r() * S, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, 7); x.fill(); }
  }));
  t.repeat.set(3, 3); return t;
}
// o capim alto (o colonião que tomou o gramado): touceira de folhas compridas, verdes e secas
function capimTex() {
  const t = toTexture(cv(128, 192, (x, W, H) => {
    for (let i = 0; i < 70; i++) {
      const bx = 8 + R() * 112, tip = bx + (R() - 0.5) * 60, ty = 6 + R() * 70, v = R();
      x.strokeStyle = v < 0.3 ? 'rgba(176,164,112,0.95)' : v < 0.65 ? 'rgba(112,130,66,0.95)' : 'rgba(84,104,50,0.95)'; x.lineWidth = 1.4 + R();
      x.beginPath(); x.moveTo(W / 2 + (R() - 0.5) * 30, H); x.quadraticCurveTo(bx, H * 0.5, tip, ty); x.stroke();
    }
  }));
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
// a terracota das urnas grandes da balaustrada, com o limo
function terracotaTex() {
  return toTexture(cv(128, 128, (x, W, H) => { x.fillStyle = '#8e4c3a'; x.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${R() < 0.5 ? '60,70,40' : '200,120,90'},${0.06 + R() * 0.12})`; x.fillRect(R() * W, R() * H, 2 + R() * 8, 2 + R() * 8); } }));
}

// ---------------- geometrias ----------------
// a palmeira-imperial, com 1 m de altura de tronco por unidade de escala (o tronco tem 20 m na escala 1)
function palmGeo(Fr) {
  const H = 20, prof = [[0.4, 0], [0.32, 0.6], [0.27, 3], [0.29, 8], [0.26, 13], [0.22, 16.6], [0.24, 17.2], [0.28, 18.6], [0.25, 19.7], [0.12, 20.4], [0.02, 20.8]];
  const trunk = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 10);
  { const uv = trunk.attributes.uv, p = trunk.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / 20.8); } // (v pela altura: o verde do palmito fica no alto)
  const fr = [];
  for (let i = 0; i < Fr; i++) {
    const L = 5.2 + (i % 3) * 0.6, g = new THREE.PlaneGeometry(L, 2.2, 12, 2), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j) + L / 2, w = p.getY(j); const up = i < 4 ? 1.1 : i < 10 ? 0.65 : 0.25;
      p.setXYZ(j, x, x * up - x * x * (0.09 + (i % 4) * 0.02) - Math.abs(w) * 0.55, w * 0.9); }
    g.computeVertexNormals();
    g.rotateY((i / Fr) * Math.PI * 2 + (i % 2) * 0.4); g.translate(0, H - 0.3 + (i < 4 ? 0.4 : 0), 0); fr.push(g);
  }
  return { trunk, fronds: mergeGeometries(fr) };
}
// tufo: esfera amassada (clara em cima, escura embaixo)
function tuft(rx, ry, rz, cx, cy, cz, seed) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (fbm(x * 2.2 + seed, y * 2.2 + z * 1.7, 3) - 0.5) * 0.7;
    p.setXYZ(i, cx + x * rx * k, cy + y * ry * k, cz + z * rz * k); const l = 0.55 + 0.5 * (y * 0.5 + 0.5); col.push(l * 0.95, l, l * 0.9);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function limb(a, b, r0, r1) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r1, r0, L, 7); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g; }
// a árvore grande do parque: tronco grosso, galhos abertos, copa larga em vários tufos (mangueira / figueira)
function treeGeo(seed, H = 14) {
  const r = mulberry32(seed), wood = [limb(V(0, -0.5, 0), V(0, H * 0.38, 0), 0.75, 0.55)], leaves = [];
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r(), out = H * (0.22 + r() * 0.12), top = H * (0.62 + r() * 0.2), tip = V(Math.cos(a) * out, top, Math.sin(a) * out);
    wood.push(limb(V(0, H * 0.34, 0), tip, 0.42, 0.18));
    leaves.push(tuft(H * 0.24, H * 0.17, H * 0.24, tip.x, tip.y + H * 0.06, tip.z, seed + i * 3));
  }
  leaves.push(tuft(H * 0.3, H * 0.2, H * 0.3, 0, H * 0.86, 0, seed + 50));
  return { wood: mergeGeometries(wood.map((g) => g.toNonIndexed())), leaves: mergeGeometries(leaves) };
}

// vento: as folhas e o capim balançam (o deslocamento cresce com a altura da peça)
function sway(mat, U, amp, freq, hRef) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float k = clamp(position.y / ${hRef.toFixed(2)}, 0.0, 1.0); k *= k;
          float ph = wp.x * 0.13 + wp.z * 0.11;
          transformed.x += sin(uTime * ${freq.toFixed(2)} + ph) * ${amp.toFixed(3)} * k;
          transformed.z += cos(uTime * ${(freq * 0.8).toFixed(2)} + ph * 1.3) * ${(amp * 0.6).toFixed(3)} * k; }`);
  };
}
function instances(scene, geo, mat, pts, { depth, cast = true } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, pts.length)); m.count = pts.length;
  const d = new THREE.Object3D();
  pts.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.set(p.s, p.sy || p.s, p.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = cast; m.receiveShadow = true; if (depth) m.customDepthMaterial = depth; m.matrixAutoUpdate = false;
  scene.add(m); return m;
}

// ---------------- o jardim ----------------
export function buildJardim(scene, tex, quality, palacio) {
  const U = { uTime: { value: 0 } };
  const dens = { alto: 1, leve: 0.6, minimo: 0.35, celular: 0.3 }[quality] ?? 0.6;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o });
  const P = tex.pbr;
  const B = new Batcher(); B.ground = groundHeight;
  const friso = palacio.M.friso; // (o parapeito rebocado, com a mesma cantaria clara das molduras do palácio)
  const terracota = std({ map: terracotaTex(), roughness: 0.85 });
  const ferro = std({ color: 0x22201c, metalness: 0.5, roughness: 0.6 });
  const E = ESPLANADA, zW = E.z0 - 0.45; // o muro da balaustrada, na beira da esplanada
  // ---- o muro da balaustrada: parapeito com cimalha e pedestais com as urnas de terracota ----
  const urnas = [], caidas = [];
  for (const s of [-1, 1]) {
    const x0 = s * (ALAMEDA + 0.8), x1 = s * (E.x1 - 2), xa = Math.min(x0, x1), xb = Math.max(x0, x1), L = xb - xa, cx = (xa + xb) / 2;
    B.box(friso, L, 0.95, 0.5, cx, PY - 0.3, zW); B.box(friso, L + 0.1, 0.12, 0.66, cx, PY + 0.65, zW);
    addBox(cx, zW, L, 0.6, PY - 3, PY + 0.77);
    for (let x = xa; x <= xb + 0.01; x += L / Math.round(L / 6)) {
      B.box(friso, 0.9, 1.25, 0.9, x, PY - 0.3, zW); B.box(friso, 1.04, 0.14, 1.04, x, PY + 0.95, zW);
      addBox(x, zW, 0.9, 0.9, PY - 3, PY + 1.1);
      const v = R(); if (v < 0.78) urnas.push({ x, y: PY + 1.09, z: zW, s: 1.25, ry: R() * 6 }); else if (v < 0.9) caidas.push({ x: x + rr(-1, 1), z: zW - rr(1.6, 3) }); // (caiu para o lado do barranco)
    }
    // o muro que desce ao lado da rampa da alameda
    B.box(friso, 0.5, 0.9, 1.6, s * (ALAMEDA + 0.8), PY - 0.3, zW - 0.5);
  }
  // ---- os postes de iluminação de ferro fundido, ao longo da esplanada (uns tortos) ----
  const postes = [];
  for (let x = -76; x <= 76; x += 19) { if (Math.abs(x) < 8) continue; postes.push({ x, z: zW + 1.2, tilt: R() < 0.3 ? rr(0.08, 0.22) : rr(-0.02, 0.02), a: R() * 6 }); }
  const posteGeo = (() => {
    const parts = [new THREE.CylinderGeometry(0.22, 0.28, 0.5, 10).translate(0, 0.25, 0), new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8).translate(0, 2.3, 0), new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8).translate(0, 4.1, 0)];
    parts.push(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5).translate(0, 4.4, 0)); // (o suporte da lanterna: o globo de vidro sumiu)
    return mergeGeometries(parts.map((g) => g.toNonIndexed()));
  })();
  instances(scene, posteGeo, ferro, postes.map((p) => ({ x: p.x, y: groundHeight(p.x, p.z) - 0.05, z: p.z, s: 1, rx: p.tilt * Math.cos(p.a), rz: p.tilt * Math.sin(p.a) })));
  for (const p of postes) addCircle(p.x, p.z, 0.3, PY - 1, PY + 4);
  // as urnas de terracota (de pé e caídas, rachadas no barranco)
  const urnaG = new THREE.LatheGeometry(URNA_P.map(([r, y]) => new THREE.Vector2(r, y)), 18);
  instances(scene, urnaG, terracota, [...urnas, ...caidas.map((c) => ({ x: c.x, y: groundHeight(c.x, c.z) + 0.3, z: c.z, s: 1.2, rz: Math.PI / 2 - 0.15, ry: R() * 6 }))]);
  B.build(scene);

  // ---- as palmeiras-imperiais: a alameda central e a fileira da esplanada ----
  const palms = [];
  for (let z = -26; z > -270; z -= 11) for (const s of [-1, 1]) { if (R() < 0.08) continue; const x = s * (ALAMEDA + 4.5) + rr(-0.3, 0.3); palms.push({ x, y: groundHeight(x, z) - 0.1, z: z + rr(-0.4, 0.4), s: rr(0.95, 1.25), ry: R() * 6 }); }
  for (let x = -70; x <= 70; x += 14) { if (Math.abs(x) < 10) continue; const z = -22 - rr(0, 3); palms.push({ x: x + rr(-2, 2), y: groundHeight(x, z) - 0.1, z, s: rr(0.85, 1.1), ry: R() * 6 }); } // (no barranco, logo abaixo da balaustrada)
  const pg = palmGeo(20), fT = frondTex();
  const trunkMat = std({ map: palmTrunkTex(), color: 0xb4aea2, roughness: 0.8 });
  const frondMat = std({ map: fT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }); frondMat.userData.noBack = true;
  sway(frondMat, U, 0.18, 1.3, 20);
  const frondDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fT, alphaTest: 0.4 });
  instances(scene, pg.trunk, trunkMat, palms); instances(scene, pg.fronds, frondMat, palms, { depth: frondDepth });
  for (const p of palms) addCircle(p.x, p.z, 0.45 * p.s, p.y - 1, p.y + 20);

  // ---- as árvores grandes do parque e as que nasceram dentro do palácio ----
  const fora = (x, z, m) => (Math.abs(x) < ALAMEDA + 9 + m && z < E.z0) || (x > E.x0 - m && x < E.x1 + m && z > E.z0 - 8 - m && z < E.z1 + m) || (Math.abs(z + 130) < 7 + m && Math.abs(x) < 120);
  const trees = [[], []];
  for (let i = 0; i < 240 * Math.max(0.5, dens); i++) {
    const x = rr(-200, 200), z = rr(-280, 140); if (fora(x, z, 6)) continue;
    const bosque = fbm(x * 0.012 + 3, z * 0.012 + 8, 3); if (bosque < 0.42 && R() < 0.75) continue; // (em capões, com clareiras de capim entre eles)
    trees[i % 2].push({ x, y: groundHeight(x, z) - 0.3, z, s: rr(0.8, 1.35), ry: R() * 6 });
  }
  for (const a of palacio.arvores) trees[0].push({ x: a.x, y: a.y - 0.5, z: a.z, s: a.s * 1.6, ry: R() * 6 }); // (no pátio e nos salões sem telhado: passam dos 20 m)
  const leaf = [leafTex('#33552a', ['#2a4a22', '#4a6e34', '#5e8240'], 5), leafTex('#2e4c24', ['#264220', '#3e6230', '#56783a'], 9)];
  const woodMat = std({ map: P.rock_face_03.map, color: 0x6a5a4c, roughness: 1 });
  trees.forEach((list, k) => {
    const g = treeGeo(31 + k * 17, 14), lm = std({ map: leaf[k], vertexColors: true, roughness: 0.85 });
    sway(lm, U, 0.25, 0.9, 18);
    instances(scene, g.wood, woodMat, list); instances(scene, g.leaves, lm, list);
    for (const t of list) addCircle(t.x, t.z, 0.8 * t.s, t.y - 1, t.y + 8);
  });

  // ---- o capim alto e as moitas, por toda parte (menos no meio do saibro e dentro do palácio) ----
  const cT = capimTex();
  const capimGeo = (() => { const a = new THREE.PlaneGeometry(1.1, 1.0).translate(0, 0.5, 0), b = a.clone().rotateY(Math.PI / 2), c = a.clone().rotateY(Math.PI / 4); return mergeGeometries([a, b, c]); })();
  const capimMat = std({ map: cT, color: 0xb8b8a0, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 1 }); capimMat.userData.noBack = true;
  sway(capimMat, U, 0.1, 1.8, 1.0);
  const dentro = (x, z) => x > -PAL.pav.x1 - 1.5 && x < PAL.pav.x1 + 1.5 && z > -PAL.centro.frente - 1.5 && z < PAL.fundo + 1.5;
  const capim = [], N = Math.round(70000 * dens);
  for (let i = 0; i < N; i++) {
    const near = i < N * 0.55, x = near ? rr(-110, 110) : rr(-210, 210), z = near ? rr(-150, 130) : rr(-290, 150);
    if (dentro(x, z)) continue;
    const sb = saibroAt(x, z); if (sb > 0.5 && R() < 0.96) continue;
    const alto = fbm(x * 0.03 + 2, z * 0.03, 2);
    capim.push({ x, y: groundHeight(x, z) - 0.05, z, s: (0.5 + alto * 0.9) * (sb > 0.2 ? 0.6 : 1), sy: (0.45 + alto * 1.2 + R() * 0.3) * (sb > 0.2 ? 0.5 : 1), ry: R() * 6 });
  }
  capim.push(...palacio.capim); // (o que nasceu nas juntas do piso do saguão)
  const cm = instances(scene, capimGeo, capimMat, capim, { cast: false }); cm.layers.set(3);
  // moitas (o mato que cresceu junto dos muros e debaixo das palmeiras)
  const moitaG = mergeGeometries([tuft(1.1, 0.8, 1.1, 0, 0.5, 0, 3), tuft(0.8, 0.7, 0.8, 0.7, 0.4, 0.3, 7)]);
  const moitas = [];
  for (let i = 0; i < 900 * dens; i++) { const x = rr(-120, 120), z = rr(-200, 125); if (dentro(x, z) || saibroAt(x, z) > 0.4) continue; moitas.push({ x, y: groundHeight(x, z) - 0.2, z, s: rr(0.6, 1.5), ry: R() * 6 }); }
  for (let x = -80; x < 80; x += 2.4) { if (Math.abs(x) < 6 || R() < 0.45) continue; const z = zW - 1.2 - R() * 1.5; moitas.push({ x, y: groundHeight(x, z) - 0.2, z, s: rr(0.7, 1.3), ry: R() * 6 }); } // (encostadas no muro, do lado do barranco)
  for (let x = -50; x < 50; x += 3) { if (Math.abs(x) < 14 || R() < 0.5) continue; moitas.push({ x, y: PY - 0.2, z: -PAL.ala.frente - 1.6 - R(), s: rr(0.7, 1.2), ry: R() * 6 }); } // (no pé da fachada)
  const moitaMat = std({ map: leaf[0], vertexColors: true, roughness: 0.9 });
  instances(scene, moitaG, moitaMat, moitas);

  // ---- os urubus: rodando em círculos largos, bem alto, sobre o palácio ----
  const uru = new THREE.Group(), birds = [];
  const birdMat = std({ color: 0x141210, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group(), body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 6).rotateX(Math.PI / 2), birdMat);
    const wing = (s) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.25, s * 0.85, 0.03, -0.3, s * 0.85, 0.03, 0.3, 0, 0, 0.25, s * 0.85, 0.03, -0.3, s * 0.85, 0.03, -0.3, s * 0.85, 0.03, 0.3, s * 1.6, 0.08, -0.1], 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, birdMat); b.add(m); return m; };
    const wl = wing(-1), wr = wing(1); b.add(body); b.scale.setScalar(1.3);
    birds.push({ b, wl, wr, r: rr(30, 70), h: rr(55, 95), w: rr(0.06, 0.12) * (R() < 0.5 ? 1 : -1), a: R() * 6, cx: rr(-30, 30), cz: rr(0, 60), flap: 0 }); uru.add(b);
  }
  scene.add(uru);

  return {
    counts: { palmeiras: palms.length, arvores: trees[0].length + trees[1].length, capim: capim.length, moitas: moitas.length },
    update(dt, t) {
      U.uTime.value = t;
      for (const q of birds) {
        q.a += q.w * dt; const x = q.cx + Math.cos(q.a) * q.r, z = q.cz + Math.sin(q.a) * q.r;
        q.b.position.set(x, q.h + Math.sin(t * 0.3 + q.r) * 3, z); q.b.rotation.set(0, -q.a - (q.w > 0 ? 0 : Math.PI), q.w > 0 ? -0.25 : 0.25);
        q.flap = Math.max(0, Math.sin(t * 0.7 + q.r) - 0.85) * 6; const f = Math.sin(t * 9) * 0.5 * q.flap; q.wl.rotation.z = f; q.wr.rotation.z = -f; // (planam quase o tempo todo; de vez em quando umas batidas)
        q.b.updateMatrixWorld(true);
      }
    },
  };
}
