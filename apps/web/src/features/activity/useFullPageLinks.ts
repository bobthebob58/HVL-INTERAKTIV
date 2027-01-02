/**
 * useFullPageLinks — makes the links of a page with an editor load the next page in full, instead of exchanging the
 * content of this one.
 *
 * Why: the browser asks before a document with unsaved work is left, and the editor's frame is where that work is
 *      (apps/server/src/h5p/render/client/editorUnsaved.js, D-248). Next.js's links exchange the page's content without
 *      leaving the document, so the frame would be taken away without a question. A full page load is one the browser
 *      asks about. It also keeps the other pages out of this document's history, so Back and Forward ask too.
 * Spec: UD-006, PROD-003, H5P-006
 * Invariants:
 *   - Only a plain click on a link to another page of this site changes; a link within the page, to a new tab, to a file or to
 *     another site is left to the browser, and so is a click with Ctrl, Cmd, Shift or Alt.
 *   - It holds on the whole page from the start, whether the editor is open yet or not: a page reached without a full
 *     load would stand in the history of the document that the editor is opened in later.
 *   - The links that lead to a page with an editor are plain links for the same reason (Back from it must leave the
 *     document): ../portal/WelcomeBand.tsx, ../studio/catalogue/PatternCatalogue.tsx.
 * Collaborators: ./ActivityView.tsx, ./NewActivityView.tsx, ../../components/SiteHeader.tsx and StudioNav.tsx (links
 *   outside the view, which is why the document listens).
 * Tests: apps/web/test/features/useFullPageLinks.test.tsx, apps/server/e2e/unsavedWork.e2e.test.ts
 */
'use client';

import { useEffect } from 'react';

/** Loads an address as the browser does. */
type Load = (href: string) => void;

const loadInFull: Load = (href) => window.location.assign(href);

/**
 * The address to load in full after a click.
 * @param event - The click.
 * @returns The address, or undefined when the browser or the page handles the click itself.
 */
function addressToLoad(event: MouseEvent): string | undefined {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return undefined;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || (link.target !== '' && link.target !== '_self') || link.hasAttribute('download'))
    return undefined;
  if (link.origin !== window.location.origin || link.pathname === window.location.pathname) return undefined;
  return link.href;
}

/**
 * Loads the pages behind this page's links in full, as long as the component is shown.
 * @param load - How an address is loaded; the browser's own navigation by default.
 */
export function useFullPageLinks(load: Load = loadInFull): void {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const href = addressToLoad(event);
      if (href === undefined) return;
      // WHY: a Next.js link leaves a click alone that is already handled; the capture phase comes before it.
      event.preventDefault();
      load(href);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [load]);
}
