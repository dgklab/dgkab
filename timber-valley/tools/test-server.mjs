import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.md': 'text/plain',
};

export async function startServer(root = fileURLToPath(new URL('../', import.meta.url))) {
  const server = createServer(async (req, res) => {
    try {
      // Resolve directory URLs before join() converts slashes to Windows separators.
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path.includes('\\') || path.split('/').includes('..')) {
        res.writeHead(400).end();
        return;
      }
      const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, 'localhost');
  await once(server, 'listening');
  return server;
}
