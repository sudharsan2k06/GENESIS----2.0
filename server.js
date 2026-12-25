/* ==========================================================
   GENESIS 2.0 — Native Node.js static server (no Express, no dependencies)
   Works on GoDaddy cPanel "Setup Node.js App" (Phusion Passenger) and any host
   that provides process.env.PORT.
   ========================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = Number(process.env.PORT) || 4000;
const ROOT = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf'
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.txt', '.svg']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

const send = (res, status, headers, body) => {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
};

// Map a URL path to a file inside ROOT; refuses anything outside it.
const resolveFile = (urlPath) => {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;

  let filePath = path.normalize(path.join(ROOT, decoded));
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) return null;

  try {
    let stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stats = fs.statSync(filePath);
    }
    return stats.isFile() ? { filePath, stats } : null;
  } catch {
    // Allow clean URLs such as /events -> events.html
    if (!path.extname(filePath)) {
      try {
        const htmlPath = `${filePath}.html`;
        const stats = fs.statSync(htmlPath);
        if (stats.isFile()) return { filePath: htmlPath, stats };
      } catch {
        return null;
      }
    }
    return null;
  }
};

const serveFile = (req, res, { filePath, stats }, status = 200) => {
  const ext = path.extname(filePath).toLowerCase();
  const isHtml = ext === '.html';
  const etag = `W/"${stats.size.toString(16)}-${stats.mtimeMs.toString(16)}"`;

  const headers = {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': (isHtml || /\.(js|css)$/.test(filePath)) ? 'no-cache' : 'public, max-age=604800',
    ETag: etag,
    'Last-Modified': stats.mtime.toUTCString()
  };

  if (status === 200 && req.headers['if-none-match'] === etag) {
    return send(res, 304, headers);
  }

  if (req.method === 'HEAD') {
    return send(res, status, { ...headers, 'Content-Length': stats.size });
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) send(res, 500, { 'Content-Type': 'text/plain' }, 'Server error');
    else res.destroy();
  });

  const acceptsGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  if (COMPRESSIBLE.has(ext) && acceptsGzip) {
    res.writeHead(status, {
      ...SECURITY_HEADERS,
      ...headers,
      'Content-Encoding': 'gzip',
      Vary: 'Accept-Encoding'
    });
    stream.pipe(zlib.createGzip()).pipe(res);
  } else {
    res.writeHead(status, { ...SECURITY_HEADERS, ...headers, 'Content-Length': stats.size });
    stream.pipe(res);
  }
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain' }, 'Method not allowed');
  }

  const { pathname } = new URL(req.url, 'http://localhost');

  if (pathname === '/health') {
    return send(
      res,
      200,
      { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      JSON.stringify({ status: 'ok', time: new Date().toISOString() })
    );
  }

  const file = resolveFile(pathname);
  if (file) return serveFile(req, res, file);

  const notFound = resolveFile('/404.html');
  if (notFound) return serveFile(req, res, notFound, 404);
  return send(res, 404, { 'Content-Type': 'text/plain' }, 'Not found');
});

server.listen(PORT, () => {
  console.log(`GENESIS 2.0 site running on port ${PORT}`);
});
