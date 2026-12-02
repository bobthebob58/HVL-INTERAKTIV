# tools/web-preview

## Purpose

A **preview of the web app with sample data**, for looking at and clicking through the pages without the database,
Redis, file storage, H5P, Feide or Canvas (`NFR-008`, D-184). It runs the real web app (`apps/web`, the same Next.js
code the server hosts) and answers every question the pages ask the server from fixed samples. It works in the browser
version of GitHub Codespaces, where the full setup's logins do not (`.devcontainer/README.md`).

It is a development tool, never part of a production build: the image's build never sees `tools/` or `.devcontainer/`
(`deploy/Dockerfile.dockerignore`), nothing in `apps/*/src` or `packages/` imports it, and it refuses to start when
it is launched with `NODE_ENV=production`. Tests hold all three (`test/previewSafety.test.mjs`). A start that fails,
for this or any other reason (a port in use, no build for `--built`), prints one line and exits 1 (D-192).

What a reviewer chooses on the chooser page (`/__preview`): who they are (a teacher, an administrator, a student in
the portal, signed out, or a student or teacher in Canvas), the language (`nn`, `nb`, `en`) and the page to open.

What it cannot show, also said on the chooser page:

- Nothing is saved. Every route that would store something answers 409 with the code `hvl:preview-read-only` and «Dette
  er ei førehandsvising: ingenting blir lagra.», which the page shows where it shows the server's messages.
- H5P's player and editor are a placeholder («H5P-spelaren er ikkje med i førehandsvisinga»).
- The mappe's PDF is refused with its own message; the mappe's Markdown file is a small sample file. The Innsikt CSV
  is the server's own file of the sample figures.
- In the real portal the language is always Nynorsk; the preview also shows a portal persona's pages in Bokmål and
  English.
- A Canvas page that is reloaded leads back to the chooser. The page has taken the launch token out of its address,
  as in Canvas, where the server then answers «Tilgangen din har gått ut. Opne aktiviteten på nytt frå Canvas.»
- The answers are fixed samples, not the server's. The preview shows how the pages look and behave, not that the server
  is right: the server has its own tests.

The studio's texts (phases, guide, patterns) are read from the real `content/` folder with the server's own loader, so
ALU's changes show after the preview is restarted. If a file in `content/` has an error, the preview still starts and
the chooser lists the problems.

## How to run

```sh
npm ci                      # once
npm run preview:web         # then open http://localhost:3000/__preview
```

- `PREVIEW_PORT=3300 npm run preview:web` uses another port.
- `npm run preview:web -- --built` serves the web app's build (`npm run build` first) instead of the development
  server; a change to a page's code then needs a new build. Next.js sets `NODE_ENV=production` for itself when it
  loads a build, so the guard above reads how the command was launched, not what Next.js set.
- In Codespaces, the configuration «HVL Interaktiv – førehandsvising» (`.devcontainer/preview/devcontainer.json`)
  installs the packages and starts the preview by itself; see `.devcontainer/README.md`.
- Tests: `npx vitest run --project tools tools/web-preview`. The browser test
  (`test/webPreview.browser.int.test.mjs`) needs the web app's build; outside CI it is skipped without one.

## Module map

| File | What it does |
|---|---|
| `cli.mjs` | `npm run preview:web`: loads the web app and starts the preview |
| `previewServer.mjs` | The local server (127.0.0.1 only): the chooser, `/api`, `/auth`, the H5P placeholder, then the web app |
| `pageHandoff.mjs` | Hands a page to the web app as the server does (`apps/server/src/web`): no cookie or token, a nonce policy, the locale, and the launch for the Canvas page |
| `webApp.mjs`, `devOrigins.mjs` | Loads Next.js with the server's own loader and the web app's own configuration; names the codespace's forwarded address, whose live-reload requests `pageHandoff.mjs` passes to Next.js as `localhost` |
| `chooserPage.mjs`, `previewPages.mjs`, `previewTexts.mjs` | The chooser, the placeholder, their style sheet (the design tokens) and the preview's texts in `nn`, `nb` and `en` |
| `personas.mjs` | The personas, the cookie that keeps a portal choice, and the launch tokens that name a Canvas persona |
| `routeTable.mjs` | How each of the API's routes is answered: sample, file, read-only, refused or not served; a test keeps it equal to `API_ROUTES` |
| `apiAnswers.mjs`, `apiAccess.mjs` | Matches a request to its route, applies the route's sign-in rule (the server's own token scope and own-page check), and answers |
| `sampleAnswers.mjs`, `sampleFiles.mjs`, `studioAnswers.mjs` | The answers: samples, the two sample files, and the studio from `content/` |
| `samples/` | The sample activities, people, learning design, mappe and Innsikt figures (made up; no real person) |

## Rules it keeps

- Listens on `127.0.0.1` only, reads no request body and logs nothing about a request itself; Next.js's development
  server prints each page's path and status, which hold only sample data.
- Every answer passes the API contract's schemas (`packages/api-contract`), checked route by route in
  `test/routeTable.test.mjs`, and each route keeps its sign-in rule (401 signed out, 403 for the wrong role).
- A Canvas persona is named only by its launch token in the page's address and the `Authorization` header, as in
  production, where a Canvas page sends no cookie. It reaches only what the server's own token scope lists for its
  launch (`apps/server/src/lti/ltikScope.ts`).
- Samples name no real person and no learner; Innsikt shows groups of five or more and hides smaller ones as «< 5».
