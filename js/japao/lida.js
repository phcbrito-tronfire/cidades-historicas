// As lidas do povo do Japão no gráfico alto. O movimento "ajoelhado" comum a todas as cidades tem uma das mãos na cabeça; aqui cada
// trabalho ganha o seu: plantar o arroz curvado, com as mudas na mão (taue); colher o chá em pé; lidar ajoelhado; e rezar de mãos postas.
// Os movimentos são montados uma vez, na abertura, sobre as poses que já existem: o corpo se curva e cada mão vai ao seu lugar.
import * as THREE from 'three';
import { makeHumanoid, addClip, hasClip, armIK, bendSpine } from '../comum/mixamo.js';
import { hasPerson } from '../comum/gente.js';

const X = new THREE.Vector3(1, 0, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// cada lida: a pose de partida, a duração e, para cada instante t (0 a 1), as inclinações (rad) e o lugar das mãos (m; +x = esquerda, +z = frente)
const WORK = {
  plantar: { base: 'idle', at: 0, dur: 3.4, pose: (t) => { const d = ease(0.18, 0.42, t) - ease(0.55, 0.8, t), k = Math.sin(t * TAU) * 0.01;
    return { hips: 0.62 + d * 0.06, spine: 0.72 + d * 0.14, head: -0.30, knee: 0.22, L: V(0.20, 0.60 + k, 0.46), R: V(0.10, 0.60, 0.50).lerp(V(-0.06, 0.20, 0.66), d) }; } },
  colher: { base: 'idle', at: 0, dur: 2.6, pose: (t) => { const a = Math.sin(t * TAU), b = Math.sin(t * TAU * 2 + 0.7);
    return { hips: 0.10, spine: 0.34, head: 0.10, knee: 0.05, L: V(0.13 + a * 0.05, 0.86 + b * 0.035, 0.46 + a * 0.03), R: V(-0.13 + a * 0.05, 0.86 - b * 0.035, 0.46 - a * 0.04) }; } },
  lida: { base: 'ajoelhado', at: 0.4, dur: 3.0, pose: (t) => { const a = Math.sin(t * TAU), b = Math.cos(t * TAU);
    return { hips: 0, spine: 0.02 + a * 0.03, head: 0, knee: 0, L: V(0.10 + a * 0.02, 0.30, 0.60 + b * 0.02), R: V(-0.06 - a * 0.07, 0.30 + Math.abs(b) * 0.06, 0.62 - b * 0.06) }; } },
  rezar: { base: 'ajoelhado', at: 0.4, dur: 5.0, pose: (t) => { const a = Math.sin(t * TAU) * 0.012;
    return { hips: 0, spine: -0.50 + a * 3, head: 0.16, knee: 0, palms: true, L: V(0.022, 0.80 + a, 0.40), R: V(-0.022, 0.80 + a, 0.40) }; } },
};
const FRAMES = 24;

function build(r, name, W) {
  const B = r.bones, a = r.act(W.base); if (!a) return; r.mixer.stopAllAction(); a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play(); a.time = W.at * a.getClip().duration; r.mixer.update(0);
  const bones = Object.values(B).filter((b) => b.isBone), q0 = new Map(bones.map((b) => [b, b.quaternion.clone()])), p0 = B.Hips.position.clone(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), low = () => { let y = 9; for (const s of ['Left', 'Right']) for (const n of ['Foot', 'ToeBase']) if (B[s + n]) y = Math.min(y, B[s + n].getWorldPosition(new THREE.Vector3()).y); return y; };
  r.root.updateMatrixWorld(true); const foot = low(), unit = B.Hips.parent.getWorldScale(new THREE.Vector3()).y, Q = new Map(bones.map((b) => [b, []])), P = [], times = [];

  for (let i = 0; i <= FRAMES; i++) {
    const t = i / FRAMES, w = W.pose(t % 1); times.push(t * W.dur); for (const [b, v] of q0) b.quaternion.copy(v); B.Hips.position.copy(p0); r.root.updateMatrixWorld(true);
    if (w.hips) { // o quadril tomba para a frente e as pernas ficam onde estavam
      const leg = ['Left', 'Right'].map((s) => [B[s + 'UpLeg'], B[s + 'UpLeg'].getWorldQuaternion(new THREE.Quaternion())]); bendSpine(B.Hips, X, w.hips);
      for (const [b, g] of leg) { b.parent.getWorldQuaternion(qp); b.quaternion.copy(qp.invert().multiply(g)); b.updateMatrixWorld(true); }
    }
    if (w.knee) { for (const s of ['Left', 'Right']) { bendSpine(B[s + 'UpLeg'], X, -w.knee); bendSpine(B[s + 'Leg'], X, w.knee * 1.9); bendSpine(B[s + 'Foot'], X, -w.knee * 0.9); } }
    B.Hips.position.y += (foot - low()) / unit; B.Hips.updateMatrixWorld(true); // (o pé não sai do chão)
    bendSpine(B.Spine, X, w.spine * 0.4); bendSpine(B.Spine1, X, w.spine * 0.35); bendSpine(B.Spine2 || B.Spine1, X, w.spine * 0.25); if (w.head) bendSpine(B.Head, X, w.head);
    for (const s of ['Left', 'Right']) { const g = s === 'Left' ? 1 : -1; armIK(B[s + 'Arm'], B[s + 'ForeArm'], B[s + 'Hand'], w[s[0]], w.palms ? V(g * 0.9, -0.6, 0) : V(g * 0.55, -0.35, -0.75));
      if (w.palms) { const mid = B[s + 'HandMiddle1']; if (mid) { const h = B[s + 'Hand'], d = mid.getWorldPosition(new THREE.Vector3()).sub(h.getWorldPosition(new THREE.Vector3())).normalize(); h.getWorldQuaternion(q); q.premultiply(new THREE.Quaternion().setFromUnitVectors(d, V(0, 0.97, 0.24).normalize())); h.parent.getWorldQuaternion(qp); h.quaternion.copy(qp.invert().multiply(q)); h.updateMatrixWorld(true); } } }
    for (const b of bones) { const l = Q.get(b), c = b.quaternion, n = l.length; if (n && l[n - 4] * c.x + l[n - 3] * c.y + l[n - 2] * c.z + l[n - 1] * c.w < 0) l.push(-c.x, -c.y, -c.z, -c.w); else l.push(c.x, c.y, c.z, c.w); }
    P.push(...B.Hips.position.toArray());
  }
  const tr = bones.map((b) => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, Q.get(b))); tr.push(new THREE.VectorKeyframeTrack(B.Hips.name + '.position', times, P));
  addClip(new THREE.AnimationClip(name, W.dur, tr));
}
export function makeWork() {
  if (hasClip('plantar') || !hasPerson('lavrador') || !hasClip('ajoelhado')) return;
  const r = makeHumanoid({ person: 'lavrador' }); if (!r.person) return; r.root.position.set(0, 0, 0);
  for (const n in WORK) { try { build(r, n, WORK[n]); } catch (e) { console.warn('lida', n, e); } }
  r.mixer.stopAllAction();
}

