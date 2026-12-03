/**
 * Tests that V-VID-SOURCE (videoSourceRule) takes for YouTube every address H5P.Video's own pattern takes for
 * YouTube: the rule is held against a copy of that pattern over a few thousand built addresses, so no part of
 * the pattern can be left out of the rule unseen. An address H5P plays as a file gets no YouTube finding.
 *
 * Spec: DATA-011
 */
import { describe, expect, it } from 'vitest';
import { ruleScope } from '../../../src/validation/rule.js';
import { videoSourceRule } from '../../../src/validation/rules/videoSourceRule.js';
import { TEST_CONTEXT } from '../support/ruleFixtures.js';

// UPSTREAM: https://github.com/h5p/h5p-video/blob/1.6.80/scripts/youtube.js `getId`, less one needless backslash.
const H5P_GET_ID =
  /(?:(?:youtube.com\/(?:attribution_link\?(?:\S+))?(?:v\/|embed\/|watch\/|(?:user\/(?:\S+)\/)?watch(?:\S+)v=))|(?:youtu.be\/|y2u.be\/))([A-Za-z0-9_-]{11})/i;

const ID = 'aqz-KE-bpKQ';
const BEFORE = [
  ...['', 'https://', 'https//', 'HTTP:/', 'https://media.example.org/r?to=', 'videos/'],
  ...[`embed/${ID}?next=`, 'media/youtube.com/x/'],
];
const SITES = [
  ...['youtube.com/', 'www.YouTube.com/', 'youtube_com/', 'youtube com/', 'example.org/'],
  ...['youtu.be/', 'YOUTU.BE/', 'youtu-be/', 'y2u.be/', 'Y2U.be/'],
];
const PATHS = [
  ...['', 'v/', 'V/', 'embed/', 'Embed/', 'watch/', 'watch?v=', 'WATCH?x=1&V=', 'watchv=', 'watch ?v='],
  ...['user/ola/watch?v=', 'user/ola/kari/watch?list=1&v=', 'user/watch?v=', 'archiv/', 'x/embed/'],
  ...['attribution_link?a=1&u=/watch?v=', 'attribution_link?a=embed/', 'attribution_link?v/'],
  ...['attribution_link?a=v/', 'attribution_link?u=/watch/'],
];
const ENDS = [ID, `${ID}&t=10`, `${ID}.mp4`, 'short'];
const ADDRESSES = BEFORE.flatMap((before) =>
  SITES.flatMap((site) => PATHS.flatMap((path) => ENDS.map((end) => `${before}${site}${path}${end}`))),
);

/** Addresses on a listed origin that only look like YouTube: H5P's pattern does not take them. */
const PLAYED_AS_FILES = [
  'https://media.example.org/youtube.com/archiv/lecture-2024.mp4',
  'https://media.example.org/youtube.com/x/embed/aqz-KE-bpKQ.mp4',
  'https://media.example.org/a?from=youtube.com/&v=aqz-KE-bpKQ',
  'https://media.example.org/youtu.be/klipp.mp4',
  'https://media.example.org/v/aqz-KE-bpKQ/youtube.com/watch.mp4',
];

const messagesAt = (path: string, externalMediaOrigins: readonly string[] = []) => {
  const input = {
    mainLibrary: 'H5P.InteractiveVideo 1.28',
    params: { interactiveVideo: { video: { files: [{ path, mime: 'video/unknown' }] } } },
    metadata: { title: 'T', defaultLanguage: 'nn' },
  };
  const scope = ruleScope(input, { ...TEST_CONTEXT, externalMediaOrigins });
  return videoSourceRule.check(scope).map((hit) => hit.message);
};

describe('V-VID-SOURCE and H5P’s own pattern for a YouTube link', () => {
  it('[DATA-011] every address H5P’s pattern takes for YouTube gets the YouTube finding', () => {
    // Act
    const taken = ADDRESSES.filter((address) => H5P_GET_ID.test(address));
    const missed = taken.filter((address) => messagesAt(address)[0] !== 'V-VID-SOURCE.youtube');
    // Assert
    expect(taken.length).toBeGreaterThan(1000);
    expect(missed).toEqual([]);
  });

  it('[DATA-011] an address H5P plays as a file is not taken for YouTube, on a listed origin too', () => {
    const listed = ['https://media.example.org'];
    for (const address of PLAYED_AS_FILES) {
      expect(H5P_GET_ID.test(address), address).toBe(false);
      expect(messagesAt(address, listed), address).toEqual([]);
    }
  });
});
