// Server statis kecil untuk memainkan / memotret LENTERA SENJA secara lokal.
// Jalankan: node serve.ts   lalu buka alamat yang tercetak (port dari env PORT).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), 'game');
const port = Number(process.env.PORT || 8080);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/' || rel === '') rel = '/index.html';
    // Cegah keluar dari folder game/.
    const safe = normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const filePath = join(rootDir, safe);
    if (!filePath.startsWith(rootDir)) {
      res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Terlarang');
      return;
    }
    const body = await readFile(filePath);
    res.writeHead(200, {
      'content-type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Tidak ditemukan');
  }
});

server.listen(port, () => {
  console.log(`LENTERA SENJA melayani game/ di port ${port}`);
});
