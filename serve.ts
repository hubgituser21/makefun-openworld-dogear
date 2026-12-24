// Serves game/ on http://localhost:8080 so DOGEAR can be played without a build step: `node serve.ts`.
// `--port 9000` picks another port. Only files inside game/ are ever sent.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const flag = process.argv.indexOf('--port');
const port = flag > 0 ? Number(process.argv[flag + 1]) : 8080;
const kinds: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function fileFor(address: string): string | null {
  let wanted: string;
  try {
    wanted = decodeURIComponent(new URL(address, 'http://localhost').pathname);
  } catch {
    return null;
  }
  const path = resolve(home, `.${wanted.endsWith('/') ? `${wanted}index.html` : wanted}`);
  if (!path.startsWith(home + sep)) return null;
  try {
    return statSync(path).isFile() ? path : null;
  } catch {
    return null;
  }
}

createServer((request, response) => {
  const path = fileFor(request.url ?? '/');
  if (path === null) {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('not on this map');
    return;
  }
  response.writeHead(200, { 'content-type': kinds[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(path).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`DOGEAR is on http://localhost:${port}`));
