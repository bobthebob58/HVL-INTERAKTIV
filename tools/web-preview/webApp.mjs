/**
 * webApp — loads the real web app (apps/web) for the preview with the server's own loader, in development mode by
 * default (D-184).
 *
 * Why: NFR-008 previews the same pages the server hosts, loaded the same way (apps/server/src/web/nextWebApp.ts). In
 *      development mode a change to a page's code shows after a reload. Next.js reads its settings from
 *      apps/web/next.config.mjs, unchanged; a custom server cannot hand it others, so the codespace's address for the
 *      live reload is handled in ./pageHandoff.mjs instead.
 * Spec: NFR-008
 * Invariants:
 *   - Telemetry is off before Next.js loads (the server's loader sets it): no request leaves for Next.js's vendor.
 *   - `dev: false` serves the build in apps/web/.next (`npm run build`), for the browser test.
 * Collaborators: ./cli.mjs, ./previewServer.mjs, apps/server/src/web/nextWebApp.ts.
 * Tests: tools/web-preview/test/webPreview.browser.int.test.mjs
 */
import { loadWebApp } from '../../apps/server/src/web/nextWebApp.ts';

/**
 * Loads and prepares the web app.
 * @param {{ dev?: boolean }} [options] - Development mode (default), or the build.
 * @returns {Promise<{ dev: boolean, handle: Function, upgrade: Function, close: () => Promise<void> }>} The app.
 */
export const loadPreviewWebApp = ({ dev = true } = {}) => loadWebApp(dev ? 'dev' : 'prod');
