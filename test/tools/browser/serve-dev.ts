// Serves the dev build to Firefox, whose extensions can't read a file:// address: its dev script, and the debug build
// that script loads. Only this machine can reach it, and only those two files.
// Run with `node test/tools/browser/serve-dev.ts` and leave it running while testing in Firefox. The files are read on
// each request, so `pnpm run build:dev` needs no restart.
import fs from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

import { debugFilename, devFilename, devServerPort } from '../../../build/metadata.ts';

const dist = path.resolve(import.meta.dirname, '../../../dist');
const devScript = devFilename('dev-firefox');
const served = [devScript, debugFilename];

createServer((request, response) => {
  const name = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1);

  if (!served.includes(name)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const body = fs.readFileSync(path.join(dist, name));
    response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
    response.end(body);
    console.log(`${new Date().toISOString()} ${request.url}`);
  } catch {
    response.writeHead(503).end('No dev build yet: run pnpm run build:dev');
  }
}).listen(devServerPort, '127.0.0.1', () => console.log(`Dev script: http://localhost:${devServerPort}/${devScript}`));
