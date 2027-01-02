/**
 * openedForm — an activity's form as the editor page holds it: opened once, then saved as often as the test asks, each
 * time with the fingerprint of the stored version the form builds on.
 *
 * Why: the server asks before an outdated form replaces a newer version (D-248). The tests need several forms of one
 *      activity open at the same time, each with what it learned when it was opened and at its own last save.
 * Spec: PROD-013, H5P-006
 * Invariants:
 *   - `save` sends `basedOn` as the page does and takes over the fingerprint of a stored save; a refused one changes
 *     nothing, as «Avbryt» (Cancel) does.
 * Collaborators: ./requestAs.ts, ../../src/http/routes/contentRoutes.ts, ../../src/h5p/render/client/editorPage.js.
 * Tests: used by apps/server/test/content/outdatedSave.int.test.ts and
 *   apps/server/test/content/outdatedSaveOthers.int.test.ts
 */
import type { Express } from 'express';
import type { Response } from 'supertest';
import type { TestActor } from './httpTestbed.js';
import { requestAs } from './requestAs.js';

/** A form that is open in somebody's browser. */
export interface OpenedForm {
  /** The fingerprint the form builds on now. */
  basedOn(): string | undefined;
  /** Saves the form with this question; `extra` goes into the body as it is and can replace `basedOn`. */
  save(question: string, extra?: object): Promise<Response>;
}

/**
 * Opens an activity's form.
 * @param app - The Express app.
 * @param who - Who opens and saves it.
 * @param contentId - The activity, a MultiChoice.
 * @param answers - The answer options each save sends.
 * @returns The form.
 */
export async function openForm(
  app: Express,
  who: TestActor,
  contentId: string,
  answers = ['Ja'],
): Promise<OpenedForm> {
  const opened = await requestAs(app, who, 'get', `/h5p/params/${contentId}`);
  let basedOn = (opened.body as { stored?: string }).stored;
  return {
    basedOn: () => basedOn,
    save: async (question, extra = {}) => {
      const metadata = { title: 'Q', license: 'U' };
      const body = { library: 'H5P.MultiChoice 1.16', params: { params: { question, answers }, metadata } };
      const res = await requestAs(app, who, 'put', `/h5p/content/${contentId}`).send({
        ...body,
        basedOn,
        ...extra,
      });
      if (res.status === 200) basedOn = (res.body as { stored?: string }).stored;
      return res;
    },
  };
}