// o molho de mudas na mão de quem planta
let BUNDLE = null, RIPE = null;
export function seedlings() {
  if (!BUNDLE) {
    const pos = [], col = [], idx = [], c = new THREE.Color(); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = rnd() * 0.016, out = 0.03 + rnd() * 0.07, h = 0.20 + rnd() * 0.09, w = 0.0032, cx = Math.cos(a), cz = Math.sin(a), n = pos.length / 3;
      for (let k = 0; k <= 4; k++) { const f = k / 4, x = cx * (r + out * f * f), z = cz * (r + out * f * f), y = -0.05 + h * f, e = w * (1 - f * 0.9); pos.push(x - cz * e, y, z + cx * e, x + cz * e, y, z - cx * e); c.setHex(k ? 0x5f9a35 : 0xb9b98a).lerp(new THREE.Color(0x9cc65a), f * 0.6 + rnd() * 0.2); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (k < 4) { const q = n + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    BUNDLE = [g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })];
  }
  const m = new THREE.Mesh(...BUNDLE); m.layers.set(2); m.castShadow = true; m.userData.season = (s) => { m.visible = s === 'primavera' || s === 'outono'; m.material = s === 'outono' ? (RIPE ||= Object.assign(BUNDLE[1].clone(), { color: new THREE.Color(1.75, 1.05, 0.62) })) : BUNDLE[1]; }; return m; // (primavera: mudas; outono: o arroz ceifado, dourado; verão: a mão limpa, arrancando mato)
}
