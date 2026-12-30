# tools/h5p-libraries

Builds the ten real H5P content types and every library they need from H5P's GitHub repositories, at pinned
commits, and packs one `.h5p` per type with a small Nynorsk example activity (D-078).

## Purpose

The H5P Hub (`hub-api.h5p.org`) is unreachable from the build environment (Q7), so no `.h5p` package published by
H5P can be downloaded. Public GitHub repositories are reachable through `git`. With real content types, the HVL
theme, the feedback prefixes and the accessibility suite are tested on real H5P markup (`UD-003`, `UD-011`,
`UD-030`), and R-01 is settled (D-047). When the Hub becomes reachable, its packages (D-042) replace these for
seeding production; until then these packages serve development, tests and CI.

## How to run

```bash
npm run h5p:fetch-libraries                      # fetch, build and pack into apps/server/var/h5p-real/
npm run seed:libraries -- var/h5p-real/packages  # install them into the server's library storage (dev)
node tools/h5p-libraries/fetchLibraries.mjs --only H5P.Blanks --dest /tmp/x   # pack one example elsewhere
node tools/h5p-libraries/fetchLibraries.mjs --resolve   # re-pin the manifest (review the diff, then commit)
```

The first run makes 108 checkouts, one for each pin, from 99 repositories (a library pinned at several versions
is checked out once for each), and builds 22 of them with webpack (a few minutes); later runs reuse the
cache and take seconds. A cached checkout whose stamp (written at its checkout) matches the manifest's commit and
build state is reused once `verifiedHead` has proved that its own `HEAD` is still that commit and that no tracked file
differs from it; if either fails, the run fails and names the folder (and the files). Untracked files, such as a
build's `node_modules/` and `dist/`, are copied as cached without a rebuild; in CI they rely on the cache's scope. A
build must leave the library's tracked files as committed, or its fresh fetch fails. Any other checkout is fetched
again. CI keeps the same folder between runs
(`actions/cache` in `.github/workflows/ci.yml`). Tests that need the packages (`describeWithRealPackages`) skip
locally without them and fail in CI. `REAL_H5P_PACKAGES_DIR` points tests at another package folder.

## Key flows

```mermaid
flowchart LR
  M[libraries.manifest.json<br/>repository, tag, commit] --> F[git fetch --depth 1<br/>prove the commit]
  F --> B{preloaded files<br/>missing?}
  B -- yes --> N[npm ci --ignore-scripts<br/>npm run build]
  B -- no --> C
  N --> C[copy library files<br/>allowlisted extensions]
  C --> L[var/h5p-real/libraries/]
  L --> P[pack one .h5p per example<br/>+ Nynorsk defaults + assets]
  P --> S[var/h5p-real/packages/<br/>*.h5p + SHA256SUMS]
```

- **Pins:** every library is fetched at the commit in `libraries.manifest.json`; a moved tag or another commit
  aborts the run. A few libraries have no matching release tag and are pinned to a reviewed commit
  (`"untagged": true`), as D-022 allows for the editor.
- **What `--resolve` leaves out:** a library on `held-libraries.json` stays at the release named there, a release
  younger than the monthly update's minimum age (`tools/dependency-update/updateRules.json`) waits, and a tag whose
  files are another library's is no release of this one. Each is printed as «not taken» with its reason.
- **The limit of the age rule:** a plain (lightweight) git tag has no date of its own, only its commit's, and that commit
  can be weeks older than the tag. A release that came out today can therefore pass the rule. The command cannot know,
  so it prints a line that starts with «check» for each newly chosen release with such a tag: look up when it came out
  before you commit the manifest.
- **What `--resolve` never does:** it never exchanges a pinned release for an older one, unless a hold says so. When no
  newer release can be taken, a pinned tag stays, and so does a library pinned to a commit of its default branch.
- **When `--resolve` stops:** each of these stops the command with the reason, also for a library that is only offered as
  sub-content, and leaves the manifest as it was:
  - a release is too young and there is no pinned one to keep;
  - a pinned tag is gone, and neither a newer release nor the default branch can be taken instead (when the branch can,
    it is pinned as `"untagged": true`, which the diff shows);
  - a held library's release cannot be found;
  - the pinned tag points at another commit than the pinned one and no newer release is taken. Find out why it moved; to
    accept the new commit, put it in the manifest by hand and run the command again;
  - any other error while a release is chosen for a pinned or held library.
- **Lifting a hold:** check its `takeWhen`, remove the entry and run `--resolve`. A test fails while the pin and the
  hold disagree.
