// Roda o teste de jogo (tools/missoes.js) nas cinco cidades, sem abrir janela e sem som. Ferramenta de desenvolvimento: não
// faz parte do jogo. Precisa do servidor local (node serve.js) e do puppeteer-core instalado numa pasta à parte:
//   npm i puppeteer-core@23   e   node missoes.mjs [nível=leve] [escolha=0] [cidades...]     (copie este arquivo para lá)
import puppeteer from 'puppeteer-core';
const [level = 'leve', choice = '0', ...only] = process.argv.slice(2), PORT = process.env.PORT || 8123;
const EDGE = process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const browser = await puppeteer.launch({ executablePath: EDGE, headless: 'new', args: ['--mute-audio', '--window-size=1280,720', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1280, height: 720 }, protocolTimeout: 900000 });
let bad = 0;
for (const city of only.length ? only : ['egito', 'atenas', 'roma', 'japao', 'ouropreto']) {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((q) => { localStorage.clear(); localStorage.setItem('ch-graficos', q); localStorage.setItem('ch-graficos-manual', '1'); }, level);
  await page.goto(`http://localhost:${PORT}/${city}.html`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => document.querySelector('#intro:not([hidden])') || document.querySelector('#fallback:not([hidden])'), { timeout: 300000, polling: 500 });
  await page.evaluate(() => { [...document.querySelectorAll('#intro button')].find((b) => /explorar|começar|entrar/i.test(b.textContent))?.click(); }); await new Promise((r) => setTimeout(r, 2500));
  const r = await page.evaluate(async (c) => (await import('/tools/missoes.js')).run({ choice: c }), +choice);
  bad += r.failed.length + errors.length; console.log(`${city}: ${r.total - r.failed.length} de ${r.total} certos · ${r.calls} desenhos, ${(r.triangles / 1e6).toFixed(1)} M triângulos`, ...r.failed.map((f) => `\n   FALHOU ${f}`), ...errors.map((e) => `\n   ERRO ${e}`)); await page.close();
}
await browser.close(); console.log(bad ? `${bad} problema(s)` : 'Tudo certo.'); process.exit(bad ? 1 : 0);
