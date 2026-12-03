/**
 * videoSourceRule (V-VID-SOURCE) — a video lies where the page that plays the activity will not fetch it from:
 * on YouTube, or at a web address HVL has not listed (`EXTERNAL_MEDIA_ORIGINS`).
 *
 * Why: the pages that run H5P load outside media only from the listed origins (DATA-011, D-070), so such a video
 *      shows the learner an empty player. H5P's own dialog takes any link, and before this rule nothing told the
 *      author (D-196). HVL uses Panopto and does not use YouTube in teaching (H5P-010).
 * Spec: DATA-011, H5P-010
 * Invariants:
 *   - Reads every video field (../videoSources.ts `videoFieldsOf`): `H5P.InteractiveVideo` and `H5P.Video` at any
 *     depth, and the two end videos of an `H5P.QuestionSet` that shows them. At most one hit per field, on the
 *     field itself.
 *   - Reads a field's first file. H5P picks its player from that one (YouTube's, Panopto's or the browser's own),
 *     and the browser's own starts with it; a later file is another quality the learner may choose (UPSTREAM:
 *     https://github.com/h5p/h5p-video/blob/1.6.80/scripts/video.js, each player's `canPlay`). A video whose first
 *     file is uploaded plays, whatever comes after it, and gets no hit.
 *   - Decides by the address, never by the type label beside it (`mime`): the author's file controls the label,
 *     and H5P's player picks its YouTube and Panopto players from the address.
 *   - An address is what H5P takes for one: text that starts `scheme://`. An http(s) address is compared with the
 *     page policy's own list (`ValidationContext.externalMediaOrigins`) by origin: scheme, host and port. Another
 *     scheme, and an address that cannot be read, gets a hit: the page fetches neither. Any other path is a file
 *     of the activity's own and gets no hit.
 *   - A YouTube address gets a hit whatever the list holds, also when it is typed without `https://` or with `//`
 *     alone: H5P plays YouTube through YouTube's own script, which no page of ours allows (D-070), and it reads
 *     the address without asking for a scheme (UPSTREAM: H5P.Video 1.6 `getId`,
 *     https://github.com/h5p/h5p-video/blob/1.6.80/scripts/youtube.js). YouTube is known by its host, and by
 *     what that `getId` takes for a YouTube link wherever it stands in the path: `youtu.be/` or `y2u.be/` and
 *     eleven ID characters; `youtube.com/` and at once `v/`, `embed/` or `watch/` with an ID, or one of its
 *     longer forms (`watch…v=`, `user/…`, `attribution_link?…`). H5P then uses its YouTube player, also for
 *     `https//www.youtube.com/…` and for a link inside another address. The reading here is never narrower than
 *     H5P's: a path H5P takes for YouTube always gets the YouTube finding. It is wider only for a longer form
 *     whose ID H5P's pattern would not join to it (a space between them, say).
 *   - Severity error: publishing needs a fix or an acknowledgement (PROD-003). An acknowledgement does not make the
 *     video play, so every message says that students will not see it.
 * Collaborators: ../videoSources.ts; ../../http/h5pPageCsp.ts (the policy this rule mirrors; it knows Panopto's
 *   hosts the same way: a subdomain of the two domains); ../../config/validationContext.ts (hands over the list).
 * Tests: apps/server/test/validation/rules/videoSourceRule.test.ts
 */
import type { RuleHit, ValidationRule } from '../rule.js';
import { videoFieldsOf } from '../videoSources.js';

/** YouTube's domains, with the short ones H5P's player reads too; a subdomain of one counts as well. */
const YOUTUBE_DOMAINS = ['youtube.com', 'youtu.be', 'y2u.be', 'youtube-nocookie.com'];
/** The domains of Panopto's hosted sites, e.g. `hvl.cloud.panopto.eu`. */
const PANOPTO_DOMAINS = ['panopto.com', 'panopto.eu'];

const under = (hostname: string, domains: readonly string[]): boolean =>
  domains.some((domain) => hostname.endsWith(`.${domain}`));
const isYouTube = (hostname: string): boolean =>
  YOUTUBE_DOMAINS.includes(hostname) || under(hostname, YOUTUBE_DOMAINS);

