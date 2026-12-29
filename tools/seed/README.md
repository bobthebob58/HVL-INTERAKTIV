# tools/seed

## Purpose

Prepares the verified H5P content-type packages that offline seeding (`H5P-003`) installs.
`fetch-seed-packages.sh` downloads the ten seed types from the H5P Content Type Hub on a machine where
the Hub is reachable, checks each package as data only (nothing is unpacked or executed), and writes
`SHA256SUMS` into `docs/reference/h5p-core-1.28-seed-packages/`. The status of that folder and the
evidence for the request shape are in its [README](../../docs/reference/h5p-core-1.28-seed-packages/README.md).

## How to run

```bash
bash tools/seed/fetch-seed-packages.sh --dry-run    # print the plan and URLs; no network, no writes
bash tools/seed/fetch-seed-packages.sh              # download into docs/reference/…/ (refuses to overwrite)
bash tools/seed/fetch-seed-packages.sh --replace    # replace existing packages and SHA256SUMS
```

Needs `bash`, `curl`, `unzip` and `sha256sum`.

Then install the libraries, offline (needs the services from `docker compose up -d`):

```bash
npm run seed:libraries                       # from docs/reference/h5p-core-1.28-seed-packages/
npm run seed:libraries -- /path/to/folder    # any folder with .h5p files and their SHA256SUMS
```

The seeder lives in `apps/server/src/h5p/libraries/` because it uses the server's storage, locks and audit
(D-042). It refuses the whole folder if a package is unlisted, missing, or does not match its hash, checks
every archive like an upload, records one `LibraryAuditEvent` (`source: seed`) per new or patched library, and
changes nothing on a second run.

**Packages that need each other's libraries.** The seeder works out an order in which each package finds the
libraries it needs: in itself, in a package installed before it, or in the library folder already. The file names do
not matter. When no such order exists, it refuses the folder before the first install and names the package and the
libraries it lacks, or the packages that need each other (`H5P-003`, `SEC-005`).

**After a run that was cut off,** run it again. An install first removes a leftover folder of the same library that
holds no `library.json`. A folder that has the file but lacks others is not repaired this way
([runbook](../../docs/ops/runbook.md) §2, «A library that may be half copied»).

**The packages from the Hub may be refused on an empty library folder.** By Lumi's notes the Hub's own package of
Branching Scenario needs `H5P.InteractiveVideo` 1.27 and does not hold it. When no other package in the folder holds
that version either, the seeder refuses the folder and installs nothing. To get all ten types, seed from the bundle of
packages built from H5P's repositories on GitHub (`npm run h5p:fetch-libraries`, then
[tools/h5p-bundle](../h5p-bundle/README.md)).
