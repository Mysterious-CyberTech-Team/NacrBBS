import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3000');
const PUBLIC = process.env.PUBLIC_DIR || '';
const API = 'http://127.0.0.1:9999';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function proxyApi(req, res) {
  const opt = { hostname: '127.0.0.1', port: 9999, path: req.url, method: req.method, headers: req.headers };
  const pr = http.request(opt, (pRes) => { res.writeHead(pRes.statusCode, pRes.headers); pRes.pipe(res); });
  pr.on('error', () => { res.writeHead(502); res.end('Bad Gateway'); });
  req.pipe(pr);
}

function tryGz(filePath) {
  const gz = filePath + '.gz';
  try { if (fs.statSync(gz).isFile()) return gz; } catch(e) {}
  return null;
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) return proxyApi(req, res);

  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';

  let filePath = path.join(PUBLIC, urlPath);
  if (!path.normalize(filePath).startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }

  const gzPath = tryGz(filePath);
  const servePath = gzPath || filePath;

  try {
    const stat = fs.statSync(servePath);
    if (!stat.isFile()) throw new Error();
    const ext = path.extname(filePath);
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (gzPath) headers['Content-Encoding'] = 'gzip';
    if (['.js','.css','.woff','.woff2','.png','.jpg','.svg'].includes(ext))
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    res.writeHead(200, headers);
    fs.createReadStream(servePath).pipe(res);
  } catch(e) {
    // SPA fallback
    const idx = path.join(PUBLIC, 'index.html');
    const idxGz = tryGz(idx);
    const idxPath = idxGz || idx;
    try {
      const headers = { 'Content-Type': 'text/html; charset=utf-8' };
      if (idxGz) headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers);
      fs.createReadStream(idxPath).pipe(res);
    } catch(e2) {
      res.writeHead(404); res.end();
    }
  }
});

server.listen(PORT, () => console.log(`[fast] http://0.0.0.0:${PORT}`));
