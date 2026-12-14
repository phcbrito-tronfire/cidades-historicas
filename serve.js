// Servidor local simples para testar o site: node serve.js  →  http://localhost:8123
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8123;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

// Quem pode gravar arquivos por aqui: o próprio jogo local e os sites de onde os modelos são trazidos. Sem isso, qualquer
// página aberta no navegador conseguiria gravar em _arquivos/.
const GRAVA = /^(https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?|https:\/\/([\w-]+\.)?(mixamo|sketchfab)\.com)$/;

http.createServer((req, res) => {
  if (req.method === 'POST' && req.headers.origin && !GRAVA.test(req.headers.origin)) { res.writeHead(403); return res.end(); }
  // (testes) POST /__shot?n=nome com o corpo "data:image/...;base64,..." grava _arquivos/shots/nome.png|jpg —
  // imagem do jogo para conferir mesmo com o navegador de teste escondido. Só no servidor local.
  if (req.method === 'POST' && req.url.startsWith('/__shot')) {
    const n = (new URL(req.url, 'http://x').searchParams.get('n') || 'shot').replace(/[^\w-]/g, '');
    let body = ''; req.on('data', (c) => { body += c; if (body.length > 2e7) req.destroy(); });
    req.on('end', () => {
      const m = body.match(/^data:image\/(png|jpeg);base64,(.+)$/); if (!m) { res.writeHead(400); return res.end(); }
      const dir = path.join(ROOT, '_arquivos', 'shots'); fs.mkdirSync(dir, { recursive: true });
      const f = path.join(dir, n + (m[1] === 'png' ? '.png' : '.jpg')); fs.writeFileSync(f, Buffer.from(m[2], 'base64'));
      res.writeHead(200); res.end(f);
    });
    return;
  }
  // (modelos) POST /__baixado?n=nome.glb com os bytes do arquivo grava _arquivos/baixados/nome — para trazer um
  // modelo baixado no navegador (com o login do Pedro) até a pasta do projeto. Só no servidor local.
  if (req.method === 'POST' && req.url.startsWith('/__baixado')) {
    const n = (new URL(req.url, 'http://x').searchParams.get('n') || 'arquivo.bin').replace(/[^\w.-]/g, '');
    const parts = []; let size = 0; req.on('data', (c) => { parts.push(c); size += c.length; if (size > 2e8) req.destroy(); });
    req.on('end', () => {
      const dir = path.join(ROOT, '_arquivos', 'baixados'); fs.mkdirSync(dir, { recursive: true });
      const f = path.join(dir, n); fs.writeFileSync(f, Buffer.concat(parts));
      res.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); res.end(f + ' ' + size);
    });
    return;
  }
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Private-Network': 'true' }); return res.end(); }
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, path.normalize(p).replace(/^([/\\])+/, ''));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Não encontrado'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, process.env.HOST || 'localhost', () => console.log(`Cidades Históricas em http://localhost:${PORT}`)); // (só este computador; para testar no celular pela rede: HOST=0.0.0.0)
