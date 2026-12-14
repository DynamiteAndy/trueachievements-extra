// A browser for the checks in this folder, with nothing outside this machine in reach: every request is answered by the
// check or refused, and any that slips past it (a preconnect) goes to a proxy here that refuses it
import { createServer } from 'node:http';

import type { AddressInfo } from 'node:net';

import { chromium, type BrowserContext } from 'playwright-core';

interface Offline {
  context: BrowserContext;
  close: () => Promise<void>;
}

// The installed Chrome, unless given another Chromium's path
export const openOffline = async (browserPath?: string): Promise<Offline> => {
  const proxy = createServer((_request, response) => response.writeHead(403).end());
  proxy.on('connect', (_request, socket) => {
    socket.on('error', () => {});
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
  });
  await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));

  const browser = await chromium.launch(browserPath ? { executablePath: browserPath } : { channel: 'chrome' });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1200 },
    serviceWorkers: 'block',
    // Without the bypass, Chromium would let this machine's own addresses past the proxy
    proxy: { server: `http://127.0.0.1:${(proxy.address() as AddressInfo).port}`, bypass: '<-loopback>' }
  });

  return {
    context,
    close: async () => {
      await browser.close();
      proxy.closeAllConnections();
      proxy.close();
    }
  };
};
