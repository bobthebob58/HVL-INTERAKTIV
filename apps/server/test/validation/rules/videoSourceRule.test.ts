/**
 * Tests for V-VID-SOURCE (videoSourceRule): a video whose address the page will not play is named before
 * publishing. Each fixture in apps/server/test/fixtures/content/V-VID-SOURCE/ is a whole activity with exactly the
 * hits it must give; the tests below them read what a hit says.
 *
 * Spec: DATA-011, H5P-010
 */
import { describe, expect, it } from 'vitest';
import { isPanoptoOrigin } from '../../../src/http/h5pPageCsp.js';
import { ruleScope } from '../../../src/validation/rule.js';
import { videoSourceRule } from '../../../src/validation/rules/videoSourceRule.js';
import { validateContent } from '../../../src/validation/validateContent.js';
import { fixturesOf, hitsOf, TEST_CONTEXT } from '../support/ruleFixtures.js';

const PANOPTO = 'https://hvl.cloud.panopto.eu';
const metadata = { title: 'T', defaultLanguage: 'nn' };
/** An Interactive Video with one video file at the given address. */
const videoAt = (path: string, mime = 'video/unknown') => ({
  mainLibrary: 'H5P.InteractiveVideo 1.28',
  params: { interactiveVideo: { video: { files: [{ path, mime }] } } },
  metadata,
});
const hitsAt = (path: string, externalMediaOrigins: readonly string[] = []) =>
  videoSourceRule.check(ruleScope(videoAt(path), { ...TEST_CONTEXT, externalMediaOrigins }));
const messageAt = (path: string, locale: 'nn' | 'nb' | 'en' = 'nn') =>
  validateContent({ ...videoAt(path), locale }, TEST_CONTEXT).find((f) => f.ruleId === 'V-VID-SOURCE');

