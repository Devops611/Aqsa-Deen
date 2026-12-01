import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function send(res, statusCode, contentType, body) {
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': statusCode === 200 ? 'no-cache' : 'no-store',
  });
  res.end(body);
}

export function createServer() {
  return http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (pathname === '/health') {
        return send(
          res,
          200,
          'application/json; charset=utf-8',
          JSON.stringify({ status: 'ok', app: 'aqsa-deen', version: '1.1.0' })
        );
      }

      // Block hidden files / dot-segments (e.g., /.git, /.env)
      const segments = pathname.split('/').filter(Boolean);
      if (segments.some((seg) => seg.startsWith('.') || seg === '..')) {
        return send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      let filePath = path.resolve(PUBLIC_DIR, relPath);

      if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
        return send(res, 403, 'text/plain; charset=utf-8', 'Forbidden');
      }

      let fileStat = await stat(filePath).catch(() => null);
      if (fileStat?.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        fileStat = await stat(filePath).catch(() => null);
      }

      if (!fileStat || !fileStat.isFile()) {
        return send(res, 404, 'text/plain; charset=utf-8', 'Not Found');
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const content = await readFile(filePath);
      return send(res, 200, contentType, content);
    } catch {
      return send(res, 500, 'text/plain; charset=utf-8', 'Internal Server Error');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, () => {
    console.log(`AQSA DEEN server listening at http://${host}:${port}`);
  });
}
