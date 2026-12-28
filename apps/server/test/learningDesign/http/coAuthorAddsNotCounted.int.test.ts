/**
 * Integration test for an added co-author that cannot be counted: the add is refused and nobody is added, so a counter
 * out of reach never makes the limit disappear; what has no limit goes on.
 *
 * Spec: PROD-007
 */
import { afterAll, expect, it } from 'vitest';
import { COAUTHOR_ADDS_KEY_PREFIX } from '../../../src/learningDesign/http/studioRouteLimits.js';
import { openApiTestbed } from '../../support/apiTestbed.js';
import { requestAs } from '../../support/requestAs.js';
import { describeWithServices } from '../../support/services.js';
import { personNamed } from '../collaboration/collaborationFixtures.js';

describeWithServices('[PROD-007] a counter that cannot be written', () => {
  const tb = openApiTestbed();
  afterAll(() => tb.close());

  it('[PROD-007] refuses an added co-author and adds nobody; listing and removing go on', async () => {
    // Arrange: a value under the owner's key that Redis cannot count up
    const owner = await personNamed(tb, 'Eigar');
    const present = await personNamed(tb, 'Medforfattar');
    const added = await personNamed(tb, 'Kollega');
    const id = await tb.content(owner.principal.userId, { coAuthors: [present.principal.userId] });
    const path = `/api/content/${id}/coauthors`;
    const key = COAUTHOR_ADDS_KEY_PREFIX + owner.principal.userId;
    await tb.redis.hSet(key, 'kind', 'no number');
    // Act
    const refused = await requestAs(tb.app, owner, 'post', path).send({ userId: added.principal.userId });
    const listed = await requestAs(tb.app, owner, 'get', path);
    const removed = await requestAs(tb.app, owner, 'delete', `${path}/${present.principal.userId}`);
    await tb.redis.del(key);
    // Assert
    expect([refused.status, refused.body.errorCode]).toEqual([500, 'internal']);
    expect(listed.body.coAuthors).toMatchObject([{ userId: present.principal.userId }]);
    expect([removed.status, removed.body.coAuthors]).toEqual([200, []]);
  });
});