describe('V-VID-SOURCE', () => {
  it.each(fixturesOf('V-VID-SOURCE'))('[DATA-011][V-VID-SOURCE] $name: $description', (fixture) => {
    expect(hitsOf(videoSourceRule, fixture)).toEqual(fixture.expected);
  });

  it('[DATA-011] is an error under DATA-011 with three messages', () => {
    expect(videoSourceRule).toMatchObject({ id: 'V-VID-SOURCE', requirement: 'DATA-011', severity: 'error' });
    expect([...videoSourceRule.messages].sort()).toEqual([
      'V-VID-SOURCE.otherHost',
      'V-VID-SOURCE.panoptoNotListed',
      'V-VID-SOURCE.youtube',
    ]);
  });

  it('[DATA-011] names the place: the host, with its port, and the scheme when it is not https', () => {
    // Act
    const plain = hitsAt('https://video.example.org/a.mp4');
    const withPort = hitsAt('https://video.example.org:8443/a.mp4');
    const overHttp = hitsAt(`${PANOPTO.replace('https', 'http')}/Panopto/Pages/Viewer.aspx?id=1`, [PANOPTO]);
    // Assert
    expect(plain).toEqual([
      {
        path: 'interactiveVideo.video.files',
        message: 'V-VID-SOURCE.otherHost',
        values: { address: 'video.example.org' },
      },
    ]);
    expect(withPort[0]?.values).toEqual({ address: 'video.example.org:8443' });
    const long = hitsAt(`https://${'a'.repeat(300)}.example.org/a.mp4`)[0]?.values?.address;
    expect(long).toBe(`${'a'.repeat(80)}…`);
    const longScheme = hitsAt(`${'a'.repeat(300)}://example.org/a.mp4`)[0]?.values?.address;
    expect(longScheme).toBe(`${'a'.repeat(80)}…`);
    expect(overHttp).toEqual([
      {
        path: 'interactiveVideo.video.files',
        message: 'V-VID-SOURCE.panoptoNotListed',
        values: { address: 'http://hvl.cloud.panopto.eu' },
      },
    ]);
  });

  it('[DATA-011] takes a host for Panopto’s as the page policy does: a subdomain of its two domains', () => {
    // Act
    const messageFor = (address: string) => hitsAt(address).map((hit) => hit.message);
    // Assert
    expect(messageFor('https://uni.hosted.panopto.com/Panopto/Pages/Viewer.aspx?id=1')).toEqual([
      'V-VID-SOURCE.panoptoNotListed',
    ]);
    expect(messageFor('https://panopto.eu/Panopto/Pages/Viewer.aspx?id=1')).toEqual([
      'V-VID-SOURCE.otherHost',
    ]);
    expect(messageFor('ftp://hvl.cloud.panopto.eu/a.mp4')).toEqual(['V-VID-SOURCE.otherHost']);
    // The rule and the policy keep one answer for every host
    for (const host of ['hvl.cloud.panopto.eu', 'a.panopto.com', 'panopto.com', 'panopto.eu.example.org']) {
      const asPanopto = messageFor(`https://${host}/a`)[0] === 'V-VID-SOURCE.panoptoNotListed';
      expect(asPanopto, host).toBe(isPanoptoOrigin(`https://${host}`));
    }
  });

  it('[DATA-011] reads YouTube from the address: its domains and their subdomains, and no look-alike', () => {
    // Act and assert: every form of a YouTube address
    for (const address of [
      'https://youtube.com/watch?v=aqz-KE-bpKQ',
      'https://music.youtube.com/watch?v=aqz-KE-bpKQ',
      'http://youtu.be/aqz-KE-bpKQ',
      'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ',
      'youtu.be/aqz-KE-bpKQ',
      'youtube.com/watch?v=aqz-KE-bpKQ',
      '//www.youtube.com/watch?v=aqz-KE-bpKQ',
      'y2u.be/aqz-KE-bpKQ',
      'https://y2u.be/aqz-KE-bpKQ',
      'ftp://youtube.com/watch?v=aqz-KE-bpKQ',
      ' https://youtu.be/aqz-KE-bpKQ',
      // H5P finds its YouTube pattern anywhere in the address and then uses its YouTube player
      'https//www.youtube.com/watch?v=aqz-KE-bpKQ',
      'https:/youtu.be/aqz-KE-bpKQ',
      'https://video.example.org/r?to=https://www.youtube.com/embed/aqz-KE-bpKQ',
      'videos/youtu.be/aqz-KE-bpKQ.mp4',
      // and its pattern takes any character where the names have a dot
      'https://video.example.org/youtu-be/aqz-KE-bpKQ',
      'https://video.example.org/youtube_com/embed/aqz-KE-bpKQ',
      'https://notyoutube.com/watch?v=aqz-KE-bpKQ',
    ])
      expect(
        hitsAt(address).map((hit) => hit.message),
        address,
      ).toEqual(['V-VID-SOURCE.youtube']);
    // Assert: a look-alike is another place
    for (const address of [
      'https://notyoutube.com/v.mp4',
      'https://youtube.com.example.org/watch?v=aqz-KE-bpKQ',
    ])
      expect(
        hitsAt(address).map((hit) => hit.message),
        address,
      ).toEqual(['V-VID-SOURCE.otherHost']);
    // A file of the activity's own, also in a folder with such a name, is no outside address
    for (const address of ['videos/youtube.com.mp4', 'videos/youtu.be/klipp.mp4', 'youtube/klipp.mp4'])
      expect(hitsAt(address), address).toEqual([]);
  });

  it('[DATA-011] gives no finding for a file of the activity’s own, and none for a listed address', () => {
    expect(hitsAt('videos/klipp.mp4')).toEqual([]);
    expect(hitsAt(`${PANOPTO}/Panopto/Pages/Viewer.aspx?id=1`, [PANOPTO])).toEqual([]);
    expect(hitsAt('https://media.example.org/a.mp4', [PANOPTO, 'https://media.example.org'])).toEqual([]);
  });

  it('[DATA-011] an address the page cannot fetch gets a finding: another scheme, and one that cannot be read', () => {
    // Act: H5P takes anything that starts scheme:// for an address
    const named = (address: string, listed: string[] = []) =>
      hitsAt(address, listed).map((hit) => hit.values);
    // Assert: named by scheme and host, or by its start with ? for what no address holds
    expect(named('ftp://example.org/a.mp4')).toEqual([{ address: 'ftp://example.org' }]);
    expect(named('rtmp://stream.example.org/live', ['https://stream.example.org'])).toEqual([
      { address: 'rtmp://stream.example.org' },
    ]);
    expect(named('https://exa mple.org/<a>.mp4')).toEqual([{ address: 'https://exa?mple.org/?a?.mp4' }]);
    expect(named(`https://${'a'.repeat(80)} b`)[0]?.address).toHaveLength(60);
    expect(hitsAt('https://').map((hit) => hit.message)).toEqual(['V-VID-SOURCE.otherHost']);
  });

  it('[DATA-011] reads a field’s first file, the one H5P picks its player from; one finding per field', () => {
    // Arrange
    const uploaded = { path: 'videos/klipp.mp4', mime: 'video/mp4' };
    const youtube = { path: 'https://youtu.be/aqz-KE-bpKQ', mime: 'video/YouTube' };
    const outside = { path: 'https://video.example.org/a.mp4', mime: 'video/mp4' };
    const other = { path: 'https://other.example.org/b.mp4', mime: 'video/mp4' };
    const messages = (...files: { path: string; mime: string }[]) => {
      const input = videoAt('');
      input.params.interactiveVideo.video.files = files;
      return videoSourceRule.check(ruleScope(input, TEST_CONTEXT)).map((hit) => hit.message);
    };
    // Act and assert: an outside first file is named once; an uploaded first file plays, whatever follows it
    expect(messages(outside, other, youtube)).toEqual(['V-VID-SOURCE.otherHost']);
    expect(messages(youtube, uploaded)).toEqual(['V-VID-SOURCE.youtube']);
    expect(messages(uploaded, youtube)).toEqual([]);
    expect(messages(uploaded, outside)).toEqual([]);
  });

  it('[H5P-010] the YouTube message says what the owner approved, and every message that learners will not see the video', () => {
    // Act
    const youtube = messageAt('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    const other = messageAt('https://video.example.org/a.mp4');
    const panopto = messageAt(`${PANOPTO}/Panopto/Pages/Viewer.aspx?id=1`);
    // Assert
    expect(youtube).toMatchObject({ severity: 'error', requirement: 'DATA-011' });
    expect(youtube?.message).toContain(
      'Videoen ligg på YouTube. HVL bruker ikkje YouTube i undervisninga, og HVL Interaktiv spelar ikkje av video derifrå.',
    );
    expect(youtube?.message).toContain('Legg videoen i Panopto og lim inn lenkja.');
    expect(other?.message).toContain('video.example.org');
    expect(panopto?.message).toContain('hvl.cloud.panopto.eu');
    for (const finding of [youtube, other, panopto])
      expect(finding?.message).toContain('Studentane får ikkje sjå videoen');
    const unseen = { nb: 'Studentene får ikke se videoen', en: 'Students will not see the video' };
    for (const locale of ['nb', 'en'] as const) {
      const messages = [
        'https://youtu.be/aqz-KE-bpKQ',
        'https://video.example.org/a.mp4',
        `${PANOPTO}/Panopto/Pages/Viewer.aspx?id=1`,
      ].map((address) => messageAt(address, locale)?.message ?? '');
      expect(messages[0]).toMatch(/YouTube.*Panopto/s);
      expect(messages[1]).toContain('video.example.org');
      expect(messages[2]).toContain('hvl.cloud.panopto.eu');
      for (const message of messages) expect(message, locale).toContain(unseen[locale]);
    }
  });
});