// WHY: H5P's pattern leaves the dots of the three names unescaped, so any character stands for them here too.
const SHORT_LINK = /(?:youtu.be|y2u.be)\/[\w-]{11}/i;
const SITE = /youtube.com\//gi;
/** What follows `youtube.com/` at once: the ID's own lead, or the start of a longer form. */
const DIRECT = /(?:v\/|embed\/|watch\/)[\w-]{11}/iy;
const LONGER = /(?:attribution_link\?|watch|user\/)/iy;
/** Every place an ID stands with a lead before it. */
const LED_ID = /(?=(?:v\/|embed\/|watch\/|v=)[\w-]{11})/gi;

const startsAt = (pattern: RegExp, text: string, at: number): boolean => {
  pattern.lastIndex = at;
  return pattern.test(text);
};

/**
 * Whether H5P.Video takes a path for a YouTube link: every path its `getId` matches, read in linear time (see the
 * header for the few more this takes).
 */
function h5pTakesForYouTube(file: string): boolean {
  if (SHORT_LINK.test(file)) return true;
  let lastId: number | undefined;
  for (const site of file.matchAll(SITE)) {
    const at = site.index + site[0].length;
    if (startsAt(DIRECT, file, at)) return true;
    if (!startsAt(LONGER, file, at)) continue;
    if (lastId === undefined) {
      lastId = -1;
      for (const id of file.matchAll(LED_ID)) lastId = id.index;
    }
    if (lastId > at) return true;
  }
  return false;
}

/** The longest name of an address a message shows. */
const MAX_NAME = 80;

/** What an address is called in a message: its host, with the scheme when that is not https; a long one is cut. */
function named(url: URL): string {
  const name = url.protocol === 'https:' ? url.host : `${url.protocol}//${url.host}`;
  return name.length > MAX_NAME ? `${name.slice(0, MAX_NAME)}…` : name;
}

/** An address that cannot be read, as a message shows it: its start, with `?` for what no address holds. */
const shown = (text: string): string => text.slice(0, 60).replace(/[^\w.:/[\]-]/g, '?');

/** The host of an address typed without a scheme (`youtu.be/…`, `//www.youtube.com/…`), lower-cased. */
const typedHost = (text: string): string =>
  (text.replace(/^\/+/, '').split(/[/?#:]/, 1)[0] ?? '').toLowerCase();

/**
 * Finds what the page would refuse about one video file.
 * @param file - The file's path or address.
 * @param listed - The origins the page plays outside media from.
 * @returns The hit without its path, or `undefined` for an uploaded file and for a listed address.
 */
function refusalOf(file: string, listed: ReadonlySet<string>): Omit<RuleHit, 'path'> | undefined {
  const youtube = { message: 'V-VID-SOURCE.youtube' } as const;
  if (h5pTakesForYouTube(file)) return youtube;
  // UPSTREAM: https://github.com/h5p/h5p-php-library/blob/1.28.0/js/h5p.js (`H5P.getPath`) takes this for an address.
  if (!/^[a-z0-9]+:\/\//i.test(file)) return isYouTube(typedHost(file)) ? youtube : undefined;
  let url: URL;
  try {
    url = new URL(file);
  } catch {
    return { message: 'V-VID-SOURCE.otherHost', values: { address: shown(file) } };
  }
  if (isYouTube(url.hostname)) return youtube;
  const web = url.protocol === 'https:' || url.protocol === 'http:';
  if (web && listed.has(url.origin)) return undefined;
  const panopto = web && under(url.hostname, PANOPTO_DOMAINS);
  const message = panopto ? 'V-VID-SOURCE.panoptoNotListed' : 'V-VID-SOURCE.otherHost';
  return { message, values: { address: named(url) } };
}

/** V-VID-SOURCE: a video must lie where the page plays it from. */
export const videoSourceRule: ValidationRule = {
  id: 'V-VID-SOURCE',
  requirement: 'DATA-011',
  severity: 'error',
  messages: ['V-VID-SOURCE.youtube', 'V-VID-SOURCE.panoptoNotListed', 'V-VID-SOURCE.otherHost'],
  check(scope) {
    const listed = new Set(scope.context.externalMediaOrigins);
    const hits: RuleHit[] = [];
    for (const field of scope.nodes.flatMap(videoFieldsOf)) {
      // WHY: the first file is the one H5P picks its player from and starts with; see the header.
      const hit = refusalOf((field.files[0] ?? '').trim(), listed);
      if (hit) hits.push({ path: field.path, ...hit });
    }
    return hits;
  },
};
