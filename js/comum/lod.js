// Versão simples das peças pesadas quando estão longe (LOD): quadras de prédios, estátuas e grupos de árvores. Ninguém
// modela nada: um trabalhador em segundo plano (Web Worker) junta os vértices que, daquela distância, cairiam no mesmo
// pixel, e devolve só os vértices e triângulos que sobram. A troca é só de geometry, com folga para não ficar indo
// e voltando. Como a cena é desenhada várias
// vezes por quadro (sombra, oclusão, reflexo), cada triângulo poupado conta três ou quatro vezes.
import * as THREE from 'three';

const PX = 1.0; // erro máximo na tela, em pixels de uma tela de 1080 linhas

// roda no trabalhador: agrupa por célula (posição), direção da face e textura. card: folhagem de cartões — aí o que se corta são cartões inteiros
function work() {
  const find = (p, a) => { while (p[a] !== a) { p[a] = p[p[a]]; a = p[a]; } return a; };
  self.onmessage = ({ data: { id, pos, nor, uv, col, idx, cell, card } }) => {
    const n = pos.length / 3, tri = idx ? idx.length : n, at = idx ? (i) => idx[i] : (i) => i, out = [];
    if (card) {
      // cartões: componentes ligados pelos vértices; fica um a cada três
      const par = new Uint32Array(n), seen = new Map(); for (let i = 0; i < n; i++) par[i] = i;
      for (let i = 0; i < n; i++) { const k = pos[i * 3].toFixed(4) + ',' + pos[i * 3 + 1].toFixed(4) + ',' + pos[i * 3 + 2].toFixed(4); const o = seen.get(k); if (o === undefined) seen.set(k, i); else par[find(par, i)] = find(par, o); }
      for (let i = 0; i < tri; i += 3) { const a = find(par, at(i)); par[find(par, at(i + 1))] = a; par[find(par, at(i + 2))] = find(par, a); }
      const num = new Map(); for (let i = 0; i < tri; i += 3) { const r = find(par, at(i)); if (!num.has(r)) num.set(r, num.size); }
      if (num.size < 60) { self.postMessage({ id, index: null }); return; }
      // os que ficam crescem em volta do próprio meio, para a copa não ralear
      const p2 = pos.slice(), keep = (r) => num.get(r) % 3 === 0, mid = new Map();
      for (let i = 0; i < n; i++) { const r = find(par, i); if (!num.has(r) || !keep(r)) continue; const m = mid.get(r) || [0, 0, 0, 0]; m[0] += pos[i * 3]; m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; mid.set(r, m); }
      for (let i = 0; i < n; i++) { const m = mid.get(find(par, i)); if (m) for (let k = 0; k < 3; k++) { const c = m[k] / m[3]; p2[i * 3 + k] = c + (pos[i * 3 + k] - c) * 1.6; } }
      for (let i = 0; i < tri; i += 3) if (keep(find(par, at(i)))) out.push(at(i), at(i + 1), at(i + 2));
      const index = new Uint32Array(out); self.postMessage({ id, index, pos: p2 }, [index.buffer, p2.buffer]); return;
    }
    const inv = 1 / cell, rep = new Map(), groups = new Map(), map = new Uint32Array(n), at0 = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], c = Math.round(x * inv) * 73856093 + Math.round(y * inv) * 19349663 * 4096 + Math.round(z * inv) * 83492791;
      let r = rep.get(c); if (r === undefined) rep.set(c, (r = i));
      let k = c * 7; if (nor) k += (Math.round(nor[i * 3] * 1.5) + 2) * 25 + (Math.round(nor[i * 3 + 1] * 1.5) + 2) * 5 + Math.round(nor[i * 3 + 2] * 1.5) + 2;
      const u = (uv ? Math.round(uv[i * 2] * 0.5) * 31 + Math.round(uv[i * 2 + 1] * 0.5) : 0) + (col ? Math.round(col[i * 3] * 4) * 7001 + Math.round(col[i * 3 + 1] * 4) * 9001 : 0), key = k + ':' + u;
      const g = groups.get(key); if (g === undefined) { groups.set(key, i); map[i] = i; } else map[i] = g; at0[i] = r;
    }
    // todos os vértices de uma célula vão para o mesmo ponto exato: é o que não deixa abrir fresta entre as faces
    const ids = [], num = new Int32Array(n).fill(-1), put = (v) => { if (num[v] < 0) { num[v] = ids.length; ids.push(v); } return num[v]; };
    for (let i = 0; i < tri; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), A = at0[a], B = at0[b], D = at0[c]; if (A !== B && B !== D && A !== D) out.push(put(map[a]), put(map[b]), put(map[c])); }
    const p2 = new Float32Array(ids.length * 3); ids.forEach((v, i) => { const r = at0[v] * 3; p2[i * 3] = pos[r]; p2[i * 3 + 1] = pos[r + 1]; p2[i * 3 + 2] = pos[r + 2]; });
    const use = new Uint32Array(ids), index = new Uint32Array(out); self.postMessage({ id, index, pos: p2, use }, [index.buffer, p2.buffer, use.buffer]);
  };
}

