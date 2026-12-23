import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const port = process.env.PORT || 4173;
http.createServer(async (q, r) => {
  let p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (p.endsWith('/')) p += 'index.html';
  try { const b = await readFile(join('dist', p)); r.writeHead(200, { 'content-type': T[extname(p)] || 'text/plain' }); r.end(b); }
  catch { r.writeHead(404, { 'content-type': T['.html'] }); r.end(await readFile('dist/404.html')); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
