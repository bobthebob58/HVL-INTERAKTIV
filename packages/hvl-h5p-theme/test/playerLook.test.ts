/**
 * Tests the player's warmer look on a phone (D-183): answer options are rows at least 3 rem (48 px) high with a
 * rounded border; H5P's buttons, old and new, are at least 3 rem high and pill-shaped; and Question Set's progress
 * dots are larger, the current one with a thicker ring, so a learner tells answered, current and open apart by shape
 * as well as colour. Every value comes from the design tokens. Course Presentation's scaled slides and every
 * navigation button keep H5P's own sizes, since their bars are sized for 24 px controls. These tests read the rules;
 * apps/server/a11y/axeWarmLook.a11y.test.ts measures that they win in the browser.
 *
 * Spec: UD-005, UD-003, UD-001
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const CSS = ['../src/hvl-h5p-theme.css', '../src/hvl-h5p-targets.css'].map(read).join('\n');
const TOKENS = read('../../design-tokens/dist/tokens.css');

/** The declarations of every rule whose selector list includes this selector, joined. */
const declarationsFor = (selector: string): string =>
  [...CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, prelude]) =>
      (prelude ?? '')
        .split(',')
        .map((part) => part.trim())
        .some((part) => part.endsWith(selector)),
    )
    .map(([, , body]) => body ?? '')
    .join(';');

describe('[UD-005] the player on a phone', () => {
  it('[UD-005] an answer option is a row at least 3 rem high with a rounded border from the tokens', () => {
    // Act
    const answer = declarationsFor(
      '.h5p-multichoice:not(.h5p-course-presentation *) .h5p-answer .h5p-alternative-container',
    );
    // Assert
    expect(answer).toMatch(/min-height:\s*3rem/);
    expect(answer).toMatch(/border-radius:\s*var\(--hvl-radius-card\)/);
  });

  it.each([
    'button.h5p-joubelui-button:not(.h5p-course-presentation *)',
    'button.h5p-theme-button:not(.h5p-theme-nav-button):not(.h5p-course-presentation *)',
  ])('[UD-005] %s is at least 3 rem high and pill-shaped', (selector) => {
    // Act
    const button = declarationsFor(selector);
    // Assert
    expect(button).toMatch(/min-height:\s*3rem/);
    expect(button).toMatch(/border-radius:\s*var\(--hvl-radius-pill\)/);
  });

  it('[UD-005] a button H5P shows as its icon alone is a 3 rem circle, not a capsule (D-191)', () => {
    // Act
    const icon = declarationsFor('button.h5p-joubelui-button.truncated:not(.h5p-course-presentation *)');
    // Assert
    expect(icon).toMatch(/width:\s*3rem/);
    expect(icon).toMatch(/height:\s*3rem/);
    expect(icon).toMatch(/padding:\s*0\b/);
    expect(icon).toMatch(/border-radius:\s*var\(--hvl-radius-pill\)/);
  });

  it('[UD-003] Question Set’s progress dots are larger, and the current one has a thicker ring', () => {
    // Act
    const dot = declarationsFor('.h5p-progress-dot');
    const current = declarationsFor('.h5p-progress-dot.current::before');
    // Assert
    expect(dot).toMatch(/width:\s*1rem/);
    expect(dot).toMatch(/height:\s*1rem/);
    expect(current).toMatch(/border-width:\s*3px/);
  });

  it('[UD-001] the radius tokens the player uses exist', () => {
    // Assert
    expect(TOKENS).toContain('--hvl-radius-card:');
    expect(TOKENS).toContain('--hvl-radius-pill:');
  });
});
