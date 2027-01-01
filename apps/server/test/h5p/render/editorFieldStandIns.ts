/**
 * Stand-ins for the unit tests of «Gå til feltet» (Go to the field; src/h5p/render/client/editorFields.js): H5P's
 * widgets and their controls as plain objects, the page's two callbacks with spies, and the script itself.
 *
 * Why: the test file reads one widget tree after another; what they are made of stands here, out of the way.
 * Spec: PROD-003, UD-006
 * Tests: apps/server/test/h5p/render/editorFieldsScript.test.ts
 */
import { vi } from 'vitest';
import { runClientScripts } from './clientScripts.js';

/** The parts of one of H5P's editor widgets the script reads. */
export interface Widget {
  field?: { readonly name: string };
  children?: Widget[];
  currentLibrary?: string;
  params?: { library?: string };
  loadLibrary?: () => void;
  $input?: unknown[];
  $group?: unknown[];
  hvliInteractionsOf?: { dnb?: unknown };
}

interface Page {
  fallback(): { focus(): void };
  notReached(): void;
}

interface FieldsScript {
  hvliStillBuilding(form: Widget | undefined, chain: Widget[]): boolean;
  hvliGoToField(formOf: () => Widget | undefined, path: string, page: Page): void;
}

/**
 * Runs the two page scripts and returns their functions.
 * WHY: the page loads ./editorFieldReveal.js before editorFields.js; both define page-level functions.
 */
export const script = () =>
  runClientScripts<FieldsScript>(['editorFieldReveal.js', 'editorFields.js'], { setTimeout });

/** A stand-in for an editor control; `shown` and `takes` say whether it is rendered and accepts focus. */
export const control = (shown = true, takes = true, inside: unknown[] = [], classes: string[] = []) => {
  const doc = { activeElement: null as unknown, querySelector: () => null };
  const element = {
    ownerDocument: doc,
    focus: vi.fn(() => void (takes && (doc.activeElement = element))),
    matches: () => true,
    checkVisibility: () => shown,
    contains: (other: unknown) => other === element,
    classList: { contains: (name: string) => classes.includes(name) },
    parentElement: { querySelector: (): unknown => null },
    querySelector: () => null,
    querySelectorAll: () => inside,
    closest: () => null,
  };
  return element;
};

/** The page callbacks, with spies. */
export const page = () => {
  const fallback = { focus: vi.fn() };
  return { fallback: () => fallback, notReached: vi.fn(), fallbackFocus: fallback.focus };
};
