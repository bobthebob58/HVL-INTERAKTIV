# Runbook: the Docker image, the app stack and its smoke test

| | |
|---|---|
| **Requirements** | `NFR-007` (Docker images and compose for local and staging use, a compose smoke test in CI), `MAPPE-004` (the mappe PDF in the image), `SEC-006` (uploads scanned in the stack), `SEC-004` (files origin in the stack), `H5P-001`, `H5P-003` |
| **Decisions** | D-110 and its amendments on probe P3, on the image, the app stack and its smoke test, and on their integration; D-096 (Chromium for the PDF); D-109 (database roles) |
| **Files** | `deploy/Dockerfile`, `deploy/Dockerfile.dockerignore`, `deploy/compose.app.yml`, `deploy/seccomp/`, `deploy/smoke/`, `tools/h5p-bundle/`, `tools/deploy-check/`, `.github/workflows/docker.yml` |
| **Who** | Developers (local), CI (every pull request), HVL operations (staging and production, Q5) |

## What the image holds

One multi-stage `deploy/Dockerfile`, built from the repository root. Only its last stage, `runtime`, is tagged:

| Part | From | Checked by |
|---|---|---|
| Ubuntu 24.04 and Node 24 | `ubuntu:24.04` and `node:24-bookworm-slim`, both by digest | The digests in the Dockerfile (`tools/deploy-check`) |
| Production dependencies, `tsx` among them | `npm ci` from the lockfile, with `.npmrc` (an install script outside `allowScripts` stops the build, D-145), then `npm prune --omit=dev`; `tsx` is a dependency of `apps/server` (D-110 integration amendment), `prisma` stays as `@prisma/client`'s optional peer | The build fails if `tsx`, `prisma` or `playwright-core` is missing |
| The server's TypeScript, the Prisma client, the built web app, the tokens and the theme | The repository | The build (`prisma generate`, `npm run build`) |
| H5P core 1.28.0 and the pinned editor | Build context `h5pcore` (`apps/server/h5p`, from `npm run h5p:fetch-core`) | Every file against the committed hash lists, in stage `inputs` |
| The ten content types | Build context `h5pbundle` (from `tools/h5p-bundle`) | Their `SHA256SUMS`, the ten names and the build-secret scan, in stage `inputs` (its rules file, `apps/server/src/h5p/libraries/libraryBuildSecrets.ts`, is copied there too); the seeder checks the hashes and scans each package again, then scans the library volume |
| Full Chromium 161 (`chromium-1260`) | Playwright 1.66.1's download host, or build context `pwbrowsers` where that host is refused | `chrome --version` and its SHA-256, printed by the smoke test |
| Chromium's system libraries, `fonts-dejavu-core`, `tini` | Ubuntu's archive (`install-deps chromium`) | The PDF check (æ, ø and å embedded) |

The server runs as `hvli` (uid and gid 10001) under `tini`, as `node --import tsx src/server/main.ts` in
`/app/apps/server`. The code is root's and read-only to it; it owns only `apps/server/var/h5p/libraries` (mount a
volume there) and `apps/web/.next/cache`. The image's defaults are `NODE_ENV=production`, `WEB_APP=prod` and
`PORT=3000`; everything else comes from the environment (`apps/server/.env.example`). No secret is in the image.

**SVG files are not accepted, so the server has no SVG cleaning worker any more (D-155).** An author who uploads
one, or imports a package that holds one, is told to use PNG. The worker thread of D-119, its start-up log line
and its 512 MiB in the memory budget below are gone.

**The container needs a memory limit and a restart rule (D-134).** After a fault nothing handled, the server writes
one `fatal` line and ends its process (D-133); a restart rule starts it again. A memory limit keeps one runaway
process from taking the machine. It must be large enough: past its own heap limit Node says «JavaScript heap out of
memory» before it stops, but a process past the container's limit is stopped by the kernel without a line in its
log. What the server may use, in MiB:

| Part | MiB | From |
|---|---|---|
| The heap limit Node chooses | 560 at 1 GiB, 1 120 at 2, 1 728 at 3, 2 240 at 4 GiB and above | Measured in the image (Node 24) |
| The server outside its heap (code, buffers) | 256 | About 500 MB resident in all when idle, measured with the idle SVG worker of D-119 in it; not measured again, so not lowered (D-155) |
| Chromium for the PDF export | 256, and 128 for each further export at once (`PDF_MAX_CONCURRENCY`, default 2) | 246 MB measured for one |
| The temporary folder, when it is kept in memory (a tmpfs) | Its size: 512 in the app stack | Counts against the container |
| Readers who wait in the middle of a large uploaded file (a paused video, a slow line) | Not in the sum below: about 1 for each such reader, outside the heap, and a few for a package download that is not taken | The server keeps one piece of the file for a reader who waits and gives it back when they leave; measured (D-228) |

