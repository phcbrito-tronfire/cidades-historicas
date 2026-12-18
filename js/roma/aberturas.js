// Portas, lojas e janelas de Roma no gráfico alto. Antes eram chapas marrons coladas na parede (M.dark). Agora a chapa é um
// vão: o desenho calcula, para cada ponto, onde o olhar bateria dentro de um cômodo atrás da parede (fundo, lados, teto e
// piso), sem nenhuma peça a mais. A medida do vão escolhe o que é:
//  - largo (mais de 1,9 m): loja, com prateleiras, ânforas, pães ou panos no fundo;
//  - alto e estreito: porta de tábuas com cravos;
//  - pequeno: janela, com grade de madeira, cortina ou só o quarto escuro.
import * as THREE from 'three';
import { mulberry32 } from '../comum/util.js';

// atlas 4 x 2 (2048 x 1024): em cima, quatro fundos de loja; embaixo, porta de tábuas, grade, cortina e parede de quarto
function atlas() {
  const S = 512, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d'), R = mulberry32(77), rr = (a, b) => a + R() * (b - a);
  const at = (i, j, f) => { x.save(); x.beginPath(); x.rect(i * S, j * S, S, S); x.clip(); x.translate(i * S, j * S); f(); x.restore(); x.globalAlpha = 1; x.filter = 'none'; };
  const stain = (cols, n, r0, r1, a) => { x.filter = 'blur(8px)'; for (let i = 0; i < n; i++) { x.globalAlpha = a * R(); x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(R() * S, R() * S, rr(r0, r1), rr(r0, r1), 0, 0, 7); x.fill(); } x.globalAlpha = 1; x.filter = 'none'; };
  const wall = (base, dado) => { x.fillStyle = base; x.fillRect(0, 0, S, S); if (dado) { x.fillStyle = dado; x.fillRect(0, S * 0.66, S, S * 0.34); } stain(['#3a2a1a', '#d8c49c', '#6a5034'], 50, 14, 70, 0.22); };
  const shelf = (y) => { x.fillStyle = 'rgba(20,12,6,0.55)'; x.fillRect(0, y + 10, S, 16); const g = x.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, '#a87c4c'); g.addColorStop(1, '#5a3c20'); x.fillStyle = g; x.fillRect(0, y, S, 12); };
  const clayJar = (px, py, h, w, tone) => { const g = x.createLinearGradient(px - w, 0, px + w, 0); g.addColorStop(0, `rgb(${70 * tone},${38 * tone},${22 * tone})`); g.addColorStop(0.35, `rgb(${196 * tone},${118 * tone},${72 * tone})`); g.addColorStop(1, `rgb(${84 * tone},${44 * tone},${26 * tone})`); x.fillStyle = g;
    x.beginPath(); x.moveTo(px - w * 0.2, py); x.bezierCurveTo(px - w * 1.15, py - h * 0.35, px - w * 1.05, py - h * 0.68, px - w * 0.3, py - h * 0.78); x.lineTo(px - w * 0.36, py - h); x.lineTo(px + w * 0.36, py - h); x.lineTo(px + w * 0.3, py - h * 0.78); x.bezierCurveTo(px + w * 1.05, py - h * 0.68, px + w * 1.15, py - h * 0.35, px + w * 0.2, py); x.fill();
    x.strokeStyle = g; x.lineWidth = w * 0.17; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(px + s * w * 0.48, py - h * 0.8, w * 0.22, h * 0.12, 0, 0, 7); x.stroke(); } };
  at(0, 0, () => { wall('#b09468', '#7a3a26'); for (const y of [150, 290]) { shelf(y); for (let i = 0; i < 9; i++) clayJar(32 + i * 56 + rr(-5, 5), y, rr(74, 100), rr(17, 23), rr(0.75, 1.12)); } for (let i = 0; i < 7; i++) clayJar(40 + i * 72 + rr(-6, 6), 505, rr(150, 180), rr(28, 34), rr(0.7, 1.05)); });
  at(1, 0, () => { wall('#a08a66'); for (const y of [130, 245, 360]) { shelf(y); for (let i = 0; i < 8; i++) { const px = 36 + i * 63 + rr(-4, 4), r = rr(22, 28); const g = x.createRadialGradient(px - 6, y - r * 0.8, 3, px, y - r * 0.5, r * 1.2); g.addColorStop(0, '#dcae6c'); g.addColorStop(0.6, '#a96e34'); g.addColorStop(1, '#4e2c12'); x.fillStyle = g; x.beginPath(); x.ellipse(px, y - r * 0.5, r, r * 0.62, 0, 0, 7); x.fill(); } } x.fillStyle = '#5c4126'; x.fillRect(30, 400, 450, 112); for (let i = 0; i < 6; i++) { x.fillStyle = `rgb(${rr(150, 190)},${rr(120, 140)},${rr(80, 96)})`; x.beginPath(); x.ellipse(70 + i * 76, 402, 34, 22, 0, 0, 7); x.fill(); } });
  at(2, 0, () => { wall('#94795a', '#5b4632'); x.fillStyle = '#6a4a2c'; x.fillRect(0, 60, S, 10); const cols = ['#8c3426', '#c9b48a', '#34506e', '#a9843c', '#d8cdb4', '#5e6a3c', '#6c2a3a']; for (let i = 0; i < 9; i++) { const X0 = 10 + i * 56, w = 50, h = rr(190, 300), g = x.createLinearGradient(X0, 0, X0 + w, 0); for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, k % 2 ? 'rgba(0,0,0,0.42)' : 'rgba(255,240,210,0.16)'); x.fillStyle = cols[Math.floor(R() * 7)]; x.fillRect(X0, 64, w, h); x.fillStyle = g; x.fillRect(X0, 64, w, h); } shelf(430); for (let i = 0; i < 12; i++) { x.fillStyle = cols[i % 7]; x.fillRect(12 + i * 41, 396 - (i % 3) * 8, 36, 34 + (i % 3) * 8); } });
  at(3, 0, () => { wall('#8f8266', '#6e5f48'); shelf(170); for (let i = 0; i < 12; i++) { const px = 26 + i * 42, g = x.createRadialGradient(px - 5, 146, 2, px, 150, 20); g.addColorStop(0, '#d07a50'); g.addColorStop(1, '#5c2616'); x.fillStyle = g; x.beginPath(); x.ellipse(px, 152, 17, 17, 0, 0, 7); x.fill(); } x.strokeStyle = '#3a2614'; x.lineWidth = 5; for (let i = 0; i < 7; i++) { const px = 40 + i * 70; x.beginPath(); x.moveTo(px, 190); x.lineTo(px, rr(250, 300)); x.stroke(); x.fillStyle = ['#8a7a3c', '#7a4a2a', '#9a8a5a'][i % 3]; x.beginPath(); x.ellipse(px, 300, 20, 40, 0, 0, 7); x.fill(); } for (let i = 0; i < 4; i++) { const px = 74 + i * 122; x.fillStyle = '#8f7444'; x.beginPath(); x.moveTo(px - 52, 420); x.lineTo(px + 52, 420); x.lineTo(px + 40, 510); x.lineTo(px - 40, 510); x.fill(); x.fillStyle = ['#8a3a2a', '#5a6a34', '#b8923c', '#c9b68c'][i]; x.beginPath(); x.ellipse(px, 420, 50, 22, 0, 0, 7); x.fill(); } });
  at(0, 1, () => { // porta: tábuas em pé, travessas e cravos
    for (let i = 0; i < 6; i++) { const l = rr(0.8, 1.15), g = x.createLinearGradient(i * 85, 0, i * 85 + 85, 0); g.addColorStop(0, `rgb(${44 * l},${26 * l},${14 * l})`); g.addColorStop(0.08, `rgb(${122 * l},${80 * l},${46 * l})`); g.addColorStop(0.92, `rgb(${108 * l},${70 * l},${40 * l})`); g.addColorStop(1, `rgb(${36 * l},${20 * l},${10 * l})`); x.fillStyle = g; x.fillRect(i * 85.4, 0, 86, S); }
    for (let i = 0; i < 420; i++) { x.globalAlpha = 0.25; x.strokeStyle = R() < 0.5 ? '#2c1a0c' : '#b48a58'; x.lineWidth = rr(0.5, 1.8); const X0 = R() * S, y = R() * S; x.beginPath(); x.moveTo(X0, y); x.lineTo(X0 + rr(-3, 3), y + rr(40, 160)); x.stroke(); } x.globalAlpha = 1;
    for (const y of [60, 240, 420]) { x.fillStyle = 'rgba(16,8,4,0.6)'; x.fillRect(8, y + 34, 496, 8); const g = x.createLinearGradient(0, y, 0, y + 36); g.addColorStop(0, '#9a6a3c'); g.addColorStop(1, '#5c3c20'); x.fillStyle = g; x.fillRect(8, y, 496, 36); for (let i = 0; i < 12; i++) { x.fillStyle = '#1c140e'; x.beginPath(); x.arc(44 + i * 38.6, y + 19, 8, 0, 7); x.fill(); x.fillStyle = '#8a7a5c'; x.beginPath(); x.arc(42 + i * 38.6, y + 16, 5, 0, 7); x.fill(); } } });
  at(1, 1, () => { wall('#8a6f4a', '#5e3222'); }); // quarto
  at(2, 1, () => { x.fillStyle = '#b9a680'; x.fillRect(0, 0, S, S); const g = x.createLinearGradient(0, 0, S, 0); for (let k = 0; k <= 22; k++) g.addColorStop(k / 22, k % 2 ? `rgba(40,24,10,${rr(0.35, 0.6)})` : `rgba(255,244,214,${rr(0.1, 0.3)})`); x.fillStyle = g; x.fillRect(0, 0, S, S); x.fillStyle = '#7c2c20'; x.globalAlpha = 0.75; x.fillRect(0, 440, S, 26); x.fillRect(0, 478, S, 8); }); // cortina
  at(3, 1, () => { x.fillStyle = '#6b4c2e'; x.fillRect(0, 0, S, S); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#5a3e24' : '#7a5836'; x.fillRect(0, i * 57, S, 46); x.fillStyle = '#1e1208'; x.fillRect(0, i * 57 + 46, S, 11); } stain(['#20140a', '#a88458'], 40, 10, 60, 0.25); }); // teto de vigas e assoalho
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; return t;
}

// cada chapa mede a si mesma: posição no vão (metros, do meio e do pé), tamanho do vão e a direção da parede
function openingAttrs(g) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, V = new Float32Array(n * 4), T = new Float32Array(n * 4);
  for (let f = 0; f + 5 < n + 1; f += 6) { // (caixa sem índice: 6 vértices por face)
    const nx = N.getX(f), ny = N.getY(f), nz = N.getZ(f), l = Math.hypot(nx, nz); if (n !== 36 || Math.abs(ny) > 0.5 || l < 0.5) continue; // (o que não é vão fica com tamanho zero: escuro liso)
    const tx = nz / l, tz = -nx / l; let a0 = 1e9, a1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = f; i < f + 6; i++) { const u = P.getX(i) * tx + P.getZ(i) * tz, y = P.getY(i); a0 = Math.min(a0, u); a1 = Math.max(a1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = a1 - a0, h = y1 - y0, seed = Math.abs(Math.sin((P.getX(f) + a0) * 12.9 + y0 * 78.2 + P.getZ(f) * 37.7) * 43758.5) % 1;
    for (let i = f; i < f + 6; i++) { V.set([P.getX(i) * tx + P.getZ(i) * tz - (a0 + a1) / 2, P.getY(i) - y0, w, h], i * 4); T.set([tx, 0, tz, 0.001 + seed * 0.998], i * 4); }
  }
  g.setAttribute('vao', new THREE.BufferAttribute(V, 4)); g.setAttribute('vaoT', new THREE.BufferAttribute(T, 4));
}

export function openingMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, envMapIntensity: 0.5 }), U = { tVao: { value: atlas() } };
  m.userData = { attrs: openingAttrs, noMacro: true, noBack: true };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 vao, vaoT;\nvarying vec4 vVao; varying vec4 vVT; varying vec3 vVW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVao = vao; vVT = vaoT; vVW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tVao; varying vec4 vVao; varying vec4 vVT; varying vec3 vVW; float vaoIn;
