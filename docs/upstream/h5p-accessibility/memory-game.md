# Draft: H5P accessibility report, H5P.MemoryGame 1.3, list items inside an application role

| | |
|---|---|
| **Recipient** | H5P Group, repository `h5p/h5p-memory-game` |
| **Channel** | A public GitHub issue on that repository, with H5P's Bug Report form (see the README); the two untranslated texts belong in a pull request to the language files, as H5P's contribution guide asks |
| **Status** | Ready |
| **WCAG 2.2** | 1.3.1 Info and Relationships; 3.1.2 Language of Parts (the two texts) |
| **Our records** | D-239 (the release is held back) |
| **Checked** | 1.3.53 (commit 359c27ea) read and scanned; 1.3.51 (commit 8f3591a2), which does not have the fault, scanned for comparison |

---

## Title

[Bug]: Accessibility: the cards are `<li>` elements in a `<ul role="application">` (axe `listitem`, serious)

## Body

### Form fields

- **Environment:** Other (Lumi's Node.js H5P server, `@lumieducation/h5p-server` 11.0.40)
- **LMS:** Canvas (the same outside it)
- **Browsers:** Chrome (Chromium 159, through Playwright 1.65.2)
- **Operating system:** Linux, Ubuntu 24.04

### Versions

- H5P.MemoryGame 1.3.53 (commit 359c27ea) inside H5P.Column 1.22; H5P Core 1.28.0.
- Chromium 159 (Playwright 1.65.2), axe-core 4.14.1. We have not tried it with a screen reader.

### Steps to reproduce

1. Create a Memory Game with two pairs of cards and open it.
2. Run axe on the player document.

### Expected

A card's wrapper has a role that fits its parent, or none, and axe reports nothing about the cards.

### Actual

axe reports `listitem` (serious) for every card: "List item parent element has a role that is not role="list"".
`src/scripts/memory-game.js` builds the list as `<ul role="application">`. In 1.3.51 `src/scripts/card.js` gave each `<li>`
the role `button`, so no list item was left. In 1.3.53 the button is an element of its own inside the `<li>`, and the
`<li>` has no role, so it is a list item in something that is no list.

### Suggested fix

Give the card's wrapper `role="presentation"`, or keep the `<ul>` as a list and put `role="application"` on an element
around it.

### Our workaround

None in code: we stay at 1.3.51. Our test `apps/server/a11y/memoryGame.a11y.test.ts` scans the game.

A separate, smaller point for a pull request to the language files rather than this issue: `language/nn.json` and
`language/nb.json` have the English texts "Play Audio" and "Pause Audio".