With the defaults that is 2 240 + 1 152 = 3 392 MiB, and **the app stack sets 5 GiB** (`mem_limit` and
`memswap_limit`, so no swap beyond it). Before D-155 the sum was 3 904 MiB and 4 GiB was the least limit that fit
while Node chooses its own heap; the runbook still asks for at least 4 GiB. Of the sizes measured above, 3 GiB is
now the smallest that fits (1 728 + 1 152 = 2 880 MiB). A smaller container needs a smaller heap as well: start
Node with `--max-old-space-size=<MiB>` so that the heap and 1 152 MiB fit. The server works the same sum out at start and writes it as the line `memory limits`
(`containerLimitMb`, `heapLimitMb`, `besideHeapMb`, `neededMb`); a `warn` line follows when production has no
limit at all, or when the limit is below the need. Inside the heap the largest pieces of work wait their turn: at
most two insight views (about 100 MB each) and eight saved states are handled at the same time.

The sum has no share for readers who wait in a large uploaded file. The server fetches such a file from the
storage in pieces and asks for the next piece only when the reader has room, so a reader who waits keeps no
connection to the storage and files keep working for everyone else (D-228). Keep room above the sum. HVL's IT
sets a limit on open connections for each client address at the reverse proxy, so that no single address can keep
many readers waiting ([runbook.md](runbook.md), section 9).

The app stack has `restart: unless-stopped`: a server that ended its own process comes back, and a stop by hand
(`docker compose stop`) stays a stop. Kubernetes and OpenShift restart a stopped container by default; set the
memory limit there too (`resources.limits.memory`). The steps that run once (`buckets`, `migrate`, `seed`) must
have no restart rule.

**A server that stands still must lose its "healthy" mark soon (D-144).** The app stack's health check asks
`/healthz` every 5 seconds, gives a try 3 seconds, and marks the app unhealthy at the third failed try in a row,
about 25 seconds after the server stopped answering; failed tries in the first 120 seconds after a start do not
count. Docker itself only sets the mark: it does not restart an unhealthy container. Whatever routes requests (a
load balancer, Kubernetes or OpenShift with a readiness and a liveness probe on `/healthz`) should use the same
short limits and decide whether a server that stands still is taken out of rotation or restarted; the server does
not restart itself. When it runs again it writes `the server stood still: its event loop did not run` with
`standstillMs` (runbook §7).

**No code is run from a writable folder (D-144).** The image sets `TSX_DISABLE_CACHE=1`, so the TypeScript loader
keeps its translated code in memory and writes nothing to `/tmp`. Do not unset it in a deployment: with the cache
on, the loader reads translated code back from `/tmp/tsx-cache-<uid>`. It checks that the folder is private to the
user, but not that the code in it is unchanged.

**Chromium's sandbox needs the seccomp profile in `deploy/seccomp/` and `CAP_SYS_CHROOT`.** The PDF export keeps
Chromium's sandbox (D-096), and `PDF_ALLOW_NO_SANDBOX` is refused in production. Under Docker's default seccomp
profile Chromium stops with "No usable sandbox!", so run the container with
`deploy/seccomp/chromium-sandbox.seccomp`: Docker's default with one rule added, which allows `clone`, `setns` and
`unshare` so Chromium can create its user namespaces (`deploy/seccomp/README.md`).
After it creates its namespaces the sandbox chroots into `/proc/self/fdinfo`, which needs `SYS_CHROOT` in the
container's capability bounding set: with every capability dropped the launch fails with
`Check failed: sys_chroot("/proc/self/fdinfo/") == 0` (found by the smoke test). So drop all capabilities
and add back that one, for the app only:

```sh
docker run --security-opt seccomp=deploy/seccomp/chromium-sandbox.seccomp --security-opt no-new-privileges:true \
  --cap-drop ALL --cap-add SYS_CHROOT --read-only --tmpfs /tmp --tmpfs /home/hvli:uid=10001,gid=10001 --tmpfs /app/apps/web/.next/cache:uid=10001,gid=10001 \
  -v hvli-libraries:/app/apps/server/var/h5p/libraries --env-file <your env file> -p 127.0.0.1:3000:3000 <image>
```

