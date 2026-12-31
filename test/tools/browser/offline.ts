// A browser for the checks in this folder, with nothing outside this machine in reach: every request is answered by the
// check or refused, and any that slips past it (a preconnect) goes to a proxy here that refuses it
import { createServer } from 'node:http';

import type { AddressInfo } from 'node:net';

import { chromium, type BrowserContext } from 'playwright-core';

interface Offline {
  context: BrowserContext;
  // What got past the check and was refused by the proxy, by host
  escaped: Set<string>;
  close: () => Promise<void>;
}

// The installed Chrome, unless given another Chromium's path. Shown in a window only when asked
export const openOffline = async (browserPath?: string, headless = true): Promise<Offline> => {
  const escaped = new Set<string>();
  const proxy = createServer((request, response) => {
    escaped.add(request.headers.host ?? 'unknown host');
    response.writeHead(403).end();
  });
  proxy.on('connect', (request, socket) => {
    escaped.add(request.url ?? 'unknown host');
    socket.on('error', () => {});
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  });
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));

  const browser = await chromium.launch({
    headless,
    ...(browserPath ? { executablePath: browserPath } : { channel: 'chrome' })
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1200 },
    serviceWorkers: 'block',
    // Without the bypass, Chromium would let this machine's own addresses past the proxy
    proxy: { server: `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`, bypass: '<-loopback>' }
  });

  return {
    context,
    escaped,
    close: async () => {
      await browser.close();
      proxy.closeAllConnections();
      proxy.close();
    }
  };
};
