// Os telhados do Japão no gráfico alto. O telhado é o que dá o rosto da casa japonesa, e o do jogo comum é uma pirâmide
// só com uma caixa em cima. Aqui cada um sai completo, com a textura medida em metros ao longo da água (a telha e a palha
// descem acompanhando a curva, sem faixa esticada):
//  - quatro águas (yosemune), duas águas (kirizuma) e o irimoya de verdade: as águas dos lados param no meio e em cima
//    fica o frontão recuado, com a tábua de beira (hafu) e o pingente (gegyo);
//  - a beirada grossa: as pontas das telhas sobre os caibros, ou os colmos cortados da palha;
//  - por baixo, o forro de caibros ou a palha amarrada nos paus e bambus;
//  - a cumeeira: telhas empilhadas com a onigawara nas pontas, os espigões nas quinas; na palha, a capa de casca com os
//    bambus e os paus cruzados (gushi); na casca de cipreste, a caixa de madeira preta.
import * as THREE from 'three';

const bufs = () => ({ p: [], u: [] });
const quad = (B, a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { B.p.push(q[0], q[1], q[2]); B.u.push(q[3], q[4]); } }; // a, b, c, d no sentido anti-horário de quem vê de fora
const tri = (B, a, b, c) => { for (const q of [a, b, c]) { B.p.push(q[0], q[1], q[2]); B.u.push(q[3], q[4]); } };
const geoOf = (B) => { if (!B.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.computeVertexNormals(); return g; };
// malha de linhas (do beiral para cima) por colunas (da esquerda para a direita de quem olha de fora), com a luz macia
function sheet(rows, back = false) {
  const R = rows.length, C = rows[0].length, p = [], u = [], ix = [];
  for (const r of rows) for (const q of r) { p.push(q[0], q[1], q[2]); u.push(q[3], q[4]); }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i, b = a + 1, c = a + C + 1, d = a + C; if (back) ix.push(a, c, b, a, d, c); else ix.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); g.userData.C = C; g.userData.R = R; return g;
}
const join = (list) => { // junta malhas numa só, sem índice
  const P = [], N = [], U = []; for (const g0 of list) { if (!g0) continue; const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
};
// uma fieira de telhas (cumeeira, espigão): o perfil de topo redondo corre pelo caminho
function ridge(path, w, h, vh = 1) {
  const prof = [[-w / 2, 0, 0], [-w / 2, h * 0.72, 0.72], [-w * 0.3, h * 0.94, 0.94], [0, h, 1], [w * 0.3, h * 0.94, 0.94], [w / 2, h * 0.72, 0.72], [w / 2, 0, 0]], B = bufs(), rings = []; let s = 0;
  path.forEach((q, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), S = new THREE.Vector3(-T.z, 0, T.x).normalize(), U = new THREE.Vector3().crossVectors(S, T).normalize(); if (U.y < 0) U.negate();
    if (i) s += Math.hypot(q[0] - path[i - 1][0], q[1] - path[i - 1][1], q[2] - path[i - 1][2]);
    rings.push(prof.map(([x, y, v]) => [q[0] + S.x * x + U.x * y, q[1] + S.y * x + U.y * y, q[2] + S.z * x + U.z * y, s, v * vh]));
  });
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < prof.length - 1; k++) quad(B, rings[i][k], rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1]);
  for (const [r, f] of [[rings[0], false], [rings[rings.length - 1], true]]) for (let k = 1; k < prof.length - 1; k++) f ? tri(B, r[0], r[k], r[k + 1]) : tri(B, r[0], r[k + 1], r[k]);
  return geoOf(B);
}
// onigawara: a telha grande da ponta da cumeeira (o escudo com os ombros e o disco em relevo)
const ONI = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(-0.56, 0.16); s.quadraticCurveTo(-0.60, 0.34, -0.40, 0.42); s.quadraticCurveTo(-0.34, 0.60, -0.40, 0.80); s.quadraticCurveTo(-0.22, 0.74, -0.16, 0.92); s.quadraticCurveTo(0, 1.04, 0.16, 0.92); s.quadraticCurveTo(0.22, 0.74, 0.40, 0.80); s.quadraticCurveTo(0.34, 0.60, 0.40, 0.42); s.quadraticCurveTo(0.60, 0.34, 0.56, 0.16); s.lineTo(0.5, 0); s.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 2, curveSegments: 5 }), d = new THREE.SphereGeometry(0.21, 14, 8); d.scale(1, 1, 0.5); d.translate(0, 0.46, 0.15);
  const a = join([g, d]); a.rotateY(Math.PI / 2); return a; // (de frente para +x)
})();

