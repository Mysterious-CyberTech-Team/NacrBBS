import http from 'http';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '3000');
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, '.output/public');
const API_TARGET = process.env.API_TARGET || 'http://127.0.0.1:9999';

const CACHE_EXTS = new Set(['.js', '.css', '.woff', '.woff2', '.png', '.jpg', '.svg', '.ico']);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

function serveFile(res, filePath, cache) {
  try {
    const stat = fs.statSync(filePath);
    const ext = path.extname(filePath);
    const contentType = MIME[ext] || 'application/octet-stream';
    const headers = { 'Content-Type': contentType };

    if (cache) {
      headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }

    const raw = fs.createReadStream(filePath);
    const acceptEncoding = 'gzip'; // simplified

    // Check for pre-compressed .gz
    const gzPath = filePath + '.gz';
    if (fs.existsSync(gzPath)) {
      headers['Content-Encoding'] = 'gzip';
      res.writeHead(200, headers);
      fs.createReadStream(gzPath).pipe(res);
      return true;
    }

    // Compress on the fly for compressible types
    if (['.js', '.css', '.html', '.json', '.svg', '.xml'].includes(ext)) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      res.writeHead(200, headers);
      raw.pipe(zlib.createGzip({ level: 6 })).pipe(res);
    } else {
      res.writeHead(200, headers);
      raw.pipe(res);
    }
  } catch (e) {
    return false;
  }
  return true;
}

function proxyApi(req, res) {
  const options = {
    hostname: '127.0.0.1',
    port: 9999,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: '127.0.0.1:9999' },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on('error', () => {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Bad Gateway');
  });

  req.pipe(proxyReq);
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    proxyApi(req, res);
    return;
  }

  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.join(PUBLIC_DIR, urlPath);
  const normalized = path.normalize(filePath);

  if (!normalized.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(normalized);
  const shouldCache = CACHE_EXTS.has(ext);

  if (serveFile(res, normalized, shouldCache)) return;

  // SPA fallback
  const indexPath = path.join(PUBLIC_DIR, 'index.html');
  if (serveFile(res, indexPath, false)) return;

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`[fast-server] http://0.0.0.0:${PORT} (${PUBLIC_DIR})`);
});
