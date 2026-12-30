/**
 * Integration test of an «Interaktiv video» whose form names its film as H5P's copy and paste writes it inside one
 * activity, `../<this activity>/<film>`. The stored version names the film by its own name. It is the same film, so a
 * save of that form is no structural edit: nobody is asked about the learners' progress, and it stays.
 *
 * Spec: PROD-013, H5P-006
 */
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { putActivityFile } from '../../support/largeStoredFiles.js';
import { describeWithRealPackages } from '../../support/realPackages.js';
import { describeWithServices } from '../../support/services.js';
import { edited } from './learnerStateAfterEditEdits.js';
import { openSafeEditingBench, type SafeEditingBench } from './safeEditingBench.js';

interface FilmParams {
  interactiveVideo: { video: { files: object[] } };
}
const FILM = 'videos/film.mp4';

describeWithServices('[PROD-013] a film pasted inside its own activity', () => {
  describeWithRealPackages('[PROD-013] in a real activity', () => {
    let bench: SafeEditingBench;
    beforeAll(async () => {
      bench = await openSafeEditingBench();
    }, 240_000);
    afterAll(() => bench?.close());

    it('[PROD-013] is the film the learners have progress with, at every save of the form', async () => {
      // Arrange: a stored activity with a film of its own, and another person's progress
      const video = await bench.importExample('H5P.InteractiveVideo');
      const { runtime, db } = bench.tb;
      await putActivityFile({ editor: runtime.editor, db }, video.id, FILM, randomBytes(2000));
      const withFilm = (path: string) =>
        edited<FilmParams>(video.params, (p) => {
          p.interactiveVideo.video.files = [{ path, mime: 'video/mp4', copyright: { license: 'U' } }];
        });
      expect((await bench.save(video, withFilm(FILM))).status).toBe(200);
      const learner = await bench.addOtherLearnersState(video);
      const { params, version } = await bench.stored(video.id);
      // Act
      const form = withFilm(`../${video.id}/${FILM}`);
      const answers = [(await bench.save(video, form)).status, (await bench.save(video, form)).status];
      // Assert
      expect(answers).toEqual([200, 200]);
      expect(await bench.stored(video.id)).toMatchObject({ params, version });
      expect(await bench.stateKeys(video.id)).toEqual([learner]);
      expect(await db.h5PContentFile.count({ where: { contentId: video.id, filename: FILM } })).toBe(1);
    });
  });
});
