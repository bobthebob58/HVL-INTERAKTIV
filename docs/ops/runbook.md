# Operations runbook

How HVL operations run HVL Interaktiv: what HVL IT provides, starting and stopping, configuration, secrets and their
rotation, the yearly purge and data-subject requests, backups and the restore drill, monitoring, incidents, the load
test, and the deployment checklist (`NFR-002`, `NFR-001`, `NFR-006`, `NFR-007`, `DATA-004`; D-109, D-110 and its
amendments, D-114). Commands run from the repository root unless a step says otherwise, with the
server's own environment (the variables in `apps/server/.env.example`). Every command here prints counts, names of
variables and files, years and dates; never personal data, a token or a secret (`DATA-009`).

The other runbooks in this folder hold the details: [yearly-purge.md](yearly-purge.md),
[data-subject-requests.md](data-subject-requests.md), [database-roles.md](database-roles.md),
[docker.md](docker.md) and [clamav.md](clamav.md).

## 1. What HVL IT must provide

Hosting is open: HVL on its own servers or Sikt, both in the EEA (Q5, `DATA-004`). Whichever it is, it needs:

| What | Requirement | Why |
|---|---|---|
| One or more application nodes running the image (Docker, Kubernetes or OpenShift) | The full load test on a node like production decides the size (section 8); the smoke here ran on 4 CPUs with every service on the same machine | `NFR-001`, `NFR-007` |
| A custom seccomp profile for the app container (`deploy/seccomp/chromium-sandbox.seccomp`: Docker's default plus one rule) | If the runtime cannot take one, the PDF export needs a renderer container of its own, never `--no-sandbox` | D-096, D-110 |
| PostgreSQL 16 in the EEA, with TLS that checks the server (`sslmode=verify-full`) | Three roles from [database-roles.md](database-roles.md); its own backups if managed | `DATA-004`, `DATA-010` |
| Redis 7 (7.2 or 7.4) in the EEA over TLS (`rediss://`) | Sessions, rate limits, locks, caches and the courses' learner counts; not backed up: losing it logs everyone out, and the counts come back with the next launches | `DATA-004` |
| S3-compatible storage in the EEA over https | Two buckets with plain names: content, and temporary with a 1-day lifecycle rule; no public access. The temporary bucket holds every file uploaded in the editor, and the files of every imported `.h5p` package, for twelve hours, also after a save has copied them to the content bucket (D-233), so plan room there for what all authors upload and import in twelve hours. The content bucket also keeps the files that saves removed from activities in the last 26 hours, for one activity at most 200 MB of them (D-235). The server reads a stored file in pieces, so the storage must answer a read of a part of an object (a `Range` request) with status 206 and a `Content-Range`, give the same ETag (the storage's mark for one version of an object) for every part of one object, not send the whole object's checksum with a part, and refuse such a read of an object without bytes with status 416. Read one large uploaded file through the service once before it opens (section 9) | `DATA-004`, D-109, D-228 |
| Two DNS names with TLS certificates: the tool (`PUBLIC_BASE_URL`) and its files origin (`files.<host>`, `FILES_BASE_URL`) | Both reach the same app; another registrable domain for files isolates more (D-110) | `SEC-004` |
| A reverse proxy in front | TLS; an access log without the query string; for each client address, a limit on requests to login, launch and uploads and a limit on open connections to the files origin; `X-Request-Id`; compression of scripts and styles | section 9 |
| A secret store and a CI/CD secret for every variable marked `Secret: yes` | Never in the image, the compose file or a log | `DATA-009` |
| Backup storage outside the server, encrypted, in the EEA, kept 30 days | Daily copy of the backup folder | `NFR-002` |
| A log store that keeps the server's log lines for 30 days and then deletes them, and monitoring of `/healthz` | 99.5 % monthly availability during the semester is about 3.6 hours of downtime; the privacy notice says the service's logs are deleted after 30 days | `NFR-002`, `NFR-006`, `DATA-009` |
| A memory limit and a restart rule for the app container | At least 4 GiB while Node chooses its own heap (5 GiB in the app stack), with no swap beyond it; restart after the process ends ([docker.md](docker.md), «memory limit») | `NFR-002`, `NFR-007`, D-134 |
| ClamAV (`clamd`), optional but recommended | `AlertExceedsMax yes` and `AlertEncrypted yes`; `StreamMaxLength` at least 50 MB; signature updates are HVL's ([clamav.md](clamav.md)) | `SEC-006` |
| PostgreSQL 16's client tools (`pg_dump`, `pg_restore`, `psql`) on the host that runs backups | The same major version as the server | `NFR-002` |

## 2. Start and stop

**First deployment** (and every upgrade), in this order:

1. Set the configuration and the secrets (section 3 and 4). The mode has no default: without `NODE_ENV` the server
   does not start. Production (`NODE_ENV=production`) refuses to start on the example keys, a clear-text database,
   Redis or S3 connection, a non-EEA region or a bucket ARN, or with `DEBUG` or `NODE_DEBUG` set, and prints the
   list of problems by variable name. In any other mode the key and https rules still hold when `PUBLIC_BASE_URL`
   is not a local address (D-133).
2. Migrate with the migration role, as [database-roles.md](database-roles.md) describes, from `apps/server` (these
   scripts are the server's own, not the root's): `npm run --silent db:roles -- views-down`,
   `npx prisma migrate deploy`, `npm run --silent db:roles -- grants`.
3. Install the content types from the hash-checked bundle (the compose file's `seed` step; [docker.md](docker.md)).
   Before it installs anything, the seed step scans the library files of every package for a build machine's
   secrets, and afterwards it scans the whole library folder; a finding stops it with exit 1 and names the package,
   the library folder, the file and the variables, never a value (D-110's amendment on the build-secret scan). A library folder
   it names is handled as in *A library storage seeded before the build fix* below.
4. Start the app. Its first log line, `deployment locations`, names the database and Redis hosts and the S3 region and
   endpoint host: check them against the checklist (section 9). `GET /healthz` must answer 200.

**An upgrade that brings the marks of removed files (`H5PContentFile.removedAt`), and the way back.** A save marks the
files an activity no longer uses, and a job deletes them a day later (D-235). All servers change version together: stop
every server, migrate, start the new version. A server of an older version does not know the marks, so while it runs it
gives learners a file that an author has removed, puts it in the package download and counts it against the activity's
limit. If two versions do run side by side, the new version's clean-up takes a wrong mark away and keeps the file, with
one rare exception: when a deletion was stopped halfway and the older server then stores the same upload again, the next
clean-up deletes that file although the activity names it.

Before the service goes back to a version without the marks, stop every server and run these three statements once, in
this order, with a role that may delete and change rows (`hvli_app` may):

```sql
SELECT f."s3Key" FROM "H5PContentFile" f JOIN "H5PContent" c ON c.id = f."contentId"
  WHERE f."removedAt" IS NOT NULL
    AND (f."removedAt" = 'epoch'
      OR NOT jsonb_path_exists(c.params, '$.** ? (@ == $name)', jsonb_build_object('name', f.filename)));

DELETE FROM "H5PContentFile" f USING "H5PContent" c
  WHERE c.id = f."contentId" AND f."removedAt" IS NOT NULL
    AND (f."removedAt" = 'epoch'
      OR NOT jsonb_path_exists(c.params, '$.** ? (@ == $name)', jsonb_build_object('name', f.filename)));

UPDATE "H5PContentFile" SET "removedAt" = NULL WHERE "removedAt" IS NOT NULL;
```

The first lists the files that authors have removed, by their keys in the content bucket: save the list. The second
deletes their rows, by the same condition. The third takes the mark from the files that are left, all of which a stored
activity names: the older version ignores the mark, but when the service is moved forward again, learners would miss a
marked file until the clean-up has run. The column and its index can stay. Then, before the older version starts, delete
the listed objects from the content bucket with the storage's own tool. Once a server runs, a form that is still open can
store a file again under the same key, and the list must not be used any more. An object that is left is given out by no
address, but it stays, and goes into every backup, until its activity is deleted: that deletes everything stored under
the activity's ID. Without the second statement, learners who know the address get the removed files again, they count
against the limit, and the older version never deletes them.

**Library installs and the lock around them.** A lock in Redis keeps two servers from installing the same library at
the same time, as long as the servers reach Redis: the seed step and an administrator's package import take one for
each library (`hvli:h5p:lock:…`, a ten-second lease that is renewed while the install runs, for at most ten minutes;
`H5P-004`). The libraries of one package are installed side by side, so several such keys can exist at once.
`redis-cli --scan --pattern 'hvli:h5p:lock:*'` lists them. A key's name ends with the library's name and version
(`…install-library:H5P.Blanks-1.14`), which is also the name of the library's folder in the library volume.

- **During an upgrade,** no administrator imports a package with libraries from before the new image's seed step
  until every server runs the new image. An image that still holds Lumi's lock package keeps its lock under another
  key (`@simple-redis-mutex:lock-…`), so a server of that image and the new seed step would not see each other's
  lock. A Redis such an image has used holds one leftover key, `@simple-redis-mutex:fencing-tokens`, which may be
  deleted.
- **From an image with version 10 of Lumi's H5P server.** This image runs version 11. That needs no step of its own: no
  stored data changes form, and version 11 installs the same library files. If the new image has to be taken back,
  start the one before it on the same data (D-232).
- **An install can take minutes** on a slow library folder. If a proxy in front ends the request first, the install
  goes on. While an install runs as it should, its keys are in Redis: do not import the same package again, and do
  not stop a server or the seed step, while they are there. With more than one server, wait five minutes more
  before importing the package again, because each server remembers for five minutes which libraries are installed,
  and in which patch version. A server that does not know of a new library yet refuses the import with the general
  error message; one that does not know of a new patch version installs it a second time over the first. An import or
  a seed step that meets a held lock waits up to 20 seconds. If the lock is not free by then, the import is refused
  with the general error message, and the seed step prints `seed:libraries failed` and ends with exit 1: run it again
  when the other install is done. The seed step logs `seed libraries finished` when it has succeeded.
- **A library that may be half copied.** Lumi counts a library as installed as soon as its folder holds
  `library.json`, which is written first. Three things can leave such a folder with only some of its files:
  - a server or the seed step was stopped or killed during an install. No log line says so;
  - the log line `library lock: the lock was lost while its work ran` (the lock ran out during an install because
    the server could not reach Redis for some seconds, and another server may have installed the same library
    meanwhile) or `library lock: the work passed its limit` (an install ran for more than ten minutes, was refused,
    and its lock was left to run out while the copy went on);
  - the log lines `library lock: the lock could not be released` or `library lock: the release was not answered in
    time`, if Redis was away for more than a few seconds before them. By themselves these two say only that Redis
    could not be reached, or did not answer within a second, when an install ended or when a server gave back a
    lock it did not use; the lock then runs out within ten seconds, and nothing needs doing.

  Each of these lines names the library in its `lock` field. To repair the library: stop the app on every server,
  delete the library's folder from the library volume, run the seed step again and start the app; if the
  interrupted install was an administrator's import, import that package again afterwards. The seed step alone
  does not repair it: it leaves a library whose folder is there with the same patch version as it is.
- **A library folder without `library.json`.** An install that is cut off right after the folder is made can leave it
  without this file. The service counts the library as not installed (D-238):
  - every activity that does not use the library opens, and can be saved, as usual;
  - an activity that uses it, as its content type, as a piece or through another library, is refused with status 409. A
    reader gets a page that says the activity cannot be shown right now. An author who opens, saves, copies or downloads
    it reads which library is missing. A save of an activity whose own content type is the missing library is refused
    with status 400 instead. A library only the editor needs stops the author, not a reader. Nothing is stored, so the
    activity is whole when the library is back;
  - an author who chooses, in an open form, a content type or a piece that needs the library gets no message. H5P's own
    script writes the refusal to the browser's console only, and the form goes on saying «Lastar, ver venleg og
    vent...» (Loading, please wait). A new activity of that content type cannot be saved. An activity with such a piece
    is saved, with «Lagra.» (Saved), but without the piece. A content type or piece whose own folder lacks the file is
    not offered at all;
  - the log has one warning, `a library folder without library.json is left out`, with the folder's name in `folder`.
    Each server writes it once, and again only after the folder was whole or gone, or after a restart. A server looks
    again when its list of libraries is five minutes old. One such line during an install that then finishes is
    harmless: the folder was looked at between the two writes of the install;
  - an add-on, a library that adds itself to other content types such as a display of formulas, is not known to be one
    while its file is gone. Activities then open without what it adds, and only the log line tells.

  To repair it:
  - *At once:* run the seed step again, or the import that was cut off. The install removes the leftover folder of the
    library it installs, and then installs it. The app can keep running. Activities open again at once; saving an
    activity whose content type was missing, the list of content types and an add-on can take five minutes more on a
    server that did not do the install.
  - *A library nobody installs again* is removed by hand. When `redis-cli --scan --pattern 'hvli:h5p:lock:*'` lists no
    key, delete the folders that this command prints (the library folder is `/app/apps/server/var/h5p/libraries` in the
    image):
    `find <library folder> -mindepth 1 -maxdepth 1 -name '*-*.*' -type d ! -exec test -e '{}/library.json' ';' -print`.
  - *An activity that stays incomplete* although every library is there has a stored list that lacks one: it was saved
    while the library was missing, by a version of the service that did not refuse this. Open it in the editor and save
    it; the save makes the list anew.
- **A library folder with an empty or cut-off `library.json`.** A full disk or a power cut can leave one. This is
  another fault than the one above, and neither its warning nor the seed step's repair covers it: the library counts as
  installed, but its file cannot be read. As soon as a server reads the folder anew, within about five minutes:
  - no activity can be shown to a reader, not even one that does not use the library. The answer has status 500 and the
    general message «Noko gjekk gale. Prøv igjen seinare.» (Something went wrong). From Canvas it is a page; on the
    portal's own address (`/h5p/play/…`) it is a JSON body, not a page;
  - the log has an error line for each request: `h5p request failed` with the route `/play/:contentId`, or, from Canvas,
    `LTI request refused` with the route `/lti/play` and status 500. Neither names the library's folder;
  - the list of content types fails the same way (route `/ajax`), and the download of a package is cut off (route
    `/download/:contentId`). The editor's form of an activity that does not use the library can still open;
  - the seed step stops with an error about JSON.

  This command prints every such file:
  `for f in <library folder>/*/library.json; do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f" 2>/dev/null || echo "$f"; done`.
  When no install runs (the `redis-cli` command above), delete the folder of each file it prints by hand first, and then
  run the seed step, or import the library's package again. Restart the app, or wait five minutes, before the check.
- **A package that lacks libraries it needs** is refused before anything is installed (`SEC-005`). An
  administrator reads «The package needs content types that are neither in the package nor installed …» in their own
  language, with the missing libraries named, such as `H5P.InteractiveVideo 1.27`; more than ten are cut with «…». A
  missing library can be a helper library, not only one of the ten types. The libraries the package's `h5p.json` lists
  are looked for first, so a second attempt can name others. Use a package that holds them all, or install the missing
  ones first, after the review below.
  - *With more than one server,* another server may refuse a package as lacking a library for up to five minutes after
    that library was installed; try again after five minutes.
  - *The seed step* installs the packages of its folder in an order in which each finds what it needs. When no order
    exists, it installs nothing, names the package and the libraries it lacks, or the packages that need each other,
    and ends with exit 1.
  - *Branching Scenario from H5P's own Hub* is such a package: by Lumi's notes it needs `H5P.InteractiveVideo 1.27` and
    does not hold it, so an import of it into an empty installation is refused. Run the seed step instead: the bundle's
    package of this type holds all it needs.
- **The library audit can name changes that never happened.** The rows are written before the install, so that no
  change goes unrecorded (`H5P-011`). An import that is refused because its libraries need others, or that fails during
  the install, therefore leaves a row for each library it would have added or patched, and a new attempt writes them
  again. What is installed is what the library folder holds. A package refused because its `h5p.json` lists a missing
  library, or by the secret scan, leaves no rows.

The image and its compose file are in `deploy/` ([docker.md](docker.md)). Without Docker, on a host with Node 24:
`npm ci`, `npm run h5p:fetch-core`, `npm run build`, then `npm start` (the server runs its TypeScript through `tsx`,
D-110).

**A new content-type version** (spec 00 J5 step 2; D-101's amendment on the journey tests and the Canvas half of the studio) goes to staging
first and reaches production in the same image. Nobody installs libraries by hand on a running server or from the
Hub (D-041):

1. A developer re-pins the library in `tools/h5p-libraries/libraries.manifest.json` in a pull request, with
   `node tools/h5p-libraries/fetchLibraries.mjs --resolve`, and reviews the diff. The command keeps the libraries in
   `tools/h5p-libraries/held-libraries.json` at the release named there, and takes no release younger than seven days.
   A line that starts with «check» names a new release whose git tag has no date: look up when it came out before you
   commit the manifest. When a pinned tag has been moved to another commit, the command stops; the README of
   `tools/h5p-libraries` says what to do.
   CI then runs the tests, `npm run content:check` (the patterns' library versions) and the accessibility suite on the
   player and editor of all ten types. Among the tests, the piece register's fails when the packages install a piece
   that [`tools/h5p-libraries/piece-register.json`](../../tools/h5p-libraries/piece-register.json) does not list (D-204).
   A new patch version (1.5.47 to 1.5.48) replaces the installed one, so every activity plays with it at once. A new
   minor version (1.10 to 1.11) is installed beside the old one, and an activity moves to it at its next save in the
   editor.
2. From the merged commit, build the bundle and the image ([docker.md](docker.md), *Build the image*), and note the
   image's digest.
3. **Staging:** first read the update's decision entry in [docs/DECISIONS.md](../DECISIONS.md), because an update can
   change which score an activity sends, and when. Then run steps 2–4 above with that image. The seed step installs
   only new or patched libraries, writes one library audit row for each (`H5P-011`) and logs the counts
   (`seed libraries finished`). Verify: `GET /healthz` answers 200; an author creates an activity of the changed type,
   saves it in the editor and plays it; an existing activity of that type still plays.
   The seed step never installs a lower patch version, so an older image does not bring an older library back. For
   that, stop the app on every server, delete the folder of each library the update raised (its decision entry lists
   them) as described for a half-copied library, run the older image's seed step and start the older image. A later
   seed step of the newer image installs the newer version again.
4. **Production:** run steps 2–4 above with the same image by its digest, so with the same hash-checked bundle.
   Nothing is fetched or built for production.

**Libraries come only from a bundle built in CI** (D-110's amendments on the old library builds and the build-secret scan). The bundle tool, the seed step
and an administrator's package import all scan library files for a build machine's secrets: a variable that names a
token, password or key, a URL with a password, a value shaped like a known credential, or, in a dumped build
environment, any variable the minimal build environment does not set. The scan is a guard, not a licence: an
administrator imports a package that carries libraries only to install a library that has been reviewed, and an
import the scan refuses (`upload.package.librarySecrets`, 400) has installed nothing. The review includes the piece
register (D-204): a library that would add a piece to a «Kolonne» or another of the six types that hold pieces is
entered there first, in a pull request, as offered or refused. Once installed, a piece the register refuses stays out
of the editor's list and is refused on save; any other installed piece is offered at once.

**A library storage seeded before the build fix** (the library builds' minimal environment, `buildEnv` 3, of
5 November 2026), or from packages of unknown origin, may still hold a library build that carries values from its build
machine's environment, and re-seeding does not replace it, because Lumi keeps an installed library of the same patch
version:

1. Check the storage: `npm run libraries:check` (from the repository root, or
   `node --import tsx src/h5p/libraries/libraryStorageCheckCli.ts` in the app image with the library volume mounted),
   which scans `H5P_LIBRARY_DIR` or the folder given after `--`. A relative folder is read from `apps/server`, as
   for `seed:libraries` (`npm run libraries:check -- var/h5p/libraries`); give an absolute path for any other
   folder. It needs no database and prints only library folders, files and variable names; exit 0 means clean.
2. If it names a library folder, stop the app, delete that folder from the library volume,
   or delete the whole library volume (`docker volume rm <project>_h5p-libraries` for the
   compose stack), and run the seed step again from the bundle built in CI. The seed step checks the folder again
   and fails until it is clean.
3. Library files may be cached publicly for a long time, so purge the reverse proxy's or CDN's cache for that
   library's files too, and rotate any credential whose variable name the check printed.

**Stop** with SIGTERM (`docker stop`, a Kubernetes rollout): the server stops its jobs, stops accepting connections,
closes the PDF browser and its clients, and exits 0 (or 1 if a service failed to close). Allow 30 seconds. The jobs
(the grade worker, the cleanups, the yearly purge, the hourly deletion of audit rows past 2 years) each run on one
node per interval through a lease, so nodes can be stopped and started in any order. The one thing to wait for is
a library install: do not stop a server while it installs one (*Library installs and the lock around them* above).

## 3. Configuration

Every variable is in `apps/server/.env.example` with its purpose, whether it is a secret, its default and, where it
matters, its production value; the server checks them at start-up (`apps/server/src/config/env.ts`). The groups:

| Group | Variables |
|---|---|
| Services | `DATABASE_URL`, `REDIS_URL`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`, `S3_CONTENT_BUCKET`, `S3_TEMPORARY_BUCKET` |
| Addresses | `PUBLIC_BASE_URL`, `FILES_BASE_URL`, `PORT`, `TRUST_PROXY`, `CANVAS_ORIGINS`, `EXTERNAL_MEDIA_ORIGINS`, `CAPTIONED_MEDIA_ORIGINS` |
| Canvas (LTI) | `LTI_PLATFORMS`, `LTI_TOKEN_MAX_AGE_SECONDS`, `AGS_LABEL_MODE`, `NRPS_MAX_PAGES` |
| Feide | `FEIDE_ISSUER`, `FEIDE_CLIENT_ID`, `FEIDE_CLIENT_SECRET`, `FEIDE_GROUPS_API_URL`, `ALLOWED_FEIDE_ORGS`, `ADMIN_FEIDE_IDS`, `AUTHOR_COURSE_GROUPS` |
| Keys | `PSEUDONYM_SECRETS`, `IDENTITY_HASH_KEYS`, `DATA_ENCRYPTION_KEYS`, `URL_SIGNING_KEYS` |
| Privacy | `MIN_GROUP_SIZE` (*k* = 5), `PURGE_RUN_DATE` (31 August) |
| PDF and uploads | `PDF_BROWSER_EXECUTABLE`, `PDF_MAX_CONCURRENCY`, `CLAMAV_HOST`, `CLAMAV_PORT`, `CLAMAV_TIMEOUT_MS`, `CLAMAV_TLS` |
| Support | `SUPPORT_EMAIL`: the address problem reports go to (`PROD-015`, D-156); empty, no page links to «Har du problem med HVL Interaktiv?», and the report page says reporting is not set up |

Never set `PDF_ALLOW_NO_SANDBOX` or `CLAMAV_ALLOW_UNSCANNED_UPLOADS` in production, nor `AWS_ENDPOINT_URL_S3`,
`AWS_ENDPOINT_URL`, `CLAMSCAN_*` or `CLAMDSCAN_*`; do not mount an AWS config file into the container.

## 4. Secrets and their rotation

Make every key with `openssl rand -base64 32`, keep it only in the secret store, and restart every node after a
change. A key ring is `id=base64,…` with the current key first; the three-step rotation never stops the service.

| Secret | Rotation |
|---|---|
| `IDENTITY_HASH_KEYS` | (1) Add the new key second, restart every node; (2) move it first, restart every node; (3) remove the old key at least 13 months later. A ring without a key cannot find the accounts hashed with it |
| `DATA_ENCRYPTION_KEYS` | The same three steps; start-up re-encrypts the LTI tool private keys; remove the old key no earlier than 31 days after step 2. Sessions and access tokens need it only 12 hours (D-056), but a grade job keeps the learner's `sub` encrypted with it until 30 days after the job stopped (D-104), and a job whose key is gone fails as `subject-unreadable` (the learner's next scored play sends again) |
| `URL_SIGNING_KEYS` | The same three steps; remove the old key at least 13 hours 5 minutes after step 2 (the longest file grant) |
| `PSEUDONYM_SECRETS` | One secret per academic year, never changed during its year (every learner key of the year comes from it). Add next year's before 1 August; destroy the ended year's after its purge ([yearly-purge.md](yearly-purge.md), step 4) |
| `FEIDE_CLIENT_SECRET` | Make a new one in Feide's customer portal, set it, restart, then revoke the old one |
| Database passwords | `ALTER ROLE … PASSWORD` for the role, update its URL in the secret store, restart ([database-roles.md](database-roles.md)) |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Make a new key at the provider, set both, restart, revoke the old one |
| Redis password | In `REDIS_URL`; change it at Redis and in the secret store together, then restart |

The LTI tool's key pair per Canvas is made and stored by the server (encrypted with `DATA_ENCRYPTION_KEYS`, D-056).
Replacing the pair itself is not automated; if it may have leaked, treat it as an incident (section 7).

### 4.1 The operations calendar

The dates on which something falls due: a certificate, a Feide client secret or a Canvas key that runs out, and the
yearly steps above. HVL IT keeps this table; the weekly facts read it every Monday (`NFR-009`, D-185) and list a date
under «Needs a decision» when it has passed or is within 30 days, and under «Watch» within 60 days. Write a date as
`YYYY-MM-DD`, or a yearly day as `yearly MM-DD, done YYYY`. **Dates and what falls due only, never a secret or a
key.** When a one-off step is done, change its date to the next one; when a yearly step is done, change its `done` to
the year it was done. A yearly step falls due on its day the year after its `done` year, and once that day has passed it
stays under «Needs a decision», also after New Year, until its `done` names a later year. A date the weekly facts
cannot read (`15.12.2026`, a yearly row without its `done` year, a `done` year still to come) is also listed under
«Needs a decision» until the row is corrected, so a typing error cannot hide a date (D-188).

| Date | What falls due | Who |
|---|---|---|
| yearly 08-01, done 2026 | Next academic year's `PSEUDONYM_SECRETS` added (above); nothing to do in 2026, before the service is deployed | HVL IT |

## 5. The yearly purge and data-subject requests

Both CLIs are the server's own scripts: run them from `apps/server`, with the server's environment.

- **Yearly purge** (`DATA-003`, D-107): it runs by itself on `PURGE_RUN_DATE`. Before the day,
  `npm run --silent privacy:purge -- --dry-run`; after it, check the audit event and destroy the year's pseudonym
  secret. All steps: [yearly-purge.md](yearly-purge.md).
- **Data-subject requests** (`DATA-008`, D-108): access with `npm run --silent --logs-max=0 privacy:dsr -- export
  --operator <feide-id>`, erasure with `erase` (a dry run) and then `erase --confirm`, only on the DPO's case.
  All steps: [data-subject-requests.md](data-subject-requests.md).
- **A staff member who leaves HVL** (Q27, R28): an admin opens `/admin`, finds their activities by their name, and
  hands each to a colleague who will look after it, or archives it (`PROD-016`, `PROD-017`, D-181, D-182). The
  previous owner loses the activity; an archived one is removed 30 days later. Who does this, and when, is HVL's
  routine to decide.
- **A picture, video or sound must go for good**, for example because a person in it did not agree to it. Whoever may
  edit the activity does this, with an administrator of the database; they need the activity's address, not the person's
  name (D-235).
  1. Before the file is removed, the administrator notes its name and hash:
     `SELECT filename, sha256, size, "removedAt" FROM "H5PContentFile" WHERE "contentId" = '<the activity's ID>';`. If the
     file is removed already, its row is there for about a day more, with the time of the removal in `removedAt`. A
     picture that was cropped in the editor has two rows, one for the cropped picture and one for the whole: note both.
  2. The author removes the file in the editor and presses «Lagre» (Save). Learners and downloads no longer get it.
     Cropping a picture is not enough: H5P's editor keeps the whole picture beside the cropped one. Remove it, and upload
     a picture that was cropped outside H5P.
  3. See that nobody else has the activity open in the editor. A form that was opened before still names the file, and
     when it is saved, the file is back, also for learners. The author of such a form is asked first, because somebody
     has saved since, but the question does not name the file, and «Lagre likevel» (Save anyway) brings it back. Ask
     co-authors to choose «Avbryt» (Cancel) and close the form.
  4. Look again the next day, 26 hours after the save or later. The activity must still be without the file. By then the
     hourly clean-up has deleted it, and the query in point 1 gives no row for it. A row with a time in `removedAt` means
     that it is not deleted yet (section 7, «The clean-up of removed files»). If the service has gone back to an older
     version since the removal, a missing row does not show that the file is gone: look for the object with the activity's
     ID and the file's name in the content bucket, and delete it there when the activity is without the file (section 2).
  5. A copy in another activity is a file of its own and must be removed there in the same way: activities made with «Lag
     ein kopi» (Make a copy) or «Lagre som ny versjon» (Save as a new version), and those a piece was pasted into. The
     same file has the same hash: `SELECT "contentId" FROM "H5PContentFile" WHERE sha256 = '<the hash>';` lists the
     activities that hold it; run it for each hash you noted. For 24 hours after the removal a colleague who may copy the
     activity and has seen the file can still make a copy, so ask again the next day.

  Archiving the activity hides it at once and keeps its files for 30 days. Backups keep the file for up to 30 days more;
  after a restore from one, do this again. A package somebody has downloaded is outside the service.

## 6. Backups and the restore drill (`NFR-002`)

A backup is one folder `hvli-backup-<UTC time>` with the database (`pg_dump` custom format), every object of the
content bucket under its SHA-256, `MANIFEST.json` (each table's row count, each object's key, size and hash) and
`SHA256SUMS` over every file. Not in it: the temporary bucket (editor uploads of the last twelve hours) and the H5P library
folder, which the seed step installs again from the bundle; a library an administrator installed by hand needs that
volume copied too. A backup holds pseudonymised learner rows: its folder is for its owner only (0700, files 0600).
Keep the local backup folder (`--out`) on an encrypted volume as well, and restore from the off-server copy, whose
tool (e.g. restic) authenticates it: `SHA256SUMS` shows that no file changed by accident, but someone who can write
the folder can change a file and its sum together.

**Daily backup** (HVL schedules it, e.g. a systemd timer or a Kubernetes CronJob at 02:17), with the migration
role's `DATABASE_URL` (the app role cannot read `_prisma_migrations`) or a backup role with `pg_read_all_data`, and
the server's `S3_*` variables:

```sh
npm run --silent ops:backup -- --out /srv/hvli-backups          # keeps 30 days (--keep-days)
npm run --silent ops:backup-verify -- --from /srv/hvli-backups/hvli-backup-20261105T021700Z
```

It prints one JSON line, e.g. `{"backup":"hvli-backup-20261105T021700Z","tables":23,"rows":…,"objects":…,
"objectBytes":…,"removedExpired":1}`, and exits 1 with `{"error":…}` on standard error when a step fails; a failed
run leaves no folder behind. A run that is killed (a scheduler's time limit, a reboot) leaves a hidden
`.hvli-backup-<time>.partial` folder; the next backup removes it once it is a day old, so it never outlives the
retention. Then copy the complete folder, encrypted, to the off-server backup storage (HVL's tool, e.g. restic, in
the EEA) and keep 30 days there too.

**Restore drill, once per semester** (and the same steps for a real restore):

1. Create a new, empty database and set it up with the roles script ([database-roles.md](database-roles.md):
   from `apps/server`, `npm run --silent db:roles -- roles` as the administrator), and a new, empty content bucket.
2. Check the backup: `npm run --silent ops:backup-verify -- --from <backup folder>` must print `"problems":[]`.
3. Restore with `DATABASE_URL` set to the new database as `hvli_migrator` and `S3_CONTENT_BUCKET` to the new bucket:
   `npm run --silent ops:restore -- --from <backup folder>`. It refuses a database or a bucket that is not empty, and
   a backup whose files changed. It prints `{"restored":…,"tables":…,"rows":…,"objects":…,"tablesDiffering":0,
   "differingTables":[],"objectsDiffering":0,"contentFilesMissing":0,"ok":true}` and exits 0 only when every count
   and hash matches. `differingTables` names the tables whose row counts differ from the backup's; a backup made
   before 2026-11-22 can name a table whose texts hold a Unicode line separator although nothing is lost (D-132):
   compare that table's count with the source, and take a new backup.
   `contentFilesMissing` above 0 with nothing else differing means that a file in use at the dump was deleted before
   the bucket was copied (the backup takes the database first), for example because its activity was deleted: that file
   is not in this backup; note it in the log. A file that a save had removed from its activity is not counted, because
   the hourly clean-up may delete it while the backup runs and no activity uses it (D-235).
4. From `apps/server`, as `hvli_migrator` (the restore made it the owner of every table and view, as after a
   migration): if an older version of the service made the backup, bring the database up to this one with
   `npm run --silent db:roles -- views-down` and `npx prisma migrate deploy`, because the service reads and writes
   columns the backup lacks. Then `npm run --silent db:roles -- grants` and the seed step, and start one node against
   the restored database and bucket: `/healthz` answers 200, and a teacher opens an activity and its Innsikt tab.
5. After a **real** restore, the DPO's erasures since the backup are re-run
   ([data-subject-requests.md](data-subject-requests.md), "After a restore from backup"), and, from `apps/server`,
   `npm run --silent privacy:purge -- --dry-run` shows whether rows of an ended academic year came back; if so, run
   the purge again ([yearly-purge.md](yearly-purge.md), step 3). A picture, video or sound that was removed for good
   since the backup (section 5) is removed again.
6. For a drill, drop the drill database and bucket afterwards.
7. Write the drill log: date, who, the backup's name, the restore's JSON line, how long each step took, and what
   went wrong. No personal data is needed. The tested round trip (seed, back up, wipe, restore, compare) is
   `tools/ops/test/backupRoundTrip.test.mjs` (`[NFR-002]`); `tools/ops/test/backupRestoreChecks.test.mjs` shows that
   the restore reports a difference and refuses a bucket that is not empty.

## 7. Monitoring and incidents

**Health:** `GET /healthz` answers 200 `{"status":"ok"}`, or 503 `{"status":"unavailable","failing":["database"]}`
(or `redis`) when one does not answer in 2 seconds; it is never cached and needs no login. Poll it every 5–10 s
with a time limit of a few seconds, and take a node out of rotation on 503 or when it does not answer: a server
that stands still answers nothing (D-144; the app stack's own check is in [docker.md](docker.md)). While Redis
cannot be reached, requests that need it fail at once with a 500 and `redis connection error` lines repeat until it
is back; nothing is kept to be sent later.

**Request log** (`NFR-006`): one JSON line per request, `msg: "request"`, with `requestId`, `method`, `route` (the
pattern, e.g. `/api/content/:contentId`, never the path or the query), `status`, `durationMs`, and `aborted: true`
when the answer was not sent to its end: with no `error` line at the same moment the reader left (a closed page, a video moved to another place), unless the line `a stored file changed while it was read` stands beside it (below); with an `error` line the server or a service it uses had a fault (D-226). A download of an activity as a package that a fault cut short has one `error` line whose `err.type` is `PackageFailedError`; its `err.reason` is one word that says why: `content-file-missing` or `library-file-missing` can mean that a file was removed, or a content type updated, while the download ran, and the person downloads again; any other word is the storage's or the system's own name for its fault, or `unknown` (D-227). An `info` line `a stored file changed while it was read`, with `storage` (`content` or `temporary`), means that a file was replaced or removed while someone read it. For `content` it is usually because the hourly clean-up deleted a file that a save had removed a day before, or because its author uploaded it again under the same name; for `temporary` because the upload was deleted after its twelve hours (no save deletes an upload, D-233). That reader's answer was cut, and a browser that asks again gets the new file or a 404. The same line can come from a save or a duplicate that was copying the file at that moment: either fails as a whole with its own `error` line, and the person saves or copies again. It is ordinary use and needs no alert. A package download that meets it also has its `error` line, with the reason `stored-file-changed`, and the person downloads again. Such lines at times when nobody saves can mean a storage that does not keep one ETag for an object (section 1; D-228). Many `aborted` lines with a long `durationMs` on the file routes at once can mean a slow file storage. The `X-Request-Id` of the proxy (a UUID or 32 hexadecimal digits) is kept, so the two logs can be matched.

**What an error line holds** (D-229): an error is written by a fixed list of its fields under `err`: `type` (its class name); `code`, `errorId`, `reason`, `status` and the like, each only as a number or one short word; `address` and `port` of a service that did not answer; and `stack`, the places in the program where it was raised, when they can be told apart from the message. A database error has its codes only. A message is there only when this repository's own code wrote it. File names, paths and the words of a package are left out on purpose, because an author chooses the names of their files. What the line leaves out is found by number: the `error` line that says a request failed carries its `requestId`, the same as its request line and the proxy's log; and an error that is logged as the file storage gave it carries `storageRequestId`, the storage's own number for the request, with which its operators find the object in the storage's log.

**A save that was not stored** (D-230): an `error` line whose `err.type` is `SaveNotStoredError` means that a file of the activity could not be copied while an author saved. The stored activity is as it was, the author was asked to try again, and their form and uploads are still there. `err.reason` says why in one word: `stored-file-changed` when a file was replaced or removed while it was copied, else the storage's, the database's or the system's own name for its fault, or `unknown`. A storage or a database that fails now and then becomes visible in these lines; when they repeat, look at the service the word names. A copy that could not be made («Lag ein kopi», «Lagre som ny versjon») has `err.errorCode` `hvl:duplicate-failed` and the same kind of word in `err.reason`; there `emptied`, `paste-path-left` and `file-missing` mean that the copy was made without one of its files and was removed again.

**An author says that a picture, video or sound is gone** (D-237): a file that no longer exists is no fault. The save is stored, the editor page lists the pieces that are without their file, and the author chooses the file again; «Lagre som ny versjon» (Save as a new version) makes no new version until then. Nothing is logged about it at the normal level, because a refusal is a debug line with its code (`hvl:copy-files-gone`). The usual reasons are a form that was opened, or a piece that was copied, long ago: an upload is kept for twelve hours and a removed file for a day. The `warn` line `missing files could not be looked for after a save` means that the save is stored but the author could not be told whether a file is missing, because the database did not answer; `kind` is the class of the error. When authors lose files they have just uploaded, look at the clock of the server and at the lifetime rule of the temporary bucket.

**The clean-up of removed files** (D-235): every hour one server deletes the files that saves removed from activities more than 25 hours before, and writes the `info` line `removed file clean-up done` with the counts `deleted`, `kept` (files an activity names and has again), `busy` (activities that a save, a publish or a deletion held for more than 30 seconds) and `failed`. Busy and failed activities are tried again at the next run. The `error` line `removed file clean-up failed for an activity` gives the first activity (`contentId`) that met a kind of failure in that run, with the fault under `err`; the other activities that failed in the same way are only in the count. One such line needs no work when the next run has `failed: 0`; when it repeats, look at the service that `err` names. The `warn` line `removed files could not be deleted after a save`, with the `kind` of the fault, comes from a save, which is stored all the same; the next save of that activity, or the clean-up, deletes them.

Watch the API's p95 (`NFR-001`: ≤ 300 ms) and the rate of 5xx answers. Alert also on every `error` line, on `retention purge` and `audit retention` lines that are not `done` (`audit retention done` carries the rows deleted per audit table; a failure after rows were deleted names their counts in the error, D-157), and on the start-up warning `pseudonym secrets of purged academic years are still configured`. A `fatal` line means the process has ended with exit code 1 (a fault nothing handled, or a start that failed); the fault itself is in that line, written by the same list, and nothing is printed outside the log (D-133). In production the start-up warning `not in production mode` must never appear, nor, behind a proxy, `TRUST_PROXY is 0` (D-153).
The start line `memory limits` gives the container's limit and what the server may use, in MiB; alert on the two
warnings that can follow it (`the container has no memory limit`, `the memory limit is below what the server may
use`). A container that restarts by itself has ended its process: look for the `fatal` line before the restart, or,
when there is none, for the kernel's out-of-memory record on the host (D-134). The warning `the server stood
still: its event loop did not run` gives the longest standstill of the last 10 seconds in `standstillMs`: one long
piece of work held every request for that time. The request log of the same moment (the request with the long
`durationMs`) names the route; alert on the line when it repeats (D-144).

**Incident steps:**

1. Find the scope: `/healthz` and its `failing` list, the request log by `route` and `status`, one case by
   `requestId`. Log lines hold no personal data, so they can be shared within the incident team.
2. A secret may have leaked: rotate it at once (section 4); for `URL_SIGNING_KEYS` and `IDENTITY_HASH_KEYS` the
   old key can leave the ring early, at the price of refused file URLs or second accounts.
3. Personal data may have leaked or been lost: tell HVL's data protection officer the same day. The DPO decides on
   the 72-hour notice to Datatilsynet; operations give the facts (what, when, which tables), not names.
4. The database or the content bucket is lost or damaged: stop the nodes, restore (section 6, steps 1–5), start.
5. Malware found or ClamAV down: [clamav.md](clamav.md) (uploads are refused while clamd does not answer).
6. Grades stop reaching Canvas: the teacher's grade-sync view shows failed and orphaned jobs; check `CANVAS_ORIGINS`
   and the Canvas developer key; the worker retries for 24 hours.
7. Afterwards: write a short incident note (cause, time line, fix) without personal data, and add a test that fails
   without the fix.

## 8. The load test (`NFR-001`)

`NFR-001`: the activity page interactive in ≤ 3 s at p95 with 200 concurrent learners on one node; API p95 ≤ 300 ms.
The harness in `tools/load/` (D-114) starts the server as one node with a mock Canvas, the ten real content types and
QuestionSet's example, in a database of its own, and runs k6 2.3.0 (pinned by digest) against it: each learner
launches from Canvas, loads the player page with every script and stylesheet, sends the xAPI batches and state saves
of an answered activity, and starts again. It needs Docker, the services of `docker compose up -d` and the real
content types (`npm run h5p:fetch-libraries`).

**Warning:** the root `docker-compose.yml` is for development and tests. Its PostgreSQL has a fixed password and its
Redis none; it publishes them and the S3 emulator on 127.0.0.1 only (D-110's hardening amendment), but
every user and process on the node can still reach them. Never run it on a node that holds real data or serves
users, never change its ports to another interface, and run the full load test on a production-like node of its
own; afterwards remove the services and their data with `docker compose down -v`.

```sh
npm run load:smoke                      # 20 learners for 30 s (about the request rate of 60 learners)
npm run load:full -- --out /srv/load    # 200 learners: 60 s up, 10 min, 30 s down (HVL, on a production-like node)
```

Exit code 0 means every threshold passed, 99 that one failed. The folder holds `summary.txt`, `summary.json` and
`rows.json` (the rows the load stored, counts only). The smoke's whole output (from `HVL Interaktiv load test`) on
2026-11-05 in the development sandbox (4 CPUs, every service on the same machine), on the code of commit `f361f16`; earlier
runs of the same code gave a `hvli_player_ready` p95 of 1 136 to 1 351 ms and an API p95 of 22 to 38 ms, and a run
with the API limit set to 5 ms ended `FAIL` and exit code 99:

```text
HVL Interaktiv load test (NFR-001), profile smoke: 20 learners, 41 s
Thresholds (all passed):
  PASS  hvli_player_ready p(95)<3000: 1506 ms
  PASS  http_req_duration{kind:api} p(95)<300: 22 ms
  PASS  http_req_failed rate<0.01: 0.00 %
  PASS  checks rate>0.99: 100.00 %
Also measured:
  hvli_launch (login to redirect, less the mock Canvas): p95 425 ms
  hvli_player_ready: median 82 ms, max 1589 ms
  http_req_duration{name:lti-play}: p95 234 ms, median 13 ms
  http_req_duration{name:xapi}: p95 43 ms, median 10 ms
  http_req_duration{name:state}: p95 15 ms, median 7 ms
  http_req_duration{kind:asset}: p95 44 ms, median 3 ms
  http_req_duration{kind:launch}: p95 217 ms, median 9 ms
  http_req_duration{kind:mock}: p95 67 ms, median 1 ms
Visits: 60 (1.45/s), requests: 6180, checks passed: 100.00 %
Bytes per visit (page, scripts, styles): 1496 KiB
load smoke: rows the load stored {"xapiStatement":360,"h5PUserData":20,"ltiPlacement":1,"identity":20,"user":21}
load smoke: k6 exited with 0; summary in <output folder>/summary.txt
```

Not measured by k6: the browser's own work (parsing, running H5P) and Fast 4G's latency and bandwidth. The page and
its scripts are about 1.5 MiB per empty-cache visit, sent uncompressed by the app, so the proxy must compress them
(section 9). The full run's output goes into PROGRESS.md like the smoke's.

## 9. Deployment checklist

Tick every line before the first learner, and again after a change of hosting:

- [ ] `NODE_ENV=production`, and the server starts without a refusal: the first log line (`deployment locations`)
      says `"mode":"production"`, no `not in production mode` warning follows, and from outside
      `GET /api/docs` answers 404 (it exists only outside production).
- [ ] `DEBUG` and `NODE_DEBUG` are unset (production refuses to start with either: their output goes around the
      logger).
- [ ] `NODE_TLS_REJECT_UNAUTHORIZED` is unset (`0` turns off the certificate check of every connection the server makes);
      an internal certificate authority goes in `NODE_EXTRA_CA_CERTS`.
- [ ] `HSTS_INCLUDE_SUBDOMAINS` stays `false` until IT has confirmed that every name under the server's host name
      is served over https only; then set it to `true` (browsers keep the rule for a year).
- [ ] Every key and secret is new and random (section 4), stored only in the secret store, and `PSEUDONYM_SECRETS`
      holds the current academic year (and next year's before 1 August).
- [ ] `DATABASE_URL` is the `hvli_app` role with `sslmode=verify-full`; the migration URL is used only by the migrate
      step ([database-roles.md](database-roles.md)).
- [ ] `REDIS_URL` is `rediss://`; `S3_ENDPOINT` is `https` (or empty for AWS); `PUBLIC_BASE_URL` and
      `FILES_BASE_URL` are `https`.
- [ ] The database, Redis and the storage are in the EEA; the start-up line `deployment locations` names the
      expected hosts and region (`DATA-004`).
- [ ] The database, Redis, both buckets and every copy of the backup are encrypted at rest. Whoever runs each of them
      has confirmed it: the server checks that its connections are encrypted, but cannot see whether a disk is
      (`DATA-004`).
- [ ] `S3_CONTENT_BUCKET` and `S3_TEMPORARY_BUCKET` are plain bucket names (never an access point or Outposts ARN),
      without public access; the temporary bucket has a 1-day lifecycle rule.
- [ ] No AWS config file is mounted, and `AWS_ENDPOINT_URL_S3` and `AWS_ENDPOINT_URL` are unset.
- [ ] The storage answers a read of a part of an object as section 1 asks: one large uploaded file (a video) was
      played, paused and played on through the service against the production storage, and the log has no `error`
      line and no `a stored file changed while it was read` line from it (D-228). If either line appears, large
      files are cut for readers: do not open the service, and settle with the storage's operator which point of
      section 1 it does not meet.
- [ ] One upload and one deletion went through against the production storage: an author uploaded a picture to an
      activity, saved, removed the picture and saved again. At least 26 hours later the log line `removed file clean-up
      done` has counted it under `deleted` with `failed: 0`, and the object is gone from the content bucket (section 7).
      A storage that refuses to delete stops nobody's work, so only the log would tell.
- [ ] A file just under 50 MB, the largest the service takes, was uploaded in the editor through the reverse proxy from
      an ordinary network. The proxy must let a request of that size through, with some room for the form around the
      file, and give it enough time: the server itself allows one request up to five minutes to arrive (Node.js's own
      limit), and answers only when the file is scanned and stored. nginx, for example, takes 1 MB and waits
      60 seconds for an answer unless it is told otherwise.
- [ ] The reverse proxy has two limits for each client address, both with room for the many people who can share one
      campus address: how many requests it may send to login, launch and uploads (`/auth/feide/*`, `/lti/*`, `/h5p/ajax`; the app's own limits are only a backstop, threat model T-111), and how many connections it may hold
      open to the files origin, which keeps one address from using the connections and memory that everyone shares
      ([docker.md](docker.md), «memory limit»; D-228). The proxy does not cut an answer for being slow or paused.
- [ ] The reverse proxy: TLS for both names; its access log leaves out the query string (a few routes accept
      `?ltik=`, which the server keeps out of its own log but cannot remove from the proxy's, `NFR-006`) and masks the grant in a file address, the path segment after `/h5p/files/`, `/h5p/editor-files/` and `/h5p/uploads/` (for 12 to 13 hours it opens those files; D-058, D-153); it passes
      its request ID as `X-Request-Id` (a UUID or 32 hexadecimal digits); `TRUST_PROXY` is the number of proxies in
      front (usually 1), and the LTI and Feide login ceilings count by the client address it gives (D-141, D-150), and the
      start line `reverse proxies trusted` shows it, with a warning when production has 0 (D-153); it compresses scripts and stylesheets (gzip or brotli).
- [ ] The reverse proxy answers a request whose headers are too large with a page that tells the person to clear
      the site's cookies: cookies that other `hvl.no` sites set for the whole domain can cause it (threat model
      T-43).
- [ ] `CANVAS_ORIGINS` names HVL's Canvas hosts; `LTI_PLATFORMS` matches the Canvas developer key.
- [ ] `ALLOWED_FEIDE_ORGS` and `ADMIN_FEIDE_IDS` are set; an LTI launch never makes an administrator.
- [ ] Feide's proof of login (the ID token) holds the name and the Feide ID, as the privacy page says, and no e-mail
      address. In Feide's customer portal the attribute group `email` is not authorised for the service. At the first
      real login, the person who logged in checks their own token: open the browser's developer tools on the network
      view with the log kept between pages, choose «Logg ut» (Log out), and find the request to Feide's logout address.
      Its `id_token_hint` is the token. Decode the middle of its three parts (base64url) on that computer, never on a
      website. It must have `name` and `https://n.feide.no/claims/eduPersonPrincipalName` (the Feide ID, which looks
      like an e-mail address and is not one), and no field called `email`. Do not save or send the token. The
      service's own log never shows it. If there is a field called `email`, do not open the service until Feide's
      registration has been corrected (`AUTH-004`, D-249).
- [ ] The files origin (`SEC-004`): a DNS name and a TLS certificate for `files.<host>` (or `FILES_BASE_URL`, a
      separate registrable domain if HVL prefers, Q5); the proxy sends both host names to the same server and passes
      `Host` on, and behind `TRUST_PROXY` it sets `X-Forwarded-Host` itself rather than forwarding the client's;
      people open the app at exactly `PUBLIC_BASE_URL`, the one origin the files origin allows (CORS). Every uploaded file, in the player and the editor alike, comes from the files origin (D-153).
- [ ] The linking of a teacher's Canvas and Feide accounts is on (`"feideLinking": true` on the platform's entry in
      `LTI_PLATFORMS`), and it was turned on only after a launch in the test Canvas had shown that Canvas sends the
      teacher's Feide ID (Q4, D-063; step G1 of [canvas-acceptance.md](../handoff/canvas-acceptance.md)). While it is
      off, nothing a teacher makes in the portal reaches the list in Canvas.
- [ ] One real Panopto video (HVL's video service) played in an «Interaktiv video» (Interactive Video) that a test
      student opened from Canvas, and it is written down whether the student had to sign in to Panopto inside the frame
      (Q39). `EXTERNAL_MEDIA_ORIGINS` names HVL's Panopto address: while it is empty, no video from outside plays.
      `CAPTIONED_MEDIA_ORIGINS` names it too only if every video there has captions.
- [ ] ClamAV: `CLAMAV_HOST` is set, `CLAMAV_TLS=true` unless clamd is on the loopback (its TLS proxy presents the
      certificate for `CLAMAV_HOST` without SNI), no `CLAMSCAN_*` or `CLAMDSCAN_*` variable is set; clamd has
      `AlertExceedsMax yes` and `AlertEncrypted yes` (required: without them clamd answers "clean" for files it did
      not scan in full; `clamconf -n` shows both), `StreamMaxLength` at least 50 MB and `MaxScanTime` no higher than
      `CLAMAV_TIMEOUT_MS`, `MaxRecursion` at its default; the clamd settings check (`npm run clamd:check`, or
      `clamdCheckCli.ts` in the image, [clamav.md](clamav.md)) ends with `"proven":true`, and the server log has no
      `error` line with reason `clamd-settings`; a password-protected PDF upload is refused; signatures update daily; and the content
      bucket is scanned once if files were stored before scanning was on ([clamav.md](clamav.md)).
- [ ] The content types come from a bundle built in CI, and `npm run libraries:check` passes on the library
      volume (a storage seeded before the build fix needs the library folder the check names deleted first,
      section 2).
- [ ] The app container runs as uid 10001 with the seccomp profile in `deploy/seccomp/` ([docker.md](docker.md)); never
      `PDF_ALLOW_NO_SANDBOX`.
- [ ] The app container has a memory limit of at least 4 GiB (or a smaller heap with it, [docker.md](docker.md))
      and is restarted when its process ends; the start line `memory limits` is followed by no warning.
- [ ] The daily backup runs, its copy reaches the off-server storage, and a restore drill has passed (section 6).
- [ ] `SUPPORT_EMAIL` is a shared HVL mailbox, not a person's address, and someone named reads it and follows HVL's
      rules for keeping e-mail (`PROD-015`, DPIA input R44); without it, no page offers the problem report.
- [ ] `/healthz` is monitored, the logs reach the log store, which keeps them 30 days, and the alerts of section 7
  are set.
- [ ] The full load test has passed on a node like production (section 8), and its services were removed afterwards.
- [ ] The root `docker-compose.yml` runs on no production node (section 8).
