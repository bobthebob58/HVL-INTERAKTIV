# packages/design-tokens

## Purpose

The single source of colour and typography for HVL Interaktiv (`UD-001`, D-072). `tokens.json` holds HVL's palette
(D-017), the typefaces (D-018), the focus ring (D-007), target size, spacing, the forced-colours overrides and the
mapping onto H5P Core 1.28's Daylight theme. A plain-Node generator writes three committed CSS files from it, and the
contrast test recomputes every foreground/background pairing the product uses on every run. No colour value may be
written anywhere else (Stylelint and ESLint enforce it).

## How to run

```bash
npm run tokens:build          # rewrite dist/ and the web app's site icon after editing tokens.json
npm run tokens:check          # CI: fails when dist/ or the site icon differs from what tokens.json gives
npx vitest run packages/design-tokens   # contrast, generator, Tailwind and lint-rule tests
npm run lint:css              # Stylelint over the repository (stylelint.config.mjs)
```

Use the tokens from the web app (Tailwind v4, `apps/web`):

```css
@import 'tailwindcss';
@import '@hvl-interaktiv/design-tokens/tailwind-theme.css'; /* also brings tokens.css */
```

The web app then imports `@hvl-interaktiv/design-tokens/tokens-dark.css`, so it follows the device's dark mode (D-176);
H5P's frames never load it and stay light. Plain CSS can import `@hvl-interaktiv/design-tokens/tokens.css` alone. Inside H5P, the server serves `tokens.css` and
`h5p-daylight.css` under `/h5p/theme/` (`apps/server/src/h5p/h5pAssets.ts`).

## Folder structure

| Path | What it holds |
|---|---|
| `tokens.json` | Every token, the forced-colours overrides, the Daylight mapping and the declared pairings with their measured ratios |
| `scripts/buildTokens.mjs` | The command line: build, or `--check` for drift |
| `scripts/siteIcon.mjs`, `scripts/buildSiteIcon.mjs` | The web app's browser-tab icon, drawn from `primary-dark` and `surface`: writes `apps/web/src/app/icon.svg` and `favicon.ico`, or `--check` for drift (D-151) |
| `scripts/tokenModel.mjs` | Reads and validates tokens.json; flattens it into `--hvl-*` custom properties |
| `scripts/darkTokens.mjs` | Resolves and checks each colour's dark form and writes `dist/tokens-dark.css` (D-176) |
| `scripts/tokenCss.mjs` | Writes the text of the three generated files |
| `scripts/contrast.mjs` | WCAG 2.x relative luminance and contrast ratio |
| `dist/tokens.css` | Generated: the custom properties on `:root`, with system colours under `forced-colors: active` |
| `dist/tailwind-theme.css` | Generated: Tailwind v4 `@theme` without Tailwind's palette and fonts, `hvl-*` aliases |
| `dist/h5p-daylight.css` | Generated: H5P Daylight's `--h5p-theme-*` variables pointed at the tokens |
| `dist/tokens-dark.css` | Generated: the dark forms (D-176) for the web app only: `color-scheme: light dark`, light for print, and the `--hvl-*` colours under `screen and (prefers-color-scheme: dark) and (forced-colors: none)` |
| `test/` | Contrast (`UD-001`), generator, Tailwind theme and Stylelint/ESLint rule tests |
| `.gitignore` | Re-includes `dist/` (the root ignores every `dist/`) |

## Key flows

```mermaid
sequenceDiagram
  participant Dev as Developer or HVL
  participant JSON as tokens.json
  participant Gen as buildTokens.mjs
  participant Dist as dist/*.css
  participant Web as apps/web (Tailwind v4)
  participant H5P as H5P documents (/h5p/theme/)
  participant CI as CI
  Dev->>JSON: change a value (e.g. HVL confirms a colour, Q2)
  Dev->>Gen: npm run tokens:build
  Gen->>JSON: read and validate (refs, system colours, Daylight targets)
  Gen->>Dist: write tokens.css, tailwind-theme.css, h5p-daylight.css
  Web->>Dist: @import tailwind-theme.css (classes such as bg-hvl-surface)
  H5P->>Dist: load tokens.css and h5p-daylight.css after Core's styles
  CI->>Gen: npm run tokens:check (fails on drift)
  CI->>JSON: contrast.test.ts recomputes every pairing (fails below 4.5 : 1 or 3 : 1)
```