- **What is resolved:** required dependencies (`preloadedDependencies`, `editorDependencies`) and, as optional, the
  sub-content types each library's semantics offers, so containers can save and edit their own children. An
  optional library that cannot be resolved (not in the registry, no matching version, a build without a
  lockfile, or a skipped dependency) is listed under `skipped` with the reason. The command prints every library
  that was pinned and is left out as «no longer pinned», with that reason or with «nothing asks for it any more»:
  decide whether the set can do without it before you commit the manifest.
  Network errors are retried and never cause a skip, and neither do the cases above that stop the command.
- **Builds:** `npm ci --ignore-scripts` (no third-party install scripts) and the library's own `build` script. The
  checkouts live outside the repository (`H5P_LIBRARIES_CACHE`, default `~/.cache/hvl-interaktiv/h5p-libraries`)
  so a library build never picks up this repository's TypeScript or PostCSS configuration.
- **SECURITY: a minimal environment** (`libraryBuild.mjs`, D-110's amendment on the image and the app stack). A library's own build
  can carry values from the build machine's environment into the JavaScript learners get (D-112), so the
  build step sees only `PATH` (Node's folder and the system folders), `HOME` (an empty folder in the cache, made anew
  for each build) and `NODE_ENV=production`, plus npm's own script variables; `npm_config_globalconfig` names a file
  in that `HOME` that never exists, because npm exports every setting of the Node install's global `npmrc` (a proxy
  password too) to the script it runs. The install keeps `PATH`, `HOME` and the proxy and CA variables it needs; they
  never reach the build. A cached build whose stamp names an older recipe (`BUILD_ENV_VERSION`) is cleaned
  (`git clean -ffdx`) and built again from its proven commit, without a new checkout. Packages built before this
  recipe carry their machine's environment: rebuild and re-seed them.
- **Files:** only extensions the server accepts in library folders are copied (`libraryFiles.mjs`, checked against
  `apps/server/src/h5p/H5pConfigFactory.ts`); tests, tooling, `node_modules` and documentation stay out.
- **Packages:** `h5p.json`, `content/content.json` (the example, completed with each library's Nynorsk defaults as
  the H5P editor would), the example's assets, and the library closure (preloaded and editor dependencies plus
  every sub-content library). Output is byte-for-byte reproducible.

## Folder structure

| File | Responsibility |
|---|---|
| `fetchLibraries.mjs` | The command: resolve or fetch, build, copy, pack, write `SHA256SUMS` |
| `resolveManifest.mjs` | The ten roots and the recursive, pinned dependency resolution |
| `chooseRelease.mjs` | Which release of a library is pinned: the holds, the minimum age, the present pin, the library's own name |
| `heldLibraries.mjs`, `held-libraries.json` | The libraries held at a release, each with its reason and what must be true before it is taken |
| `sourceRules.mjs` | The forms a repository address, a machine name, a version, a ref and a commit must have before they reach `git` or a folder name; applied to the registry, to fetched `library.json` files and to every line of the pin list |
| `gitSource.mjs` | `git ls-remote` tags, depth-1 checkouts proven against a commit, and `verifiedHead` (commit and tracked files) for a reused checkout |
| `libraryBuild.mjs` | A library's install and build with a minimal, explicit environment (`BUILD_ENV_VERSION` in the stamp) |
| `libraryFiles.mjs` | Which checkout files belong in a library folder |
| `semanticDefaults.mjs` | Defaults from `semantics.json` and `language/nn.json`, merged under the example |
| `packContentTypes.mjs` | One deterministic `.h5p` per content type |
| `libraries.manifest.json` | The pins (generated by `--resolve`, reviewed, committed) |
| `examples/*.json` | One example activity per content type (Nynorsk; also realistic validator fixtures) |
| `examples/assets/` | Our own image, video and captions used by the examples |

## Configuration

| Variable | Default | Meaning |
|---|---|---|
| `H5P_LIBRARIES_CACHE` | `~/.cache/hvl-interaktiv/h5p-libraries` | Checkouts and builds, outside the repository |
| `REAL_H5P_PACKAGES_DIR` | `apps/server/var/h5p-real/packages` | Where tests look for the packages |
| `--dest <dir>` | `apps/server/var/h5p-real` | Where `libraries/` and `packages/` are written |

## Implements

`H5P-002` (the ten types, never DragQuestion in an example), `H5P-003` (installable packages with `SHA256SUMS` for
the seed command; SPEC-DEVIATION: built from source rather than downloaded from the Hub, D-078), and the
verification of `UD-003`, `UD-011` and `UD-030` on real content types.
