/**
 * restrictedSyntax — the import, syntax and browser-storage bans that eslint.config.mjs applies to parts of the
 * repository.
 *
 * Why: these bans carry fixed rules of the service (one permission system, a pure validator, colours only from
 *      the design tokens, no capitals or justified body text, no browser storage in the web app), so they live in
 *      one module with a header that says what each one guards. The ESLint configuration only decides which files
 *      get which ban.
 * Spec: UD-001, UD-002, H5P-006, DATA-006, NFR-004
 * Invariants:
 *   - `COLOUR_LITERAL` matches a hex colour after the start of a string, white space, `:`, `,`, `(`, `=`, a quote,
 *     `[` (a Tailwind arbitrary value such as `text-[#ff9e1b]`) or `_` (a space inside one, as in
 *     `shadow-[0_0_0_3px_#ff9e1b]`), and every CSS colour function. The colour ends where no letter or digit
 *     follows, so one before `_` counts too (`#fff_0%`). A selector such as `#main` or an anchor such as
 *     `#section_2` does not match, since its letters are not a hex number of three, four, six or eight digits.
 *     An anchor whose name starts with such a number and then `_` (`#add_item`) is refused; write it with `-`.
 *   - `CASING_BANS` matches the class `uppercase` or `text-justify` alone, behind variants (`md:uppercase`) or with
 *     the important mark on either side (`!uppercase`, `uppercase!`), and the arbitrary properties
 *     `[text-transform:uppercase` and `[text-align:justify` in any letter case and whatever follows the value
 *     (`!important`, `justify-all`); a longer name such as `justify-between`, `text-justify-none` or `toUppercase`
 *     passes.
 *   - Every message names the requirement or decision it enforces.
 * Collaborators: eslint.config.mjs (imports every export), packages/design-tokens (the one place for colours),
 *   stylelint.config.mjs (the same colour and typography rules for CSS).
 * Tests: packages/design-tokens/test/styleRules.test.ts, packages/design-tokens/test/tailwindClassForms.test.ts
 */

/** H5P-006, D-035, D-036: imports the server never uses. */
export const SERVER_IMPORT_BANS = {
  paths: [
    {
      name: '@lumieducation/h5p-server',
      importNames: ['LaissezFairePermissionSystem'],
      message: 'Use HvlPermissionSystem (H5P-006).',
    },
    {
      name: 'ltijs',
      importNames: ['RedisCacheManager', 'ExpressHttpHandler', 'MongoLegacyDatabaseManager'],
      message: 'D-050: ltijs runs on our router, our node-redis cache and PrismaLtiDatabaseManager.',
    },
  ],
  patterns: [
    {
      group: ['@lumieducation/h5p-express', '@lumieducation/h5p-express/*'],
      message: 'Removed by D-035; the routes live in apps/server/src/http.',
    },
  ],
};

/** D-073, UD-020: modules that do I/O, which the pure validator under src/validation never imports. */
export const VALIDATOR_IO_BANS = [
  {
    group: [
      'fs',
      'fs/*',
      'node:fs',
      'node:fs/*',
      'http',
      'https',
      'net',
      'dns',
      'child_process',
      'worker_threads',
    ],
    message: 'D-073: the validator is pure; read files and services outside src/validation.',
  },
  {
    group: ['node:http', 'node:https', 'node:net', 'node:dns', 'node:child_process', 'node:worker_threads'],
    message: 'D-073: the validator is pure; read files and services outside src/validation.',
  },
  {
    group: ['**/infra/*', '@prisma/*', 'redis', '@aws-sdk/*', 'express', 'ltijs', 'yaml'],
    message: 'D-073: the validator is pure; configuration is passed in as `context`.',
  },
];

/** H5P-006: Lumi's allow-everything permission system is never named in the server. */
export const LAISSEZ_FAIRE = {
  selector: "Identifier[name='LaissezFairePermissionSystem']",
  message: 'Use HvlPermissionSystem (H5P-006).',
};

// UD-001: a hex value after a quote or `=` (HTML and SVG attributes in markup strings), `[` (a Tailwind arbitrary
// value) or `_` (Tailwind's stand-in for a space inside an arbitrary value) counts too, and so do the CSS colour
// functions Stylelint bans; named colours are left to Stylelint (too many words collide with them).
// WHY: the value ends where no letter or digit follows, so `#fff_0%` counts although `_` is a word character.
const COLOUR_LITERAL =
  '/(?:^|[\\s:,(="\\x27\\[_])#(?:[0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})(?![0-9A-Za-z])|\\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\\(/';
const COLOUR_LITERAL_MESSAGE = 'UD-001: use a design token, not a colour literal.';

/** UD-001, D-072: colours come only from packages/design-tokens; no colour literal and no style attribute. */
export const COLOUR_BANS = [
  { selector: `Literal[value=${COLOUR_LITERAL}]`, message: COLOUR_LITERAL_MESSAGE },
  { selector: `TemplateElement[value.raw=${COLOUR_LITERAL}]`, message: COLOUR_LITERAL_MESSAGE },
  {
    selector: "JSXAttribute[name.name='style']",
    message: 'D-072: style with token classes, never the style attribute (it also breaks the nonce policy).',
  },
];

// UD-002: the Tailwind classes that set ALL CAPS or justified text, matched as a whole class in a class list: the
// class may follow a variant's `:` or the important mark `!`, may end in `!`, or be written as an arbitrary property.
// WHY: CSS reads a keyword in any letter case and Tailwind passes an arbitrary property through as written, so that
// form is matched in any case and whatever follows the value (`!important`, `justify-all`).
const CASING_CLASS =
  '/(?:^|[\\s:!])(?:uppercase|text-justify)!?(?:\\s|$)|\\[text-(?:transform:[Uu][Pp][Pp][Ee][Rr][Cc][Aa][Ss][Ee]|align:[Jj][Uu][Ss][Tt][Ii][Ff][Yy])/';
const CASING_MESSAGE = 'UD-002: body text is never in capitals (uppercase) or justified (text-justify).';

/** UD-002: no class that turns text into capitals or justifies it, in a string or a template. */
export const CASING_BANS = [
  { selector: `Literal[value=${CASING_CLASS}]`, message: CASING_MESSAGE },
  { selector: `TemplateElement[value.raw=${CASING_CLASS}]`, message: CASING_MESSAGE },
];

/** DATA-006, D-201: the browser storage the web app never reads or writes by its global name. */
export const WEB_STORAGE_GLOBALS = [
  { name: 'localStorage', message: 'DATA-006: no browser storage in the web app (D-201).' },
  { name: 'sessionStorage', message: 'DATA-006: no browser storage in the web app (D-201).' },
];

/** DATA-006, D-201: the same storage reached through `window`, and the page's cookies. */
export const WEB_STORAGE_PROPERTIES = [
  {
    object: 'window',
    property: 'localStorage',
    message: 'DATA-006: no browser storage in the web app.',
  },
  {
    object: 'window',
    property: 'sessionStorage',
    message: 'DATA-006: no browser storage in the web app.',
  },
  { object: 'document', property: 'cookie', message: 'DATA-006: no cookies of the web app’s own.' },
];
