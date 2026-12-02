/**
 * cli — starts the frontend preview: `npm run preview:web` (D-184). It loads the web app in development mode, starts
 * the preview on port 3000 (or `PREVIEW_PORT`) and prints the chooser's address.
 *
 * Why: NFR-008 gives a reviewer one command, run by the preview's dev container in Codespaces when it opens.
 * Spec: NFR-008
 * Invariants:
 *   - Refuses to start with `NODE_ENV=production`, before Next.js loads. Next.js sets that value itself when it loads
 *     a build (`--built`), so the preview is told how the command was started, not what the value has become (D-192).
 *   - A start that fails (a port in use, a missing build) prints its cause and exits 1.
 *   - The preview prints only the address and any problem in the studio's texts; Next.js's development server
 *     prints each page's path and status, which hold only sample data.
 *   - `--built` serves the web app's build (`npm run build` first) instead of the development server.
 * Collaborators: ./previewServer.mjs, ./webApp.mjs, .devcontainer/preview/devcontainer.json, package.json.
 * Tests: tools/web-preview/test/previewSafety.test.mjs (the refusal), the dev container (by hand).
 */
import { CHOOSER_PATH } from './chooserPage.mjs';
import { startPreview } from './previewServer.mjs';
import { loadPreviewWebApp } from './webApp.mjs';

if (process.env.NODE_ENV === 'production') {
  console.error('The web preview is a development tool and does not start with NODE_ENV=production.');
  process.exit(1);
}

const port = Number(process.env.PREVIEW_PORT ?? '3000');
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  console.error('PREVIEW_PORT must be a port number.');
  process.exit(1);
}

// WHY: read before Next.js loads; with `--built` it sets NODE_ENV=production for itself.
const startedAs = process.env.NODE_ENV ?? '';
let web;
let preview;
try {
  web = await loadPreviewWebApp({ dev: !process.argv.includes('--built') });
  preview = await startPreview({ port, pages: web, nodeEnv: startedAs });
} catch (error) {
  console.error(`The web preview did not start: ${error instanceof Error ? error.message : 'unknown cause'}`);
  process.exit(1);
}
console.log(`HVL Interaktiv – førehandsvising: http://localhost:${preview.port}${CHOOSER_PATH}`);
if (preview.studioProblems.length > 0) {
  console.log(
    `The studio texts in content/ have ${preview.studioProblems.length} problem(s); the chooser lists them.`,
  );
}

/** Stops the preview and the web app. */
const stop = async () => {
  await preview.close();
  await web.close();
  process.exit(0);
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
