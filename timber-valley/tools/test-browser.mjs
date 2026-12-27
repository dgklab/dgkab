import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { startServer } from './test-server.mjs';

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    const globalRoot = execSync('npm root -g').toString().trim();
    return createRequire(join(globalRoot, 'noop.js'))('playwright');
  }
}

export async function startBrowser({ root, webgl = true } = {}) {
  const { chromium } = await loadPlaywright();
  const args = webgl ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [];
  const browser = await chromium.launch({ args });
  const server = await startServer(root);
  return { browser, server };
}

// Several worlds can be compiling shaders at once on the same software renderer.
// Check readiness independently of the frame rate, as soon as the world exists.
export async function openWorld(page, url) {
  const response = await page.goto(url, { timeout: 90000 });
  if (!response?.ok()) throw new Error(`Could not load ${url} (HTTP ${response?.status()})`);
  await page.waitForFunction(() => window.__timberValley?.world, null, { polling: 100, timeout: 90000 });
}