// f: o quadro do prédio; mat: o material da água (userData.roof diz como é o resto)
export function roofFine(f, mat, W, D, H, ly, o = {}, lx = 0, lz = 0) {
  const R = mat.userData.roof, { thick = 0.25, sori = 0.25, sag = 1.35 } = o, gable = !!o.gable, iri = !!o.irimoya && !gable, turn = o.turn ? Math.PI / 2 : 0;
  const a = W / 2, b = D / 2, size = Math.min(1, Math.max(0.3, b / 4.5));
  let k = gable ? 0 : iri ? R.cut ?? 0.55 : 1, rl = gable ? a : iri ? a - k * b : Math.max(0, a - b);
  if (iri && rl < 0.55) { rl = Math.min(0.55, a * 0.4); k = Math.min(k, (a - rl) / b); rl = a - k * b; }
  const sr = iri ? b : a - rl; // (quanto a água do lado anda para dentro, de t = 0 a t = 1)
  const r = (R.round || 0) * Math.min(1, thick / 0.5), ins = (R.inset || 0) * thick;
  const prof = (t) => H * Math.pow(Math.max(0, t), sag), drop = (t) => { const d = t * b; return d >= r ? 0 : r * (1 - Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2))); };
  const xe = (t) => (gable ? a : iri ? (t < k ? a - t * b : rl) : a - t * sr), up = (s, t) => sori * Math.abs(2 * s - 1) ** 3 * (1 - t), yy = (s, t) => prof(t) + up(s, t);
  const over = iri ? Math.min(0.42, rl * 0.45) : 0, tg = iri ? k + over / b : 1; // até onde a água do lado entra debaixo do frontão
  const ts = (() => { const L = new Set(r ? [0, 0.1 * r / b, 0.4 * r / b, r / b] : [0]), n = Math.max(3, Math.min(9, Math.round(b * 1.6))); for (let i = 1; i <= n; i++) { const t = i / n; if (t > r / b + 0.03) L.add(t); } if (iri) { L.add(k); L.add(tg); } return [...L].sort((p, q) => p - q).filter((t, i, l) => !i || t - l[i - 1] > 1e-4); })();
  const cols = (l) => { const n = Math.max(sori > 0.09 ? 8 : 4, Math.min(14, Math.round(l / 1.3))); return Array.from({ length: n + 1 }, (_, i) => { const s = i / n; return 0.5 - 0.5 * Math.cos(Math.PI * s) * 0.35 - 0.5 * (1 - 2 * s) * 0.65; }); }; // (mais colunas nas pontas, onde a quina sobe)
  const arc = (run, t1) => { const A = [0]; for (let i = 1; i < ts.length; i++) A.push(A[i - 1] + Math.hypot((ts[i] - ts[i - 1]) * run, prof(ts[i]) - prof(ts[i - 1]))); return A; };
  const AF = arc(b), AS = arc(sr), CF = cols(W), CS = cols(D);
  const ze = (t) => b * (1 - t), off = f.x * 0.37 + f.z * 0.73; // (cada casa começa num ponto da imagem)
  // [frente, lado direito]: pontos da água em (coluna s, linha t); o fundo e a esquerda são os mesmos, virados
  const front = (s, t, j, q = 0, dy = 0) => { const e = xe(t) - q * (1 - t), x = (2 * s - 1) * e; return [x, yy(s, t) - dy, (b - q) * (1 - t), (2 * s - 1) * xe(t) + off, AF[j]]; };
  const side = (s, t, j, q = 0, dy = 0) => { const z = -(2 * s - 1) * (ze(t) - q * (1 - t)); return [a - t * sr - q * (1 - t), yy(s, t) - dy, z, (2 * s - 1) * ze(t) + off + 1.3, AS[j]]; };
  const spin = (g) => { const m = g.clone(); m.rotateY(Math.PI); return m; };
  const put = (g, m, x = 0, y = 0, z = 0, ry = 0) => { if (g && m) f.geo(g, m, lx + (turn ? z : x), ly + y, lz + (turn ? -x : z), { uv: false, ry: ry + turn }); };
  const rowsS = ts.filter((t) => t <= tg + 1e-6);
  // ---- a água (em cima) e o forro (embaixo)
  const F = sheet(ts.map((t, j) => CF.map((s) => { const q = front(s, t, j); q[1] -= drop(t); return q; }))), S = gable ? null : sheet(rowsS.map((t, j) => CS.map((s) => { const q = side(s, t, j); q[1] -= drop(t); return q; })));
  if (S && r) { // palha: a quina entre duas águas é arredondada (a luz passa de uma para a outra sem aresta)
    const nf = F.attributes.normal, ns = S.attributes.normal, cf = F.userData.C, cs = S.userData.C, v = new THREE.Vector3();
    rowsS.forEach((t, j) => { if (t > k + 1e-6 || t > 0.97) return; const i = j * cf + cf - 1, m = j * cs; // direita da frente × esquerda do lado direito
      v.set(nf.getX(i) + ns.getX(m), nf.getY(i) + ns.getY(m), nf.getZ(i) + ns.getZ(m)).normalize(); nf.setXYZ(i, v.x, v.y, v.z); ns.setXYZ(m, v.x, v.y, v.z); });
    // (a outra quina é o espelho da primeira)
    rowsS.forEach((t, j) => { if (t > k + 1e-6 || t > 0.97) return; const i = j * cf + cf - 1, m = j * cs; nf.setXYZ(j * cf, -nf.getX(i), nf.getY(i), nf.getZ(i)); ns.setXYZ(j * cs + cs - 1, ns.getX(m), ns.getY(m), -ns.getZ(m)); });
  }
  put(join([F, spin(F), S, S && spin(S)]), mat);
  const uF = sheet(ts.map((t, j) => CF.map((s) => front(s, t, j, ins, thick))), true), uS = gable ? null : sheet(rowsS.map((t, j) => CS.map((s) => side(s, t, j, ins, thick))), true);
  put(join([uF, spin(uF), uS, uS && spin(uS)]), R.under || mat);
  // ---- a beirada
  const vb = R.rimH ? 1 - (thick - r) / R.rimH : 0, edge = (at, C) => sheet([C.map((s) => { const q = at(s, 0, 0, ins, thick); q[4] = vb; return q; }), C.map((s) => { const q = at(s, 0, 0); q[1] -= r; q[4] = 1; return q; })]);
  const eF = edge(front, CF), eS = gable ? null : edge(side, CS); put(join([eF, spin(eF), eS, eS && spin(eS)]), R.rim || mat);
  // ---- a beira do frontão: a espessura do telhado, a tábua (hafu) e a parede recuada
  if (gable || iri) {
    const xv = gable ? a : rl, T = ts.filter((t) => t >= k - 1e-6), vT = gable ? thick : Math.min(thick, 0.34), V = bufs(), HB = bufs(), hb = R.hafu ? (R.hafuH || 0.26) * (0.55 + 0.45 * size) : 0;
    const top = (t) => yy(1, t) - drop(t) * 0.5, z = (t, q = 0) => b * (1 - t) - q * (1 - t), arcs = T.map((t) => AF[ts.indexOf(t)]);
    for (let i = 1; i < T.length; i++) for (const sd of [1, -1]) { // sd: a água da frente e a do fundo
      const [p, q] = [T[i - 1], T[i]], A = [xv, top(p), sd * z(p), arcs[i - 1], 1], B2 = [xv, top(q), sd * z(q), arcs[i], 1], C = [xv, top(q) - vT, sd * z(q, ins), arcs[i], vb], E = [xv, top(p) - vT, sd * z(p, ins), arcs[i - 1], vb];
      sd > 0 ? quad(V, E, C, B2, A) : quad(V, A, B2, C, E);
      if (hb) { const x1 = xv - 0.05, x0 = x1 - 0.06, y0 = top(p) - vT, y1 = top(q) - vT, h = hb * (1 - 0.25 * (1 - q));
        const P = (x, t, y, v) => [x, y, sd * z(t, ins), v, AF[ts.indexOf(t)]];
        sd > 0 ? quad(HB, P(x1, p, y0 - h, 0), P(x1, q, y1 - h, 0), P(x1, q, y1 + 0.02, h), P(x1, p, y0 + 0.02, h)) : quad(HB, P(x1, p, y0 + 0.02, h), P(x1, q, y1 + 0.02, h), P(x1, q, y1 - h, 0), P(x1, p, y0 - h, 0));
        sd > 0 ? quad(HB, P(x0, p, y0 - h, 0), P(x0, q, y1 - h, 0), P(x1, q, y1 - h, 0.06), P(x1, p, y0 - h, 0.06)) : quad(HB, P(x1, p, y0 - h, 0.06), P(x1, q, y1 - h, 0.06), P(x0, q, y1 - h, 0), P(x0, p, y0 - h, 0));
        sd > 0 ? quad(HB, P(x0, p, y0 + 0.02, h), P(x0, q, y1 + 0.02, h), P(x0, q, y1 - h, 0), P(x0, p, y0 - h, 0)) : quad(HB, P(x0, p, y0 - h, 0), P(x0, q, y1 - h, 0), P(x0, q, y1 + 0.02, h), P(x0, p, y0 + 0.02, h)); }
    }
    const vg = geoOf(V); put(join([vg, spin(vg)]), R.verge || R.rim || mat);
    if (hb) { const hg = geoOf(HB); put(join([hg, spin(hg)]), R.hafu);
      if (b > 1.6) { const s = (0.5 * size + 0.12) * (R.gegyoS || 1), sh = new THREE.Shape(); sh.moveTo(0, -1); sh.quadraticCurveTo(0.5, -0.75, 0.42, -0.36); sh.quadraticCurveTo(0.62, -0.2, 0.34, 0); sh.lineTo(-0.34, 0); sh.quadraticCurveTo(-0.62, -0.2, -0.42, -0.36); sh.quadraticCurveTo(-0.5, -0.75, 0, -1); // gegyo, o pingente do vértice
        const gg = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false, curveSegments: 5 }); gg.scale(s, s, 1); gg.rotateY(Math.PI / 2); for (const e of [1, -1]) put(gg, R.gegyo || R.hafu, e > 0 ? xv - 0.07 : -xv - 0.02, H - vT - 0.02, 0); } }
    // a parede do frontão
    const gw = gable ? a - (o.inset ?? Math.min(0.62, a * 0.16)) : rl - over, t0 = gable ? Math.min(0.3, 0.66 / b) : tg, base = gable ? -thick - 0.3 : prof(tg) - 0.06, G = bufs(), TT = [t0, ...T.filter((t) => t > t0 + 0.01)];
    for (let i = 1; i < TT.length; i++) for (const sd of [1, -1]) { const p = TT[i - 1], q = TT[i], z0 = sd * b * (1 - p), z1 = sd * b * (1 - q), h0 = prof(p) - thick * 0.7, h1 = prof(q) - thick * 0.7, Q = [[gw, base, z0, -z0, base], [gw, base, z1, -z1, base], [gw, h1, z1, -z1, h1], [gw, Math.max(base, h0), z0, -z0, h0]]; sd > 0 ? quad(G, ...Q) : quad(G, Q[1], Q[0], Q[3], Q[2]); }
    const gg = geoOf(G); put(join([gg, spin(gg)]), o.gableMat || R.gable || mat);
  }
  // ---- a cumeeira
  const L = gable ? a : rl, line = (x0, x1, n, bend = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, x = x0 + (x1 - x0) * t; return [x, H - 0.08 + bend * Math.abs(2 * t - 1) ** 2.5, 0]; });
  if (R.ridge === 'telha') {
    const h = (R.ridgeH || 0.4) * (0.22 + 0.78 * Math.min(1, b / 4.5)), w = h * 0.5 + 0.12, hw = 0.15 + 0.09 * size, hh = 0.13 + (R.ridgeH || 0.4) * 0.28 * size, low = Math.max(0, H - 0.08 - prof(1 - w * 0.55 / b) + 0.03); // (low: quanto a cumeeira desce para assentar nas duas águas)
    const parts = []; if (L > 0.15) parts.push(ridge(line(-L - 0.03, L + 0.03, Math.max(2, Math.round(L)), R.bend && b > 1.5 ? 0.05 + 0.02 * L : 0).map(([x, y, z]) => [x, y - low, z]), w, h + 0.08 + low));
    const hipTo = gable ? 0 : iri ? k + 0.02 : 1, up2 = (t) => prof(t) + sori * (1 - t) - 0.05;
    if (!gable) { const n = 9, e = Array.from({ length: n + 1 }, (_, i) => { const t = -0.006 + (hipTo + 0.006) * i / n; return [(iri ? a - t * b : a - t * sr), up2(t), b * (1 - t)]; }); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) parts.push(ridge(e.map(([x, y, z]) => [x * sx, y, z * sz]), hw, hh));
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = e[0], s = hh * 1.7, g = ONI.clone(); g.scale(s, s, s); g.rotateY(-Math.atan2(sz * b, sx * a)); put(g, R.mark || mat, q[0] * sx, q[1] - 0.02, q[2] * sz); } }
    if (gable || iri) { const x = L - 0.16 - hw * 0.5, T = ts.filter((t) => t >= k - 1e-6); for (const sx of [1, -1]) for (const sz of [1, -1]) parts.push(ridge(T.map((t) => [x * sx, prof(t) + (gable ? sori * (1 - t) : sori * (1 - t) * 0.6) - 0.04, b * (1 - t) * sz]), hw * 0.85, hh * 0.7)); }
    put(join(parts), R.cap || mat);
    if (!R.plain) for (const e of [1, -1]) { const s = h * 1.35 + 0.1, g = ONI.clone(); g.scale(s, s, s); if (L <= 0.15) break; put(g, R.mark || mat, e * (L + 0.02), H - 0.1 + (R.bend ? 0.05 + 0.02 * L : 0), 0, e > 0 ? 0 : Math.PI); }
    if (L <= 0.15) { const s = 0.5 * size + 0.15, g = new THREE.LatheGeometry([[0, 1.5], [0.12, 1.35], [0.34, 1.05], [0.36, 0.85], [0.2, 0.66], [0.22, 0.5], [0.6, 0.34], [0.66, 0]].map(([x, y]) => new THREE.Vector2(x * s, y * s)), 14); put(g, R.mark || mat, 0, H - 0.06, 0); } // (pirâmide: o remate do vértice, rōban e a joia)
  } else if (R.ridge === 'gushi') { // capa de casca sobre a palha, presa com bambus e paus cruzados
    const s = size, hz = 0.95 * s, hy = 0.34 * s, len = L + (gable ? 0.04 : 0.16), slope = Math.atan2(prof(1) - prof(1 - hz / b), hz), pr = []; // perfil: desce dos dois lados acompanhando as águas
    for (let i = 0; i <= 10; i++) { const q = -1 + i / 5, z = q * hz; pr.push([z, prof(1 - Math.abs(z) / b) + hy * (1 - Math.abs(q) ** 2.4) + 0.05, z * 1.25]); }
    const n = Math.max(2, Math.round(len)), rows = pr.map(([z, y, v]) => Array.from({ length: n + 1 }, (_, i) => { const x = len - 2 * len * i / n; return [x, y, z, x, v]; })); const cap = sheet(rows, false);
    const E = bufs(); for (const e of [1, -1]) for (let i = 1; i < pr.length; i++) { const A = [e * len, pr[i - 1][1], pr[i - 1][0], pr[i - 1][0], 0.3], C = [e * len, pr[i][1], pr[i][0], pr[i][0], 0.3], O = [e * len, prof(1 - hz / b) - 0.1, 0, 0, 0]; e > 0 ? tri(E, O, C, A) : tri(E, O, A, C); }
    put(join([cap, geoOf(E)]), R.cap || mat);
    const at = (q) => { const z = q * hz; return [prof(1 - Math.abs(z) / b) + hy * (1 - Math.abs(q) ** 2.4) + 0.05, z]; }, poles = [];
    for (const q of [0.9, 0.55, 0.2]) for (const e of [1, -1]) { const [y, z] = at(q * e), g = new THREE.CylinderGeometry(0.045 * s + 0.01, 0.045 * s + 0.01, 2 * len + 0.3, 7); g.rotateZ(Math.PI / 2); g.translate(0, y + 0.02, z); poles.push(g); }
    put(join(poles), R.pole || mat);
    const m = Math.max(2, Math.round((2 * len) / (1.25 * (0.5 + 0.5 * s)))) | 1, ll = hz * 1.35, t = 0.11 * s + 0.03; for (let i = 0; i < m; i++) { const x = -len + 0.3 * s + (2 * len - 0.6 * s) * i / (m - 1), y = H + hy + 0.08; for (const e of [1, -1]) f.box(R.cross || mat, t, t, ll, lx + (turn ? 0 : x + e * t * 0.5), ly + y - Math.sin(slope) * ll * 0.36 - t / 2, lz + (turn ? -x : e * Math.cos(slope) * ll * 0.36), { rx: e * slope, noGround: true }); }
  } else if (R.ridge === 'caixa') { // casca de cipreste: a caixa de madeira preta com a tampa saliente e os discos dourados
    const s = 0.4 + 0.6 * size, h = 0.46 * s, len = L + 0.12; if (L > 0.1) { f.box(R.cross, turn ? 0.34 * s : 2 * len, h, turn ? 2 * len : 0.34 * s, lx, ly + H - 0.1, lz, { noGround: true }); f.box(R.cross, turn ? 0.56 * s : 2 * len + 0.16, 0.09 * s, turn ? 2 * len + 0.16 : 0.56 * s, lx, ly + H - 0.1 + h, lz, { noGround: true });
      if (!turn && size > 0.5) { const d = new THREE.CylinderGeometry(0.13 * s, 0.13 * s, 0.36 * s, 16); d.rotateX(Math.PI / 2); for (const x of [-len * 0.62, 0, len * 0.62]) put(d, R.gold, x, H - 0.1 + h * 0.52, 0); } }
  }
}