vec3 vaoTex( float i, float j, vec2 q ) { vec2 c = clamp( q, 0.006, 0.994 ); vec2 uv = vec2( ( i + c.x ) / 4.0, ( 1.0 - j + c.y ) / 2.0 ); return textureGrad( tVao, uv, clamp( dFdx( q ), -0.06, 0.06 ) * vec2( 0.25, 0.5 ), clamp( dFdy( q ), -0.06, 0.06 ) * vec2( 0.25, 0.5 ) ).rgb; }`)
      .replace('#include <map_fragment>', `
vaoIn = 0.0; vec3 vc = vec3( 0.012, 0.008, 0.005 );
if ( vVao.z > 0.3 && vVao.w > 0.3 ) {
  float W = vVao.z, H = vVao.w, sd = vVT.w; vec3 T = vec3( vVT.x, 0.0, vVT.z ), Nn = vec3( T.z, 0.0, -T.x ); // (para dentro da parede)
  vec2 q = vVao.xy; vec2 uvq = vec2( q.x / W + 0.5, q.y / H );
  bool loja = W > 1.9 && H > 1.9 && H < 4.6, porta = !loja && H > 2.1 && W > 1.0 && W < 1.9;
  vec2 bd = vec2( W * 0.5 - abs( q.x ), min( q.y, H - q.y ) ); float quadro = min( bd.x, loja ? H - q.y : bd.y );
  if ( porta ) { vc = vaoTex( 0.0, 1.0, uvq * vec2( 1.0, 1.0 ) ) * ( 0.55 + 0.6 * fract( sd * 7.3 ) ); vc *= smoothstep( 0.0, 0.05, quadro ) * 0.75 + 0.25; vc *= mix( 0.35, 1.0, smoothstep( 0.012, 0.03, abs( q.x ) ) ); vaoIn = 1.0; }
  else {
    // o cômodo: mais largo que o vão; o olhar entra e bate no fundo, num lado, no piso ou no teto
    vec3 d = normalize( vVW - cameraPosition ); vec3 r = vec3( dot( d, T ), d.y, max( dot( d, Nn ), 0.001 ) );
    float D = loja ? 4.2 : 3.0, hw = W * 0.5 + ( loja ? 0.45 : 1.1 ), y0 = loja ? 0.0 : -0.9, y1 = loja ? H + 0.35 : H + 0.7;
    float tz = D / r.z, tx = ( sign( r.x ) * hw - q.x ) / ( abs( r.x ) < 1e-4 ? 1e-4 : r.x ), ty = ( ( r.y > 0.0 ? y1 : y0 ) - q.y ) / ( abs( r.y ) < 1e-4 ? 1e-4 : r.y );
    float t = min( tz, min( tx, ty ) ); vec3 h = vec3( q, 0.0 ) + r * t; float ny = ( h.y - y0 ) / ( y1 - y0 );
    float k = floor( fract( sd * 13.7 ) * 4.0 );
    if ( t == tz ) vc = loja ? vaoTex( k, 0.0, vec2( h.x / hw * 0.5 + 0.5, ny ) ) : vaoTex( 1.0, 1.0, vec2( h.x / hw * 0.5 + 0.5, ny ) );
    else if ( t == tx ) vc = ( loja ? vaoTex( mod( k + 1.0, 4.0 ), 0.0, vec2( h.z / D, ny ) ) : vaoTex( 1.0, 1.0, vec2( h.z / D, ny ) ) ) * 0.8;
    else vc = vaoTex( 3.0, 1.0, vec2( h.x / hw * 0.5 + 0.5, h.z / D ) ) * ( r.y > 0.0 ? 0.35 : 0.9 );
    float luz = ( loja ? 0.75 : 0.42 ) * exp( -h.z * ( loja ? 0.42 : 0.75 ) ) * ( 0.55 + 0.45 * ny ) + 0.035; vc *= luz;
    if ( loja ) { // balcão baixo atravessado em parte da frente
      float tb = 0.9 / r.z; vec3 b = vec3( q, 0.0 ) + r * tb; if ( tb < t && b.y < 0.95 && b.y > 0.0 && b.x * ( sd > 0.5 ? 1.0 : -1.0 ) > -hw * 0.15 ) vc = vaoTex( 3.0, 1.0, vec2( b.y * 0.6, b.x * 0.35 + 0.5 ) ) * ( b.y > 0.88 ? 0.75 : 0.34 );
    } else {
      float tipo = fract( sd * 5.1 );
      if ( tipo < 0.34 ) { // grade de madeira
        vec2 g = abs( fract( vec2( q.x / W * 4.0, q.y / H * 5.0 ) ) - 0.5 ); float bar = max( smoothstep( 0.40, 0.43, g.x ), smoothstep( 0.40, 0.43, g.y ) ); vc = mix( vc, vaoTex( 0.0, 1.0, vec2( fract( uvq.x * 3.0 ) * 0.1 + 0.03, uvq.y ) ) * 0.85, bar ); vaoIn = max( vaoIn, bar );
      } else if ( tipo < 0.62 ) { // cortina até o meio, ou de lado
        float lim = tipo < 0.48 ? uvq.y - 0.42 - 0.02 * sin( q.x * 30.0 ) : ( uvq.x - 0.38 - 0.05 * sin( q.y * 3.0 + sd * 9.0 ) ) * ( tipo < 0.55 ? 1.0 : -1.0 ) + ( tipo < 0.55 ? 0.0 : 0.24 );
        if ( lim > 0.0 ) { vc = vaoTex( 2.0, 1.0, vec2( uvq.x, ( uvq.y - 0.42 ) / 0.58 ) ) * vec3( 0.85, 0.8, 0.72 ) * 0.8; vaoIn = 0.9; }
      }
    }
    // a moldura de madeira em volta do vão, com a sombra que ela faz para dentro
    float mw = loja ? 0.07 : 0.055; vc *= smoothstep( mw, mw + 0.16, quadro ) * 0.6 + 0.4;
    if ( quadro < mw ) { vc = vaoTex( 0.0, 1.0, vec2( 0.05 + fract( q.x * 1.3 ) * 0.1, q.y * 0.4 ) ) * 0.8; vaoIn = 1.0; }
  }
}
diffuseColor.rgb = vc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = 0.95;')
      .replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse *= vaoIn; reflectedLight.directSpecular *= vaoIn; reflectedLight.indirectDiffuse *= mix( 2.2, 1.0, vaoIn ); reflectedLight.indirectSpecular *= vaoIn;'); // (o sol não bate lá dentro: só a claridade do céu)
  };
  m.customProgramCacheKey = () => 'vao-roma'; return m;
}

