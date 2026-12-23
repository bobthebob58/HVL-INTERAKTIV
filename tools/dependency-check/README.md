# tools/dependency-check

## Purpose

Keeps dependencies reviewable and lawful to ship (`SEC-007`, `NFR-005`, decision D-029):

| Script | Fails when |
|---|---|
| `checkPins.mjs` | any `package.json` in the workspace uses a range (`^`, `~`, `*`, `>=`, a tag or a URL) instead of an exact version, or a root override differs from the version a manifest names for the same package |
| `checkLicences.mjs` | a production dependency's licence is not on the GPL-3.0-compatible allow-list, or is unknown; or the production set it checked lacks a workspace or a declared runtime dependency (`productionSetGuard.mjs`) |
| `checkAudit.mjs` | `npm audit --omit=dev` reports a high or critical advisory without a valid exception, or an exception is incomplete, undated, dated too far ahead or written for another package (`auditExceptionRules.mjs`) |
| `checkLockfile.mjs` | a package of `package-lock.json` does not come from the npm registry's own address for its name and version, or has no SHA-512 checksum; a package with an install script is not in `allowScripts` of the root `package.json` at its exact version, or the list holds a stale entry; `.npmrc` does not set `strict-allow-scripts=true` (`installScriptRules.mjs`) |
| `checkWorkflows.mjs` | a workflow in `.github/workflows/` names an action by tag or branch instead of a commit with its version as a comment, a service image without a digest (or with another digest than `deploy/compose.app.yml`), gives its token a `write` permission, states no permissions, or checks out without `persist-credentials: false`; or a dev container (`.devcontainer/**/devcontainer.json`) names its image without a digest, builds from a Dockerfile, or names a feature without an exact version (`devContainerRules.mjs`, D-192) |

## How to run

```bash
npm run check:pins
npm run check:licences
npm run check:audit
npm run check:lockfile                    # Node alone: CI runs it before `npm ci`
npm run check:workflows
npx vitest run tools/dependency-check     # the tests
```

CI runs all five on every pull request and push to `main` (`.github/workflows/ci.yml`). Once a day
`.github/workflows/audit.yml` runs `check:lockfile` and `check:audit` on the default branch without installing
anything, so an advisory published between two pushes fails a run on the day it is published (D-145).

## Repairing an advisory in a package that arrives through another package

Most packages in the lock file are named by no manifest of ours: another package asks for them. `npm run deps:apply`
takes only packages a manifest names, so an advisory in one of the others is repaired by hand, when a repaired
release exists that is at least 7 days old (D-163):

- **Inside the range the parent asks for:** refresh that one package in the lock file. No manifest changes. D-203
  gives the two commands (install the exact version in `apps/server` with `--package-lock-only`, then uninstall it
  the same way). Add `--before=<the date 7 days ago>`, so that nothing younger comes along, and `--ignore-scripts`
  (D-220).
- **Outside it** (the parent names an exact, older version): add an exact `overrides` entry to the root
  `package.json`, then `npm update <name> --package-lock-only` with the same two options. Write in the decision when
  the entry is to be removed, because no check asks.

Read what the new version publishes before taking it, and read the lock file's difference afterwards: only the
packages you meant may move. Then run the checks above and `npm run sbom`.

The overrides today, and when each is removed (check after every update of the parent):

| Override | Why | Remove it when |
|---|---|---|
| `effect` 3.22.4 | `@prisma/config`, which `prisma` brings, names 3.20.0 exactly (D-145) | the installed `@prisma/config` names `effect` 3.22.1 or later itself (`npm view @prisma/config@<version> dependencies.effect`) |
| `mysql2` 3.26.1 | `prisma` names 3.24.4 exactly (D-220) | the installed `prisma` names `mysql2` 3.25.0 or later itself (`npm view prisma@<version> dependencies.mysql2`) |
| `underscore` 1.13.8 | `jsonpath` names 1.13.6 exactly (D-030) | `jsonpath` names 1.13.8 or later, or is no longer installed |
| `redis` 6.4.0 | `@lumieducation/h5p-redis-lock` 10.0.4 states the peer range `^4.7.0`, so npm would install a second, unused client beside the one `apps/server` pins (D-221) | the installed `@lumieducation/h5p-redis-lock` asks for `redis` 6 itself (`npm view @lumieducation/h5p-redis-lock@<version> peerDependencies.redis`) |

To remove an override: delete the entry from the root `package.json`, refresh the lock file with
`npm install --package-lock-only --ignore-scripts`, then run `npm ci`, `npm run sbom`, the checks above and
`npm ls <name>`, which must show one version without «invalid». The `redis` entry goes in the same step that
raises `@lumieducation/h5p-redis-lock` to version 11; the pin in `apps/server` stays.

