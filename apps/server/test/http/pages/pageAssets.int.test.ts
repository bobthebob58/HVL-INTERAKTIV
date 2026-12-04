/**
 * Integration tests for the server pages' stylesheet route: the files are served with nosniff, nothing else is, and
 * the stylesheets (the pages', the header's, the editor's save choice dialog's and the picker's «Lag ny aktivitet»
 * box's) use design tokens only.
 *
 * Spec: UD-001, LTI-003, PROD-013, UD-007, LTI-005
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  DEEP_LINK_CREATE_STYLESHEET,
  EDITOR_SAVE_CHOICE_STYLESHEET,
  pageAssetRoutes,
  SERVER_CHROME_STYLESHEET,
  SERVER_PAGES_STYLESHEET,
} from '../../../src/http/pages/pageAssetRoutes.js';

const app = express().use(pageAssetRoutes());
const sheet = (file: string) =>
  readFileSync(fileURLToPath(new URL(`../../../src/http/pages/assets/${file}`, import.meta.url)), 'utf8');

describe('[UD-001] server pages stylesheet', () => {
  it('[UD-001] is served as CSS with nosniff, as are the header, save choice and picker box stylesheets', async () => {
    // Arrange
    const sheets = [
      SERVER_PAGES_STYLESHEET,
      SERVER_CHROME_STYLESHEET,
      EDITOR_SAVE_CHOICE_STYLESHEET,
      DEEP_LINK_CREATE_STYLESHEET,
    ];
    // Act and assert
    for (const path of sheets) {
      const res = await request(app).get(path);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/^text\/css/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    }
  });

  it('[LTI-003] serves no other file, directory listing or dotfile', async () => {
    for (const path of ['/static/pages/', '/static/pages/.env', '/static/pages/../pageAssetRoutes.ts']) {
      expect((await request(app).get(path)).status).toBeGreaterThanOrEqual(400);
    }
  });

  it('[UD-001] names colours only through design tokens', () => {
    for (const file of [
      'serverPages.css',
      'serverChrome.css',
      'editorSaveChoice.css',
      'deepLinkCreate.css',
    ]) {
      const css = sheet(file);
      expect(css, file).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
      expect(css, file).toContain('var(--hvl-primary-dark)');
    }
  });

  it('[UD-007] hides the «opens in a new tab» words in the stylesheet every page loads, not only the header’s', () => {
    // WHY: a new-tab link outside the header (the picker's «Lag ny aktivitet», D-201) needs the class too.
    expect(sheet('serverPages.css')).toContain('.hvl-visually-hidden {');
    expect(sheet('serverChrome.css')).not.toContain('.hvl-visually-hidden');
  });
});