const flat = (a) => { if (!a) return null; if (!a.isInterleavedBufferAttribute && a.array instanceof Float32Array) return a.array.slice(); const n = a.count, k = a.itemSize, o = new Float32Array(n * k); for (let i = 0; i < n; i++) { o[i * k] = a.getX(i); o[i * k + 1] = a.getY(i); if (k > 2) o[i * k + 2] = a.getZ(i); } return o; };
const gather = (a, ids) => { const k = a.itemSize, T = a.isInterleavedBufferAttribute ? a.data.array.constructor : a.array.constructor, src = a.isInterleavedBufferAttribute ? a.data.array : a.array, step = a.isInterleavedBufferAttribute ? a.data.stride : k, off = a.offset || 0, o = new T(ids.length * k); for (let i = 0; i < ids.length; i++) for (let c = 0; c < k; c++) o[i * k + c] = src[ids[i] * step + off + c]; return new THREE.BufferAttribute(o, k, a.normalized); };
const trisOf = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function setupLod(scene, camera, skip) {
  const jobs = new Map(), list = [], C = new THREE.Vector3(), cam = new THREE.Vector3(); let worker = null, queue = [], busy = null, k = 0, wait = 4, on = true;
  const stats = { pieces: 0, high: 0, low: 0 };
  const collect = () => {
    const tan = Math.tan((camera.fov * Math.PI) / 360) * 2;
    scene.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry || Array.isArray(o.material) || o.morphTargetInfluences || o.userData.lodHi || !o.geometry.attributes.position) return;
      for (let p = o; p; p = p.parent) if (p === skip || p.userData?.rig || p.userData?.noLod) return;
      const g = o.geometry, m = o.material, t = trisOf(g), inst = o.isInstancedMesh; if (g.drawRange.count !== Infinity || m.isShaderMaterial || m.userData.noLod || (m.transparent && !m.alphaTest)) return;
      if (inst ? t < 300 || t * o.count < 4000 : t < 3000) return;
      if (!g.boundingSphere) g.computeBoundingSphere(); if (inst && !o.boundingSphere) o.computeBoundingSphere();
      const scale = o.matrixWorld.getMaxScaleOnAxis(), s = inst ? scale * new THREE.Matrix4().fromArray(o.instanceMatrix.array, 0).getMaxScaleOnAxis() : scale, r = (inst ? o.boundingSphere : g.boundingSphere).radius * scale;
      if (r > (inst ? 260 : 160)) return; // (o chão e o horizonte não entram: a câmera está sempre em cima deles)
      const far = inst ? 90 : 150, cell = (PX * far * tan) / 1080 / s; // a célula vale um pixel na distância da troca
      const job = jobs.get(g) || { g, cell, card: inst && m.alphaTest > 0, t, w: 0, low: null }; job.cell = Math.min(job.cell, cell); job.w += t * (inst ? o.count : 1); jobs.set(g, job); list.push({ o, job, far, r, hi: g, isLow: false });
    });
    queue = [...jobs.values()].filter((j) => !j.low && !j.done).sort((a, b) => b.w - a.w); stats.pieces = list.length;
  };
  const send = () => {
    const j = (busy = queue.shift()); if (!j) { worker?.terminate(); worker = null; return; }
    const a = j.g.attributes, d = { id: 1, pos: flat(a.position), nor: flat(a.normal), uv: flat(a.uv), col: a.color?.itemSize >= 3 && !a.color.isInterleavedBufferAttribute && a.color.itemSize === 3 ? flat(a.color) : null, idx: j.g.index ? Uint32Array.from(j.g.index.array) : null, cell: j.cell, card: j.card };
    worker.postMessage(d, [d.pos, d.nor, d.uv, d.col, d.idx].filter(Boolean).map((x) => x.buffer));
  };
  const got = ({ data }) => {
    const j = busy; j.done = true;
    if (data.index && data.index.length && data.index.length / 3 < j.t * 0.72) { // (se quase nada sai, não vale a troca)
      const low = new THREE.BufferGeometry(); for (const n in j.g.attributes) low.setAttribute(n, data.use ? gather(j.g.attributes[n], data.use) : j.g.attributes[n]);
      if (data.pos) low.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
      low.setIndex(new THREE.BufferAttribute(data.index, 1)); low.boundingSphere = j.g.boundingSphere; low.boundingBox = j.g.boundingBox; j.low = low; stats.high += j.t; stats.low += data.index.length / 3;
    }
    busy = null; setTimeout(send, 60);
  };
  return {
    stats, list,
    set enabled(v) { on = v; }, get enabled() { return on; },
    update(dt) {
      if (wait > 0) { // (espera o jogo assentar: os modelos baixados terminam de chegar)
        wait -= dt; if (wait > 0) return; collect();
        try { worker = new Worker(URL.createObjectURL(new Blob([`(${work})()`], { type: 'text/javascript' }))); worker.onmessage = got; worker.onerror = () => { worker = null; }; send(); } catch (e) { worker = null; /* sem trabalhador: fica tudo na versão completa */ }
        return;
      }
      if (++k % 10) return;
      camera.getWorldPosition(cam);
      for (const e of list) {
        const o = e.o, low = e.job.low; if (!low) continue; const bs = o.isInstancedMesh ? o.boundingSphere : e.hi.boundingSphere; if (!bs) continue;
        if (!e.isLow && o.geometry !== e.hi) continue; // (alguém trocou a peça: não é mais assunto daqui)
        const d = C.copy(bs.center).applyMatrix4(o.matrixWorld).distanceTo(cam) - e.r, want = on && (e.isLow ? d > e.far * 0.9 : d > e.far);
        if (want !== e.isLow) { e.isLow = want; o.userData.lodHi = e.hi; o.geometry = want ? low : e.hi; }
      }
    },
  };
}
