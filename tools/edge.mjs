// Drives a headless Microsoft Edge over its debugging port, on the NVIDIA card, and always cleans up:
// the browser this file starts, its children and its temporary profile are gone when `close` returns.
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, mkdtempSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const game = resolve(process.env.DOGEAR_GAME ?? fileURLToPath(new URL('../game', import.meta.url)));
const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

function serveGame() {
  return new Promise((ready) => {
    const server = createServer((request, response) => {
      const path = resolve(game, `.${new URL(request.url, 'http://x').pathname.replace(/\/$/, '/index.html')}`);
      try {
        if (!path.startsWith(game + sep) || !statSync(path).isFile()) throw new Error('missing');
        response.writeHead(200, { 'content-type': kinds[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
        createReadStream(path).pipe(response);
      } catch {
        response.writeHead(404).end();
      }
    }).listen(0, '127.0.0.1', () => ready(server));
  });
}

export async function openEdge({ width = 1280, height = 800 } = {}) {
  const server = await serveGame();
  const profile = mkdtempSync(join(tmpdir(), 'dogear-edge-'));
  const edge = spawn(EDGE, [
    '--headless=new', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--hide-scrollbars',
    `--window-size=${width},${height}`, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  const close = () => {
    spawnSync('taskkill', ['/PID', String(edge.pid), '/T', '/F'], { stdio: 'ignore' });
    server.close();
    server.closeAllConnections?.();
    for (let i = 0; i < 20; i += 1) {
      try {
        rmSync(profile, { recursive: true, force: true });
        break;
      } catch {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 150);
      }
    }
  };
  try {
    const address = await new Promise((found, failed) => {
      let text = '';
      edge.stderr.on('data', (chunk) => {
        text += chunk;
        const match = /DevTools listening on (ws:\/\/\S+)/.exec(text);
        if (match) found(match[1]);
      });
      edge.on('exit', () => failed(new Error(`Edge stopped: ${text.slice(0, 400)}`)));
    });
    const port = new URL(address).port;
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const socket = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, bad) => { socket.onopen = ok; socket.onerror = bad; });
    const waiting = new Map();
    const problems = [];
    let id = 0;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const [ok, bad] = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) bad(new Error(message.error.message));
        else ok(message.result);
      } else if (message.method === 'Runtime.exceptionThrown') problems.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
      else if (message.method === 'Runtime.consoleAPICalled' && /error|warning/.test(message.params.type)) problems.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
    };
    const send = (method, params = {}) => new Promise((ok, bad) => {
      id += 1;
      waiting.set(id, [ok, bad]);
      socket.send(JSON.stringify({ id, method, params }));
    });
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const run = async (expression) => {
      const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    return {
      send, run, problems, close,
      home: `http://127.0.0.1:${server.address().port}/`,
      async visit(query = '') {
        problems.length = 0;
        await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${query}` });
        for (let i = 0; i < 600; i += 1) {
          await new Promise((r) => setTimeout(r, 100));
          if (problems.length > 0) break;
          if (await run('document.documentElement?.dataset?.ready === "yes"').catch(() => false)) return true;
        }
        throw new Error(`page never got ready: ${problems.join('\n') || 'no message'}`);
      },
      card: () => run(`(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e.UNMASKED_RENDERER_WEBGL); })()`),
      async picture(quality = 85) {
        const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality });
        return Buffer.from(data, 'base64');
      },
    };
  } catch (error) {
    close();
    throw error;
  }
}
