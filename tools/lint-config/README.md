# tools/lint-config

## Purpose

Holds the bans that the ESLint configuration (`eslint.config.mjs` at the repository's top) applies to parts of the
repository, so each fixed rule they carry sits in one headed module with its reason:

| Export | Rule it carries | What fails |
|---|---|---|
| `SERVER_IMPORT_BANS`, `LAISSEZ_FAIRE` | H5P-006 | Lumi's allow-everything permission system, the h5p-express routers and the ltijs parts the server does not use, in `apps/server` |
| `VALIDATOR_IO_BANS` | D-073 | a module that reads files or the network, imported under `apps/server/src/validation` |
| `COLOUR_BANS` | UD-001 | a hex colour or a CSS colour function in a string or template, a Tailwind arbitrary colour such as `text-[#ff9e1b]` or one beside `_` (Tailwind's space) such as `shadow-[0_0_0_3px_#ff9e1b_inset]`, and the JSX `style` attribute, in application code outside `packages/design-tokens`; `#main` and `#section_2` pass, since they are not hex numbers, while an anchor that starts with one and then `_` (`#add_item`) is refused |
| `CASING_BANS` | UD-002 | the class `uppercase` or `text-justify` in a string or template, in the same files: alone, behind variants (`md:uppercase`, `hover:uppercase`), with the important mark (`!uppercase`, `uppercase!`), and the arbitrary properties `[text-transform:uppercase]` and `[text-align:justify]` in any letter case and whatever follows the value (`[text-align:justify!important]`); longer names such as `justify-between`, `text-justify-none` or `toUppercase` pass |
| `WEB_STORAGE_GLOBALS`, `WEB_STORAGE_PROPERTIES` | DATA-006 | `localStorage`, `sessionStorage` or `document.cookie` in the web app |

`eslint.config.mjs` decides which files each ban applies to; this folder holds no rule of its own and no script.

## How to run

The bans run with the rest of ESLint:

```bash
npm run lint                                              # every file; exit code 1 on any problem
npx eslint apps/web/src                                   # one folder
npx vitest run packages/design-tokens/test/styleRules.test.ts packages/design-tokens/test/tailwindClassForms.test.ts
                                                          # the [UD-001] and [UD-002] samples that break the bans
```