`redis` is the one override for a package a manifest also names (`apps/server/package.json`). npm installs the
override and reports nothing when the two differ, so `npm run check:pins` refuses a difference. To take a newer
`redis`, set the override in the root `package.json` to the new version by hand first, then run
`npm run deps:apply -- redis@<version>` as for any package: the command writes the pin, refreshes the lock file
with the override in force and runs the checks. When the override is forgotten, the command stops at
`check:pins` with the lock file still on the old version; set the override, refresh the lock file as above and
run `npm ci`, `npm run sbom` and the checks.

## Accepting an advisory

Only when no fixed version can be used. Write a decision in `docs/DECISIONS.md` (context, why the
risk is acceptable, mitigation, expiry), then add one entry per advisory to `audit-exceptions.json`:

```json
{ "advisory": "GHSA-xxxx-xxxx-xxxx", "package": "name", "decision": "D-030",
  "expires": "2027-01-31", "mitigation": "Why the vulnerable path is not reachable, or what blocks it." }
```

An exception is valid up to and including its `expires` date; the check fails from the next day, and also
when an exception is no longer needed. Every entry needs all five fields. `expires` must be a real calendar date
(`YYYY-MM-DD`) at most 120 days ahead, so each exception is read again within four months; a missing or misspelt
date fails instead of counting as "not yet expired". An exception covers its advisory only for the `package` it
names: an advisory that npm reports for two packages needs an entry for each, and two entries for the same advisory
and package are refused (D-145). If `npm audit` cannot run (for example, the registry is unreachable),
the check fails with exit code 2 instead of reporting zero advisories.

## The lock file and install scripts

`npm ci` installs what `package-lock.json` names, from the address it names, and trusts the checksum it names.
`check:lockfile` therefore holds every package to `https://registry.npmjs.org/<name>/-/<name>-<version>.tgz` and a
`sha512-` value. A package installed under another name (an alias) or bundled inside another package fails until a
person has reviewed it and the check has learned the case.

A dependency's install script runs on the build machine before any of our code. The root `package.json` lists the
reviewed ones in `allowScripts` as `name@version`: `true` lets the script run, `false` skips it (`fsevents`, a
macOS-only package that ships its built file). `.npmrc` sets `strict-allow-scripts=true`, so npm stops an install
that meets a script outside the list instead of running it with a notice; `deploy/Dockerfile` copies `.npmrc`, so
the image's install follows the same rule. After an upgrade of a listed package, read what its script does in the
new version and change the entry in the same commit (`npm approve-scripts <name>` writes it); `check:lockfile`
fails until the list and the lock file agree, both ways.

## Workflows

An action is written as `owner/repo@<commit> # v1.2.3`. To find the commit of a release:
`git ls-remote https://github.com/<owner>/<repo>.git refs/tags/v1.2.3` (for an annotated tag, the line ending in
`^{}`). Dependabot proposes new commits for the actions. A service image's digest is changed by hand, in the same
commit as the image in `deploy/compose.app.yml`.

## Unknown licences

A package with legacy metadata (for example `"licenses": [{"type": "BSD"}]`) fails until a person reads its
licence file and adds `name@version → SPDX ID` to `REVIEWED` in `checkLicences.mjs`, with a `WHY:` comment.

## Incomplete production set

`checkLicences.mjs` checks the packages `npm query '*'` reports. If npm does not see the workspaces, it marks them
and everything only they need as dev, the production set shrinks and the check would pass on almost nothing: a
stray `node_modules/node_modules` link has made it count 1 production package instead of 482 (D-113).
So before it checks licences, `productionSetGuard.mjs` reads the root `package.json`, finds the workspaces its
`workspaces` names (`dir/*` or a plain folder; any other pattern stops the check until the guard learns it), and
fails when the set lacks any workspace, or any package in the `dependencies` of the root or a workspace
manifest. Each message names the package, the workspace it is or the manifests that declare it, and the likely
cause. An entry npm reports without a package name (a link to a folder outside the tree) fails too. There is no
minimum count to keep up to date: the manifests are the expectation. To fix it, remove the stray link (or the
stale install) and run `npm ci`.

npm's `dev` flag describes the installed tree. A copy that no installed package needs counts as dev there, yet npm
leaves such copies behind (what two optional packages skipped for the platform both depend on), and
`npm prune --omit=dev` in the image build keeps one that `package-lock.json` lists without `dev`. So
`lockFileProduction.mjs` also counts an installed copy as production when the lock file lists its folder as
production; it only adds to the set (D-148). D-148 names the copy it found: `@emnapi/runtime@1.11.3`.

The guard's tests (`test/productionSetGuard.test.mjs`) also run `checkLicences.mjs` against a fake `npm` that
reports only the root package, and check that the guard reads the same manifests as `check:pins`.
