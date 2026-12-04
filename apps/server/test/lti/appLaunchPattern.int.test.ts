/**
 * Integration tests for the pattern in `/app/play`'s launch (D-202): an editor's launch names the pattern the activity
 * was made from, so Canvas's **Rediger** can show the pattern's guidance, since a Canvas login may not read the
 * learning design; a learner's launch never names it, and it is not even read for them (D-087); a stored value that
 * is not in the pattern-ID form is left out, so the web app's strict parser still accepts the launch. The ltik
 * resolver, the activity facts and the lookups are stubs.
 *
 * Spec: PED-012, LTI-006, PED-032
 */
import express, { type ErrorRequestHandler } from 'express';
import type { LaunchContext } from 'ltijs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { sealPrincipal, type Role } from '../../src/auth/Principal.js';
import { HttpError } from '../../src/http/HttpError.js';
import type { ResolvedLtik } from '../../src/lti/ltikPrincipal.js';
import { appLaunchRoutes } from '../../src/lti/play/appLaunchRoutes.js';
import { appLaunchOf } from '../../src/web/appLaunch.js';

const OWNER = '0192f0c4-0000-7000-8000-000000000001';
const ACTIVITY = '0192f0c4-1111-7000-8000-000000000001';

/** An app with the route; `reads` lists every pattern lookup made. */
function appWith(roles: Role[], ownerUserId: string, stored: string | undefined) {
  const reads: string[] = [];
  const principal = sealPrincipal({
    userId: OWNER,
    learnerKey: 'lk-1',
    roles,
    mode: 'lti',
    locale: 'nn',
    hvlMember: false,
    feideAuthenticated: false,
    studentAuthor: false,
    lti: {
      platformId: 'p',
      deploymentId: 'd',
      contextId: 'c',
      contentId: ACTIVITY,
      messageType: 'LtiResourceLinkRequest',
    },
  });
  const app = express();
  app.use(
    appLaunchRoutes({
      resolveLtik: async () => ({
        principal,
        context: {} as LaunchContext,
        facts: {} as ResolvedLtik['facts'],
      }),
      access: {
        factsFor: async () => ({
          contentId: ACTIVITY,
          ownerUserId,
          coAuthorIds: [],
          status: 'published',
          visibility: 'organisation',
          bankListed: false,
        }),
      },
      titleOf: async () => 'Brøkar',
      patternIdOf: async (id) => (reads.push(id), stored),
    }),
  );
  app.use((_req, res) => void res.json({ launch: appLaunchOf(res) ?? null }));
  app.use(((error, _req, res, _next) => {
    res.status(error instanceof HttpError ? error.status : 500).json({ refused: true });
  }) satisfies ErrorRequestHandler);
  return { app, reads };
}

const launchOf = async (app: express.Express) =>
  (await request(app).get('/app/play?ltik=good').set('Sec-Fetch-Site', 'same-origin')).body.launch;

describe('[PED-012] the pattern in the Canvas launch', () => {
  it('[PED-012] an editor’s launch names the pattern the activity was made from', async () => {
    // Act
    const { app, reads } = appWith(['author'], OWNER, 'fa-video');
    // Assert
    expect(await launchOf(app)).toEqual({
      contentId: ACTIVITY,
      title: 'Brøkar',
      mayEdit: true,
      locale: 'nn',
      patternId: 'fa-video',
    });
    expect(reads).toEqual([ACTIVITY]);
  });

  it('[PED-032] a learner’s launch never names the pattern, and it is not read for them', async () => {
    // Act
    const { app, reads } = appWith(['learner'], '0192f0c4-0000-7000-8000-000000000999', 'fa-video');
    // Assert
    expect(await launchOf(app)).not.toHaveProperty('patternId');
    expect(reads).toEqual([]);
  });

  it.each([
    ['no pattern', undefined],
    ['a value that is not in the pattern-ID form', 'Fa Video/../x'],
  ])('[PED-012] an editor’s launch with %s carries none', async (_case, stored) => {
    // Act
    const launch = await launchOf(appWith(['author'], OWNER, stored).app);
    // Assert
    expect(launch).toMatchObject({ contentId: ACTIVITY, mayEdit: true });
    expect(launch).not.toHaveProperty('patternId');
  });
});
