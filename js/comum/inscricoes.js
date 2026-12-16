// Desenho das inscrições (textura de tela): letras gravadas na pedra (fundo transparente) ou escritas em tábua e papel.
export function carve({ w = 512, h = 768, lines, font, size = 40, ink = '#3a342b', lit = 'rgba(255,255,255,0.45)', gap = 1.45, top = 60, align = 'center', vertical = false }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const p = c.getContext('2d');
  p.textBaseline = 'middle'; write(p, { w, lines, font, size, gap, top, align, vertical, h }, ink, lit); return c;
}
export function board({ w = 768, h = 512, bg, grain, lines, font, size = 40, ink = '#1c140c', gap = 1.4, top = 60, align = 'center', vertical = false, extra }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.opaque = true; const p = c.getContext('2d');
  p.fillStyle = bg; p.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { p.fillStyle = grain; const y = (i * 97.3) % h; p.globalAlpha = 0.05 + ((i * 31) % 10) / 90; p.fillRect((i * 53) % w - 60, y, 160 + ((i * 71) % 400), 1 + (i % 3)); } // fibras e riscos
  p.globalAlpha = 1; extra?.(p, w, h); p.textBaseline = 'middle';
  write(p, { w, h, lines, font, size, gap, top, align, vertical }, ink, null); return c;
}
function write(p, o, ink, lit) {
  const { w, lines, font, size, gap, top, align, vertical } = o;
  const put = (s, x, y, f) => { if (lit) { p.fillStyle = lit; p.fillText(s, x + size * 0.035, y + size * 0.04); } p.fillStyle = ink; p.fillText(s, x, y); void f; };
  if (vertical) { // colunas de cima para baixo, da direita para a esquerda
    p.font = `600 ${size}px ${font}`; p.textAlign = 'center';
    lines.forEach((l, i) => [...l].forEach((ch, j) => put(ch, w - top - i * size * gap, top + j * size * 1.06))); return;
  }
  p.textAlign = align; let y = top;
  for (const l of lines) {
    const big = typeof l === 'object', text = big ? l.t : l; let px = size * (big ? l.k : 1);
    p.font = `600 ${px}px ${font}`; const max = w * 0.9, tw = p.measureText(text).width; if (tw > max) { px *= max / tw; p.font = `600 ${px}px ${font}`; }
    put(text, align === 'center' ? w / 2 : w * 0.07, y); y += size * (big ? l.k : 1) * gap;
  }
}