// folha de veneziana (moldura e ripas) e as tábuas encaixadas da loja fechada: cada chapa leva o desenho inteiro
export function shutterMaterials() {
  const R = mulberry32(31), mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0 }); };
  const grain = (x, w, h, n, up) => { for (let i = 0; i < n; i++) { x.globalAlpha = 0.22; x.strokeStyle = R() < 0.5 ? '#26160a' : '#b08a5c'; x.lineWidth = 0.5 + R() * 1.6; const a = R() * w, b = R() * h, l = 30 + R() * 90; x.beginPath(); x.moveTo(a, b); x.lineTo(up ? a + R() * 4 - 2 : a + l, up ? b + l : b + R() * 4 - 2); x.stroke(); } x.globalAlpha = 1; };
  const slats = mk(256, 512, (x, w, h) => { x.fillStyle = '#6f4f30'; x.fillRect(0, 0, w, h); grain(x, w, h, 160, true);
    for (const [y0, y1] of [[28, 244], [268, 484]]) { x.fillStyle = '#1a0f07'; x.fillRect(34, y0, w - 68, y1 - y0); const n = 11, s = (y1 - y0) / n; for (let i = 0; i < n; i++) { const y = y0 + i * s, l = 0.85 + R() * 0.3, g = x.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, `rgb(${158 * l},${116 * l},${74 * l})`); g.addColorStop(0.6, `rgb(${104 * l},${72 * l},${44 * l})`); g.addColorStop(0.78, '#1c1008'); g.addColorStop(1, '#120a04'); x.fillStyle = g; x.fillRect(36, y, w - 72, s); } }
    x.strokeStyle = 'rgba(16,8,2,0.7)'; x.lineWidth = 3; for (const [y0, y1] of [[28, 244], [268, 484]]) x.strokeRect(34, y0, w - 68, y1 - y0); x.strokeRect(1, 1, w - 2, h - 2); });
  const boards = mk(512, 512, (x, w, h) => { for (let i = 0; i < 9; i++) { const l = 0.75 + R() * 0.4, X = (i * w) / 9, W = w / 9, g = x.createLinearGradient(X, 0, X + W, 0); g.addColorStop(0, '#1c1008'); g.addColorStop(0.1, `rgb(${140 * l},${100 * l},${62 * l})`); g.addColorStop(0.9, `rgb(${118 * l},${82 * l},${50 * l})`); g.addColorStop(1, '#1c1008'); x.fillStyle = g; x.fillRect(X, 0, W + 1, h); } grain(x, w, h, 420, true);
    x.fillStyle = 'rgba(12,6,2,0.6)'; x.fillRect(0, 268, w, 9); x.fillStyle = '#8a6238'; x.fillRect(0, 236, w, 32); x.fillStyle = '#3a3630'; x.fillRect(226, 226, 60, 54); x.fillStyle = '#8a8272'; x.fillRect(232, 232, 48, 8); });
  return { slats, boards };
}