// água única encostada na parede (o beiral de telha em cima da porta das lojas): W ao longo da parede, D para fora, H de queda
export function shedFine(f, mat, W, D, H, lx, ly, lz) {
  const R = mat.userData.roof, a = W / 2, t = 0.13, L = Math.hypot(D, H), n = Math.max(2, Math.round(W / 2)), xs = Array.from({ length: n + 1 }, (_, i) => -a + W * i / n), put = (g, m) => f.geo(g, m, lx, ly, lz, { uv: false }), off = f.z * 0.31;
  put(sheet([xs.map((x) => [x, 0, D / 2, x + off, 0]), xs.map((x) => [x, H, -D / 2, x + off, L])]), mat);
  put(sheet([xs.map((x) => [x, -t, D / 2, x, 0]), xs.map((x) => [x, H - t, -D / 2, x, L])], true), R.under || mat);
  put(sheet([xs.map((x) => [x, -t, D / 2, x + off, 0]), xs.map((x) => [x, 0, D / 2, x + off, 1])]), R.rim || mat);
  const V = bufs(); quad(V, [a, -t, D / 2, 0, 0], [a, H - t, -D / 2, L, 0], [a, H, -D / 2, L, 1], [a, 0, D / 2, 0, 1]); quad(V, [-a, 0, D / 2, 0, 1], [-a, H, -D / 2, L, 1], [-a, H - t, -D / 2, L, 0], [-a, -t, D / 2, 0, 0]); put(geoOf(V), R.verge || mat);
  const parts = [ridge([[-a, H - 0.05, -D / 2 + 0.1], [a, H - 0.05, -D / 2 + 0.1]], 0.2, 0.2)]; for (const e of [1, -1]) parts.push(ridge([[e * (a - 0.14), 0, D / 2], [e * (a - 0.14), H, -D / 2]], 0.15, 0.11)); put(join(parts), R.cap || mat);
}