## Configuration

None at run time. Values live in `tokens.json`; see the [server's .env.example](../../apps/server/.env.example)
for the server's settings. The token values are HVL's 2017 Profilmanual as transcribed in
[docs/reference/hvl-visual-identity.md](../../docs/reference/hvl-visual-identity.md); HVL must still confirm them (Q2).

### Tokens

Colour classes exist for every colour token with any Tailwind colour utility (`bg-`, `text-`, `border-`, `outline-`,
`ring-`, `fill-`, `stroke-`, …), written below as `*-hvl-<name>`. Tailwind's own palette (`bg-red-500`,
`text-white`, …) is removed.

| Custom property | Value | Tailwind | What it is for |
|---|---|---|---|
| `--hvl-primary-dark` | `#004357` (Mørk blå 2) | `*-hvl-primary-dark` | Headings, navigation, primary buttons (white text), links |
| `--hvl-accent` | `#008AAF` (Mørk blå 1) | `*-hvl-accent` | Non-text UI only: progress bars, selected-tab underline, input borders, chart marks. Never body text |
| `--hvl-brand-sea-green` | `#00AFBA` (Sjøgrønn) | `*-hvl-brand-sea-green` | Decoration on light surfaces (heading lines, an edge); non-text accents on primary-dark; a fill only behind `ink-on-signal` text |
| `--hvl-brand-orange` | `#EB6851` (Oransje) | `*-hvl-brand-orange` | A fill behind `ink-on-signal` text (badges, tags, a phase tile's head) and decoration. Never a state or focus indicator |
| `--hvl-brand-blue-grey` | `#C9D5DA` (Blågrå lys) | `*-hvl-brand-blue-grey` | Decoration on the Mørk blå 2 welcome band only, in both modes (D-183) |
| `--hvl-signal-light-blue` | `#64D0DF` (Lys blå) | `*-hvl-signal-light-blue` | A fill behind `ink-on-signal` text (a type or phase tag, a phase tile's head) and a card's band, as decoration beside the written type. Never text, never the only sign of anything on a light surface (D-199) |
| `--hvl-signal-yellow` | `#F9DE45` (Gul) | `*-hvl-signal-yellow` | A fill behind `ink-on-signal` text (a type or phase tag, a phase tile's head) and a card's band, as decoration beside the written type. Never text, never the only sign of anything on a light surface (D-199) |
| `--hvl-signal-green` | `#96DE99` (Grønn) | `*-hvl-signal-green` | A fill behind `ink-on-signal` text (a type or phase tag, a phase tile's head) and a card's band, as decoration beside the written type. Never text, never the only sign of anything on a light surface (D-199) |
| `--hvl-band` | `#C9D5DA` (Blågrå lys) | `*-hvl-band` | Section bands, table headers, secondary buttons, decorative strokes |
| `--hvl-ink` | `#111111` (neutral) | `*-hvl-ink` | Body text; hover and active fill of primary buttons |
| `--hvl-ink-on-signal` | `#111111` (neutral) | `*-hvl-ink-on-signal` | Text on a signal fill (Lys blå, Gul, Grønn, Oransje, Sjøgrønn), near-black in both modes (D-199) |
| `--hvl-ink-muted` | `#4A5560` (neutral) | `*-hvl-ink-muted` | Secondary text, text-input borders |
| `--hvl-surface` | `#FFFFFF` (Hvit) | `*-hvl-surface` | Cards, H5P content background, text on dark fills |
| `--hvl-surface-alt` | `#F4F6F7` (neutral) | `*-hvl-surface-alt` | Page background, light panels, hover fills |
| `--hvl-feedback-correct-fg` | `#0F5132` | `*-hvl-feedback-correct-fg` | Correct-answer text |
| `--hvl-feedback-correct-bg` | `#D1E7DD` | `*-hvl-feedback-correct-bg` | Correct-answer background |
| `--hvl-feedback-correct-border` | `#198754` | `*-hvl-feedback-correct-border` | 4 px left border of a correct answer (decorative) |
| `--hvl-feedback-incorrect-fg` | `#6D2439` (Mørk rød) | `*-hvl-feedback-incorrect-fg` | Incorrect-answer text |
| `--hvl-feedback-incorrect-bg` | `#F8D7DA` | `*-hvl-feedback-incorrect-bg` | Incorrect-answer background |
| `--hvl-feedback-incorrect-border` | `#DC3545` | `*-hvl-feedback-incorrect-border` | 4 px left border of an incorrect answer (decorative) |
| `--hvl-feedback-info-fg` | `var(--hvl-primary-dark)` | `*-hvl-feedback-info-fg` | Hint and notice text |
| `--hvl-feedback-info-bg` | `#CFF4FC` | `*-hvl-feedback-info-bg` | Hint and notice background |
| `--hvl-focus-outer` | `var(--hvl-primary-dark)`; `Highlight` in forced colours | `*-hvl-focus-outer` | Outer ring of the two-tone focus indicator |
| `--hvl-focus-inner` | `var(--hvl-surface)`; `Canvas` in forced colours | `*-hvl-focus-inner` | Inner ring of the two-tone focus indicator |
| `--hvl-header-bg` | `var(--hvl-primary-dark)` | `*-hvl-header-bg` | Site header background: Mørk blå 2 in both modes (D-176) |
| `--hvl-header-text` | `var(--hvl-surface)` | `*-hvl-header-text` | Text and links in the site header |
| `--hvl-backdrop` | `var(--hvl-ink)` | `*-hvl-backdrop` | Behind a modal dialog, at 60 % opacity (decoration) |
| `--hvl-dialog-edge` | `var(--hvl-surface)` | `*-hvl-dialog-edge` | 1 px edge of a modal dialog: unseen on light, visible in dark mode |
| `--hvl-font-ui` | `Arial, 'Helvetica Neue', Helvetica, sans-serif` | `font-ui`, `font-sans` | Headings, UI controls, captions, H5P content (D-018) |
| `--hvl-font-body` | `Georgia, 'Times New Roman', serif` | `font-body`, `font-serif` | Long-form body text (D-018) |
| `--hvl-font-mono` | `ui-monospace, Menlo, Consolas, monospace` | `font-mono` | Code samples only |
| `--hvl-font-display` | `Georgia, 'Times New Roman', serif` | `font-display` | Large page headings (`h1`) only, until HVL and ALU answer (D-183, Q35) |
| `--hvl-line-height-body` | `1.5` | `leading-body` | Body text in the web app (`UD-002`) |
| `--hvl-line-height-h5p` | `1.55` | — | Text inside H5P content (`UD-002`) |
| `--hvl-font-size-min` | `1rem` | — | Smallest text size (`UD-002`) |
| `--hvl-measure` | `70ch` | `max-w-measure` | Maximum width of a paragraph (`UD-002`) |
| `--hvl-target-min` | `24px` | `min-h-target`, `min-w-target`, `size-target` | Smallest pointer target (`UD-005`, WCAG 2.5.8) |
| `--hvl-feedback-border-width` | `4px` | — | Left border of a feedback state (`UD-003`) |
| `--hvl-radius-card` | `0.75rem` | `rounded-card` | Corners of cards, tiles, answer rows and the welcome band (D-183) |
| `--hvl-radius-pill` | `999px` | `rounded-pill` | Fully rounded ends of pill buttons and badges (D-183) |
| `--hvl-shadow-card` | `0 0.125rem 0.5rem color-mix(in srgb, var(--hvl-backdrop) 12%, transparent)` | `shadow-card` | Soft lift under cards and tiles; a shade in both modes (D-183) |
| `--hvl-shadow-card-raised` | `0 0.375rem 1rem color-mix(in srgb, var(--hvl-backdrop) 20%, transparent)` | `shadow-card-raised` | A deeper lift under a card or tile the pointer is on (D-199) |
| `--hvl-focus-outline-width` | `3px` | — | Width of the outer focus ring (`UD-004`) |
| `--hvl-focus-offset` | `2px` | — | Gap between element and outer ring, filled by the inner ring |
| `--hvl-focus-inner-width` | `2px` | — | Width of the inner focus ring |
| `--hvl-focus-outline` | `var(--hvl-focus-outline-width) solid var(--hvl-focus-outer)` | — | Use as `outline:` on `:focus-visible` |
| `--hvl-focus-shadow` | `0 0 0 var(--hvl-focus-inner-width) var(--hvl-focus-inner)` | — | Use as `box-shadow:` on `:focus-visible` |
| `--hvl-space-xs` … `--hvl-space-xxl` | `0.25rem`, `0.5rem`, `1rem`, `1.5rem`, `2rem`, `3rem` | — | Spacing scale (`xs`, `s`, `m`, `l`, `xl`, `xxl`) |

### Pairings

`tokens.json` `pairings` lists every foreground/background pair the product draws, with its use (`text`,
`large-text`, `non-text`), the measured ratio and where it is drawn. A side is a colour token, or
`{ "mix": [token, percent, token] }` for a shade an H5P library derives from Daylight's variables with
`color-mix(in srgb, …)` (CoursePresentation 1.28's progress bar). `test/contrast.test.ts` recomputes each pair, and
checks that every pair H5P draws over Daylight (its `DAYLIGHT_PAIRS`, including the colours HVL's theme draws instead,
such as the drop-zone border and the answered task dots) is declared here with a use at least as strict.

The focus ring in plain CSS (`UD-004`):

```css
:focus-visible {
  outline: var(--hvl-focus-outline);
  outline-offset: var(--hvl-focus-offset);
  box-shadow: var(--hvl-focus-shadow);
}
```

## Implements

- `UD-001` — tokens are the only source of colour; `test/contrast.test.ts` checks every declared pairing (≥ 4.5 : 1
  text, ≥ 3 : 1 large text and non-text) and the Daylight pairs H5P makes; Stylelint and ESLint refuse colour
  literals elsewhere (`test/styleRules.test.ts`). `SPEC-DEVIATION` D-072: the Tailwind "preset" is
  `dist/tailwind-theme.css`, because Tailwind v4 configures themes in CSS.
- `UD-002` (typefaces, line heights, measure), `UD-004` (focus ring), `UD-005` (target size), `UD-012` (forced
  colours) — the values; `packages/hvl-h5p-theme` and `apps/web` apply them.
- `UD-011` — `dist/h5p-daylight.css`, the Daylight mapping used inside H5P.
- `UD-001`, `UD-004`, `UD-012` in dark mode (D-176) — each colour token's `dark` form in `tokens.json` (a value with
  its source, or a token); `darkPairings` lists the pairings the web app draws in dark mode with their ratios, and
  `test/darkTokens.test.ts` checks them, the focus ring's two colours (white outside, Mørk blå 2 inside) and that the
  dark file is for the screen only, never under forced colours and never served to H5P. That each pair drawn
  together in one class list is declared is checked in `apps/web/test/styles/darkMode.test.ts`.

### Dark forms (D-176)

| Token | Dark form | Source |
|---|---|---|
| `primary-dark` (and `feedback-info-fg`) | `#C9D5DA` | Blågrå lys |
| `band`, `header-bg`, `focus-inner` | `#004357` | Mørk blå 2 |
| `accent` | `#008AAF` | Mørk blå 1, as in light |
| `surface` / `surface-alt` | `#1A2226` / `#101619` | neutral |
| `ink` / `ink-muted` (and `dialog-edge`) | `#F1F4F5` / `#B4C1C7` | neutral |
| `feedback-correct-fg` / `-bg` / `-border` | `#A3DDBE` / `#123222` / `#3DAA6E` | neutral |
| `feedback-incorrect-fg` / `-bg` / `-border` | `#F5B5C0` / `#3E1C25` / `#E5606F` | neutral; the text colour is for HVL to confirm |
| `feedback-info-bg` | `#0D3340` | neutral |
| `focus-outer`, `header-text` | `#FFFFFF` | Hvit |
| `backdrop` | `#000000` | neutral |
| `brand-sea-green`, `brand-orange`, `brand-blue-grey` | as in light | Sjøgrønn, Oransje, Blågrå lys: decoration on the welcome band, which keeps Mørk blå 2 (D-183); Oransje also as a signal fill, Sjøgrønn as heading lines and an edge (D-199) |
| `signal-light-blue`, `signal-yellow`, `signal-green`, `ink-on-signal` | as in light | Lys blå, Gul, Grønn and near-black: a tag keeps its fill and its near-black text on the dark page, at least 8.94 : 1 against the dark card (Oransje's 5.10 : 1 is the lowest of all five; D-199) |
