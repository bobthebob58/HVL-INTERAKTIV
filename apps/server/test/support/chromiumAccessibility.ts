/**
 * chromiumAccessibility — what Chromium's own accessibility tree says about elements of H5P's editor frame: each
 * matching element's role, name, description and whether it is invalid, as a screen reader gets them.
 *
 * Why: Playwright's role queries model the accessibility tree themselves; the editor's repairs and links (D-164,
 *      D-165) are judged by what Chromium computes (UD-030, UD-013), so the tests read Chromium's tree over CDP.
 * Spec: UD-030, UD-013
 * Invariants:
 *   - Reads only: it resolves the tree's DOM nodes to test them against a selector and changes nothing in the page.
 *   - The editor's frame is the page's one frame: H5P writes it with `document.write`, so it has the page's address.
 * Collaborators: ./browser.ts (Chromium), the editor pages of ../../src/h5p/render/editorPage.ts.
 * Tests: apps/server/test/h5p/collapseButtonName.browser.int.test.ts,
 *   apps/server/test/h5p/editorErrorLinks.browser.int.test.ts
 */
import type { Page } from 'playwright-core';

/** One element as Chromium's accessibility tree exposes it. */
export interface ChromiumNode {
  /** The computed role, for example `button` or `textbox`. */
  role: string;
  /** The accessible name. */
  name: string;
  /** The accessible description, from `aria-describedby` among others. */
  description: string;
  /** Chromium's invalid state: `false`, or `true` when `aria-invalid` says so. */
  invalid: string;
}

/**
 * Reads Chromium's accessibility tree for the editor's frame and returns the nodes whose DOM element matches.
 *
 * @param page - A page that holds H5P's editor frame.
 * @param selector - A CSS selector the element must match, inside the frame.
 * @param roles - The roles to look at; the others are skipped without asking the page, which keeps the read short.
 * @returns The matching nodes, in the tree's order.
 * @throws Error when the page holds no frame (the editor page writes H5P's editor into one).
 */
export async function chromiumNodes(page: Page, selector: string, roles: string[]): Promise<ChromiumNode[]> {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { frameTree } = await cdp.send('Page.getFrameTree');
    const frameId = frameTree.childFrames?.[0]?.frame.id;
    if (!frameId) throw new Error('the editor page has no frame');
    await cdp.send('DOM.enable');
    const { nodes } = await cdp.send('Accessibility.getFullAXTree', { frameId });
    const found: ChromiumNode[] = [];
    for (const node of nodes) {
      if (node.ignored || node.backendDOMNodeId === undefined) continue;
      if (!roles.includes(String(node.role?.value ?? ''))) continue;
      const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node.backendDOMNodeId });
      const { result } = await cdp.send('Runtime.callFunctionOn', {
        objectId: object.objectId,
        functionDeclaration: 'function (selector) { return this.nodeType === 1 && this.matches(selector); }',
        arguments: [{ value: selector }],
        returnByValue: true,
      });
      if (result.value !== true) continue;
      const invalid = node.properties?.find((property) => property.name === 'invalid');
      found.push({
        role: String(node.role?.value ?? ''),
        name: String(node.name?.value ?? ''),
        description: String(node.description?.value ?? ''),
        invalid: String(invalid?.value.value ?? 'false'),
      });
    }
    return found;
  } finally {
    await cdp.detach();
  }
}
