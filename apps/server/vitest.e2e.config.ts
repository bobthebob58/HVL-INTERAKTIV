/**
 * vitest.e2e.config — the end-to-end tests (`npm run test:e2e`): the whole server, the mock Canvas and mock Feide,
 * and full Chromium with third-party cookies blocked.
 *
 * Why: these flows prove what no unit test can: the browser in a cross-site Canvas iframe with third-party
 *      cookies blocked (D-065). They cover the cookie-less iframe launch → play → resume, the Deep Linking
 *      round trip, portal sharing with logout and the H5P editor in the Canvas iframe. On the built web app
 *      with the real content types they cover publishing despite a validator error with a reason (Feide
 *      login, «Sjekk og publiser» (Check and publish), the publish dialog), the Canvas page `/app/play` with
 *      «Spel» (Play) and «Rediger» (Edit) where frame storage is blocked, the portal part of J1
 *      (the first user journey of spec 00 §3: a teacher makes a new activity from a pattern and publishes
 *      it), a colleague's copy from the content bank, the mappe (portfolio) downloads and a confirmed
 *      reset of saved progress. They also cover the grade bridge (a Canvas student's answer to the gradebook,
 *      a portal preview that stores nothing), the teacher's insight in Canvas (groups of fewer than five
 *      learners hidden (k-suppression), one course only), the files origin, and the journeys of spec 00 §3
 *      (journeyPlaceInCanvas, journeyPhoneResume, journeySeminarInsight, journeyPortfolio, journeyGovernance;
 *      J1 runs whole from the Canvas picker in pickerCreateNew; the picker offers no content bank, D-101)
 *      with the data-subject CLIs and the purge (learnerDataRights). They are slower
 *      than the integration tests and need full Chromium, so they run separately from `npx vitest run`; the
 *      web app flows also need `npm run build` and `npm run h5p:fetch-libraries` (skipped without them
 *      locally, failing in CI). A failed step names itself, what failed before it (with every ltik, the
 *      launch token ltijs gives an LTI launch, redacted) and whether the flow's rows are still in the
 *      database (test/support/flowRecorder.ts, test/support/lostTestRows.ts). A test bed that closes in
 *      another process on the same database removes only its own mock Canvas's users and its own mock
 *      Feide's accounts, with their content; the flows on the built web app have a run author of their
 *      own, while the other flows' demo Feide users are the same in every process,
 *      so run the suite without other test runs or servers on that database.
 * Spec: NFR-004, LTI-003, LTI-005, LTI-006, PROD-003, PROD-006, UD-022, DATA-009, PROD-001, PROD-007, PROD-013,
 *   MAPPE-001, LTI-012, INS-007, INS-003, PROD-008, PED-030, PED-011, DATA-008, DATA-003
 * Tests: this file configures them; see apps/server/e2e/.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// WHY: locally, apps/server/.env tells the tests where the docker compose services are (D-023).
const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
// WHY: the footer's problem report link shows only with a support address (PROD-015, D-156), so the browser tests
// see the pages as HVL will run them. No mail goes to a `.invalid` name (RFC 2606). `||=`, because a local .env
// copied from .env.example sets it empty.
process.env.SUPPORT_EMAIL ||= 'problem@example.invalid';

export default defineConfig({
  test: {
    name: 'e2e',
    include: ['e2e/**/*.e2e.test.ts'],
    environment: 'node',
    // WHY: the flows share one database and each starts its own server and browser.
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