Never use `seccomp=unconfined`, `--cap-add SYS_ADMIN`, root or `--no-sandbox` instead: they work, but allow far
more. Whether HVL's runtime (a Docker host, Kubernetes, OpenShift) allows a custom seccomp profile and
`SYS_CHROOT` is part of Q5 (OpenShift's `restricted-v2` allows neither); if it does not, the PDF export needs a
renderer container of its own. The server logs its PDF availability at start-up
(`PDF export availability`, with `pdfAvailable`, `pdfSandbox` and a reason code, once `main.ts` calls the probe). A PDF export that cannot start Chromium logs `pdf browser unavailable` with one of the same codes, and never Chromium's own words (D-229):

| Reason | Meaning | What to do |
|---|---|---|
| `ok` | The export works, with the sandbox | Nothing |
| `no-usable-sandbox` | Chromium cannot set up its sandbox | Run with the seccomp profile and `--cap-add SYS_CHROOT` above; on Ubuntu hosts also allow unprivileged user namespaces (AppArmor) |
| `root-without-no-sandbox` | The process runs as root | Run as uid 10001 (the image's user) |
| `no-browser` | No Chromium at the configured path | Use the image as built; check `PDF_BROWSER_EXECUTABLE` |
| `launch-timeout`, `launch-failed`, `page-failed` | Chromium started badly or too slowly | Check the container's memory and CPU, then the log of a PDF export |
| `sandbox-off` | `PDF_ALLOW_NO_SANDBOX=true` (development only) | Never in staging or production |

The Markdown export always works, also when the PDF does not (D-096).

## Build the image

The build needs three inputs from outside the repository, as build contexts; a build never fetches GitHub content
(D-110):

```sh
npm run h5p:fetch-core                                         # H5P core and editor, checked (D-027)
npm run h5p:fetch-libraries                                    # the ten content types (needs GitHub; D-078)
node tools/h5p-bundle/bundleCli.mjs build --out /tmp/hvli-bundle
docker buildx build -f deploy/Dockerfile --target runtime -t hvli-app:local --load \
  --build-context h5pcore=apps/server/h5p --build-context h5pbundle=/tmp/hvli-bundle .
```

On a host without GitHub, copy the bundle folder from a machine with GitHub and check it there with
`node tools/h5p-bundle/bundleCli.mjs verify <folder>`. **If the bundle is refused for a secret**, the library build
wrote its machine's environment into a package (D-110's amendment on the image and the app stack): rebuild that library with a
minimal environment, as `.github/workflows/docker.yml` does (`env -i PATH="$PATH" HOME="$HOME" …`), and never ship
the refused packages. The same rules run when the `seed` step installs the bundle and when it then checks the library
volume: a volume seeded before the build fix fails that step until the library folder the check names, or the whole
volume, is deleted ([runbook](runbook.md) §2; `npm run libraries:check` runs the volume check alone; D-110's
amendments on the old library builds and on the build-secret scan).

## The app stack (local)

`deploy/compose.app.yml` (project `hvli-app`) runs the image with its own PostgreSQL 16, Redis 7, moto and ClamAV
1.4.6 (clamd, with the image's own signatures and `freshclam` off), all by digest and none published; the app listens on `127.0.0.1:${HVLI_APP_PORT:-18080}` only, as uid 10001 with a
read-only root file system, no new privileges, the seccomp profile and no capability but `SYS_CHROOT`. One-off steps run in order:
`buckets` (creates `hvli-content` and `hvli-temporary` in moto), `migrate` (`prisma migrate deploy`) and `seed` (the
ten types from `/app/h5p-bundle` into the library volume); then `app` starts once clamd is healthy, with a memory
limit of 5 GiB and a restart rule (above). Every service from
the image has `CLAMAV_HOST=clamav`, so every upload is scanned as in production (`SEC-006`), and the files origin is
`files.localhost:<port>` (`SEC-004`; Chromium and Firefox resolve `*.localhost` themselves). Every key, password and secret comes
from the environment (`${NAME:?}`); the file holds none. It is a local stack: `NODE_ENV=development`, because the
production checks refuse its plain-HTTP connections. The plain `docker compose up -d` in the repository root still
starts only the test services (D-023).

```sh
HVLI_IMAGE=hvli-app:local docker compose -f deploy/compose.app.yml --env-file <file with the variables> up -d --wait app
```

For **staging**, run the same image with `NODE_ENV=production`, TLS endpoints (`sslmode=verify-full`, `rediss://`,
an `https` S3 endpoint), `PUBLIC_BASE_URL` and the files origin on https (`FILES_BASE_URL`, D-110), the app role's
`DATABASE_URL`, and the migrate step with the migration role's URL and D-109's role scripts
([database-roles.md](database-roles.md)). Create the buckets once with HVL's S3 provider; the seed step is the same.
Point `CLAMAV_HOST` at HVL's own clamd, with `CLAMAV_TLS=true` unless it is on the loopback and signatures that update
daily ([clamav.md](clamav.md)), rather than the stack's `clamav` service.

## The smoke test

```sh
bash deploy/smoke/dockerSmoke.sh                        # GitHub CI, and any machine with Docker and GitHub
HVLI_DOCKER_SANDBOX=1 bash deploy/smoke/dockerSmoke.sh  # the development sandbox only (see below)
```

It needs Docker with buildx and compose, Node 24, curl and poppler-utils (`pdftotext`, `pdffonts`, `pdfinfo`), the
fetched H5P core (`HVLI_H5P_CORE_DIR`) and packages (`HVLI_H5P_PACKAGES_DIR`). In order it: prints the free disk
space; runs `tools/deploy-check`; builds the bundle; creates a buildx builder of its own (`docker-container` driver,
`moby/buildkit:v0.33.1` by digest); builds and loads the image; starts the stack with `up --wait` and random
throwaway secrets; checks `/healthz`, that every migration is applied, that `H5P.MultiChoice-1.16` and its audit rows
were seeded, that `/hjelp` (nn), one of its scripts and `/h5p/core/js/h5p.js` are served from the image; that an
upload is scanned and served from the files origin (`deploy/smoke/uploadProof.mjs` in the app container: the stack's
clamd refuses the EICAR test file as `upload.file.malwareFound` and passes a clean PNG, which is saved in a draft
activity; the player's and the editor's URL for it and the URL of a fresh upload each answer 200 on `files.localhost:<port>` with a sandbox policy, `nosniff` and no
cookie, and 404 on the app's own host (D-153); the upload goes through the route's file checks and Lumi's `files` action, not
the HTTP route, because the stack has no Feide or LTI login); and that the mappe sample prints **inside the app container with the sandbox on** (`pdftotext` finds `æ ø å Æ Ø Å`, `pdffonts`
shows every font embedded, `pdfinfo` says `Tagged: yes` and A4); reads the sandbox from `/proc` while a page renders
(`deploy/smoke/sandboxProof.mjs`: every renderer in a PID namespace of its own and under Chromium's own seccomp filter,
which `--no-sandbox` would remove); requires the server's own start-up line `PDF export availability` with `pdfSandbox: true` and `reason: "ok"`; prints
Chromium's version and SHA-256; requires the server's line `memory limits` with the stack's limit and no warning
after it; finds no folder of translated code in the app's `/tmp`; stops the server process in place (SIGSTOP),
waits until Docker marks the app unhealthy (at most 45 seconds), lets it run on and waits for "healthy" and for the
server's standstill line (D-144); stops the server process inside the app container and waits until `/healthz`
answers again (the restart rule, D-134); then runs
`docker compose down -v`, removes its image and removes its builder, which removes exactly its own build cache (the
pulled `clamav/clamav` and `moby/buildkit` images stay for the next run).
`HVLI_KEEP=1` keeps all of it for inspection.

**In the development sandbox** (D-110 P3 amendment): `dockerd` does not persist; start it by hand with the mirror,
`cd / && setsid nohup dockerd --registry-mirror=https://mirror.gcr.io >dockerd.log 2>&1 < /dev/null &`. With
`HVLI_DOCKER_SANDBOX=1` the smoke passes the agent proxy's CA as the BuildKit secret `proxy_ca`, gives its builder the
mirror and that CA, and takes Chromium from `/opt/pw-browsers` (`HVLI_PROXY_CA`, `HVLI_PW_BROWSERS`); after the build
it searches every file of the image for the CA's own certificates (`deploy/smoke/proxyCaLines.mjs`). Where
`/opt/pw-browsers/chromium-1260` is a link, name the folder it points into with `HVLI_PW_BROWSERS`: a build cannot
follow a link out of its context. Test anything
else with Docker through a builder of your own too: a test build on the default builder leaves cache records that keep
the image's layers on disk after the image is removed. The image is about
2.8 GB (2 776 MB measured) and a run needs about 8 GB free at its peak (image, its builder's cache and the stack);
the smoke prints the free space before, at the peak and after, and a passing run takes about 3.5 minutes here. Never run
`docker system prune` or `docker builder prune -af` there: they remove other sessions' images and cache. The image's
size above was measured in early November 2026, and its Chromium and packages have been updated since.
