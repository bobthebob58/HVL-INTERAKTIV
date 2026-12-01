/**
 * darkTokens — the dark forms of the colour tokens (D-176): resolves them, checks them, and writes
 * dist/tokens-dark.css, which only the web app loads.
 *
 * Why: the web app follows the device's dark mode with dark colours from the tokens, not inverted ones, so every dark
 *      pairing can be contrast-tested like the light ones (UD-001). H5P's frames load tokens.css only and stay light.
 * Spec: UD-001, UD-004, UD-012
 * Invariants:
 *   - A colour token's `dark` is `{ value: "#RRGGBB" }` or `{ ref: "<colour token>" }` (resolved in dark mode), with
 *     `hvlName` naming its source. A token without `dark` keeps its value; one with a `ref` follows its target.
 *   - The dark forms apply on the screen only and never under forced colours (`UD-012`), so print stays light and
 *     the forced-colours overrides in tokens.css keep winning.
 *   - Pure and deterministic, lower-case hex, as tokenCss.mjs writes.
 * Collaborators: ./tokenModel.mjs, ./tokenCss.mjs (generateAll), ../tokens.json, apps/web/src/app/globals.css.
 * Tests: packages/design-tokens/test/darkTokens.test.ts, apps/web/test/styles/darkMode.test.ts
 */
import { srgbMix } from './contrast.mjs';
import { colourHex } from './tokenModel.mjs';

const HEX = /^#[0-9A-Fa-f]{6}$/;

/** The media query under which the dark forms apply. */
export const DARK_QUERY = '@media screen and (prefers-color-scheme: dark) and (forced-colors: none)';

/**
 * Resolves a colour token's dark form to a hex value.
 * @param {object} tokens - Parsed tokens.json.
 * @param {string} name - Colour name, e.g. `surface`.
 * @param {Set<string>} [seen] - Names already followed (a loop throws).
 * @returns {string} `#RRGGBB`.
 * @throws {Error} For an unknown token, a loop, a malformed form or one that does not name its source.
 */
export function darkHex(tokens, name, seen = new Set()) {
  const token = tokens.color?.[name];
  if (!token) throw new Error(`unknown colour token: ${name}`);
  if (seen.has(name)) throw new Error(`circular dark colour ref at: ${name}`);
  seen.add(name);
  const dark = token.dark;
  if (dark === undefined)
    return token.ref === undefined ? colourHex(tokens, name) : darkHex(tokens, token.ref, seen);
  if (!dark.hvlName) throw new Error(`the dark form of ${name} does not name its source (hvlName)`);
  if (dark.ref !== undefined) return darkHex(tokens, dark.ref, seen);
  if (!HEX.test(dark.value ?? '')) throw new Error(`dark form of ${name} is not #RRGGBB: ${dark.value}`);
  return dark.value;
}

/**
 * One side of a dark pairing: a colour token, or `{ "mix": [token, percent, token] }` of two dark forms.
 * @param {object} tokens - Parsed tokens.json.
 * @param {string | {mix: [string, number, string]}} side - The `fg` or `bg` of a pairing.
 * @returns {string} `#RRGGBB` in dark mode.
 */
export function darkPairingHex(tokens, side) {
  if (typeof side === 'string') return darkHex(tokens, side);
  const [a, percent, b] = side.mix;
  return srgbMix(darkHex(tokens, a), percent, darkHex(tokens, b));
}

/**
 * The custom properties dark mode sets: one per colour token with a dark form of its own.
 * @param {object} tokens - Parsed tokens.json.
 * @returns {{name: string, value: string}[]} E.g. `--hvl-surface: #1a2226`; a dark ref becomes `var(--hvl-<ref>)`.
 * @throws {Error} When a dark form is malformed.
 */
export function darkProperties(tokens) {
  return Object.entries(tokens.color)
    .filter(([, token]) => token.dark !== undefined)
    .map(([name, token]) => {
      darkHex(tokens, name);
      const value =
        token.dark.ref === undefined ? token.dark.value.toLowerCase() : `var(--hvl-${token.dark.ref})`;
      return { name: `--hvl-${name}`, value };
    });
}

/**
 * The text of dist/tokens-dark.css: both schemes on the root, light for print, and the dark forms for the screen.
 * @param {object} tokens - Parsed tokens.json.
 * @param {(name: string, what: string) => string} header - The generated-file header of tokenCss.mjs.
 * @returns {string} The file's text.
 */
export function tokensDarkCss(tokens, header) {
  const declarations = darkProperties(tokens).map(({ name, value }) => `    ${name}: ${value};`);
  return [
    header(
      'tokens-dark',
      "The dark forms of the colour tokens for the web app only (D-176): `@import '…/tokens-dark.css';` after the theme.",
    ),
    '',
    ':root {',
    '  color-scheme: light dark;',
    '}',
    '',
    '@media print {',
    '  :root {',
    '    color-scheme: light;',
    '  }',
    '}',
    '',
    `${DARK_QUERY} {`,
    '  :root {',
    ...declarations,
    '  }',
    '}',
    '',
  ].join('\n');
}
