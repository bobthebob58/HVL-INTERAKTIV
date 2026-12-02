/**
 * devOrigins — the one outside address allowed to use Next.js's live reload in the preview (D-184): a codespace's own
 * forwarded address for the preview's port, and none elsewhere.
 *
 * Why: Next.js 16's development server refuses its live-reload requests from any address but its own, and a
 *      codespace opened in the browser reaches the preview through `https://<codespace>-<port>.<forwarding domain>`.
 *      Naming exactly that address keeps the refusal for every other site (NFR-008). ./pageHandoff.mjs tells Next.js
 *      that a request from it comes from `localhost`, since a custom server cannot set `allowedDevOrigins`.
 * Spec: NFR-008
 * Invariants:
 *   - Only GitHub's own variables `CODESPACE_NAME` and `GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN` name the address,
 *     and only when both are plain host-name parts; otherwise the list is empty.
 *   - Never a wildcard.
 * Collaborators: ./previewServer.mjs, ./pageHandoff.mjs, .devcontainer/preview/devcontainer.json.
 * Tests: tools/web-preview/test/previewSafety.test.mjs, tools/web-preview/test/serverParity.test.mjs
 */

const HOST_LABELS = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/i;
const DOMAIN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;

/**
 * The live-reload origins Next.js may accept.
 * @param {Record<string, string | undefined>} env - The process environment.
 * @param {number} port - The preview's port.
 * @returns {string[]} The codespace's forwarded host for the port, or nothing outside a codespace.
 */
export function allowedDevOrigins(env, port) {
  const name = env.CODESPACE_NAME ?? '';
  const domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN ?? '';
  if (!HOST_LABELS.test(name) || !DOMAIN.test(domain) || !Number.isInteger(port)) return [];
  return [`${name}-${port}.${domain}`.toLowerCase()];
}
