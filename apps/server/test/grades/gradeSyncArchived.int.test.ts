/**
 * Integration test that a learner's score for an archived activity waits (D-181): the grade worker neither claims nor
 * sends the job while the activity is archived, counts no attempt and moves no time, and sends it once the activity is
 * restored.
 *
 * Spec: PROD-016, LTI-012
 */
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeWithServices } from '../support/services.js';
import { openGradeBench, type GradeBench } from './support/gradeBench.js';

describeWithServices('[PROD-016] the grade jobs of an archived activity wait', () => {
  let bench: GradeBench;
  beforeAll(async () => {
    bench = await openGradeBench();
  }, 60_000);
  afterAll(() => bench.close());

  const archive = (at: Date | null) =>
    bench.bed.db.h5PContent.update({ where: { id: bench.contentId }, data: { archivedAt: at } });

  it('[PROD-016] a score is not sent while its activity is archived, and is sent after a restore', async () => {
    // Arrange
    const { placement, learners } = await bench.placement();
    await bench.result(placement, learners[0]!, 1, 0.6, 0);
    const before = await bench.jobs(placement);
    await archive(new Date());
    // Act
    const whileArchived = await bench.run(1, placement);
    const waiting = await bench.jobs(placement);
    await archive(null);
    const restored = await bench.run(2, placement);
    // Assert
    expect(whileArchived).toMatchObject({ claimed: 0, sent: 0 });
    expect(waiting.map((job) => [job.status, job.attempts, job.nextAttemptAt])).toEqual(
      before.map((job) => [job.status, job.attempts, job.nextAttemptAt]),
    );
    expect(restored).toMatchObject({ claimed: 1, sent: 1 });
    expect(
      bench.bed.mock.canvas.ags.scores.filter((s) => s.lineItemUrl === placement.lineItemUrl),
    ).toHaveLength(1);
  });
});
