/**
 * lostFileMessages — says in the author's language which piece of an activity is without its file, and where it is.
 *
 * Why: the file's own name means nothing to a teacher (H5P makes one up) and may hold a person's name. The author knows
 *      the piece by the type name in the editor's list, by the title they gave it, by the piece around it, and by the
 *      number of the slide, chapter, question, hotspot or row it is on, or the time in the video. In a branching
 *      scenario the author finds a piece by its title, which the map of the scenario shows; it has no number there.
 * Spec: H5P-006, UD-013, PROD-012
 * Invariants:
 *   - A place has one entry, also when it holds several versions of one file (a film in two formats).
 *   - The title H5P gives a piece by itself («Bilete utan tittel», Untitled Image) is left out; it repeats the
 *     type.
 *   - SECURITY: a title is given as the author wrote it, so with `<` and `&` as signs. The pages write a line as text and
 *     never into HTML.
 *   - `path` is what «Gå til feltet» (Go to the field) takes (./render/client/editorFields.js).
 *   - PRIVACY: titles are the author's own words. They go into the answer to the author and never into the log.
 * Collaborators: ./lostFiles.ts, ./pieceTitle.ts, ../http/routes/contentRoutes.ts (the answer of a save),
 *   ../http/h5pErrorResponse.ts (of a new version that was not made), ./render/client/editorLostFiles.js and
 *   ./render/client/editorPage.js (show them).
 * Tests: apps/server/test/h5p/lostFileMessages.test.ts, apps/server/test/http/lostFiles.int.test.ts
 */
import { t, type Locale, type MessageKey } from '../i18n/translate.js';
import type { LostFile } from './lostFiles.js';
import type { PieceTitle } from './pieceTitle.js';

/** One line for the author. */
export interface LostFileMessage {
  readonly message: string;
  /** The field to fill in, e.g. `questions[0].params.media`. */
  readonly path: string;
}

/** The longest title shown; the rest is cut. */
const MAX_TITLE = 80;
/** `untitled` of H5P's editor: «Bilete utan tittel» (nn), «Uten tittel Bilde» (nb), Untitled Image (en). */
const TITLE_BY_H5P = /^(untitled|uten tittel)\b|\butan tittel$/i;

/**
 * A title as the author wrote it.
 * WHY: a save stores `<`, `>` and `&` in a title as `&lt;`, `&gt;` and `&amp;` (./semantics/lumiTextSanitizer.ts).
 */
const asWritten = (title: string): string =>
  title.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

/** The lists of the ten types that an author counts in, and how a place in them is said. */
const COUNTED_LISTS: Readonly<Record<string, MessageKey>> = {
  'presentation.slides': 'page.lostFiles.place.slide',
  chapters: 'page.lostFiles.place.chapter',
  questions: 'page.lostFiles.place.question',
  hotspots: 'page.lostFiles.place.hotspot',
  content: 'page.lostFiles.place.row',
};

/** An Interactive Video's interactions, which the author sees at their time on the film and not in a list. */
const VIDEO_INTERACTIONS = 'interactiveVideo.assets.interactions';
type VideoInteraction = { readonly duration?: { readonly from?: number } } | undefined;

const kindOf = ({ mimeType = '' }: LostFile): MessageKey => {
  if (mimeType.startsWith('image/')) return 'page.lostFiles.kind.image';
  if (mimeType.startsWith('video/')) return 'page.lostFiles.kind.video';
  if (mimeType.startsWith('audio/')) return 'page.lostFiles.kind.audio';
  return /vtt/i.test(mimeType) ? 'page.lostFiles.kind.captions' : 'page.lostFiles.kind.file';
};

/** Where an author finds a place: the number in a counted list, or the time of a video's interaction. */
function placeOf({ params, jsonPath }: LostFile, locale: Locale): string {
  const [, list = '', index = ''] = /^\$\.([\w.]+)\[(\d+)\]/.exec(jsonPath) ?? [];
  if (list === VIDEO_INTERACTIONS) {
    const { interactiveVideo } = params as {
      interactiveVideo: { assets: { interactions: VideoInteraction[] } };
    };
    const from = Math.floor(Number(interactiveVideo.assets.interactions[Number(index)]?.duration?.from ?? 0));
    if (!Number.isFinite(from) || from < 0) return '';
    const number = `${Math.floor(from / 60)}:${String(from % 60).padStart(2, '0')}`;
    return t('page.lostFiles.place.time', { number }, locale);
  }
  const counted = Object.hasOwn(COUNTED_LISTS, list) ? COUNTED_LISTS[list] : undefined;
  return counted ? t(counted, { number: Number(index) + 1 }, locale) : '';
}

/** The pieces around a place, the innermost first, by their type and title. */
function piecesAround({ params, jsonPath }: LostFile): { machineName: string; title: string }[] {
  const pieces = [];
  let at: unknown = params;
  for (const [key] of jsonPath.slice(1).matchAll(/[^.[\]]+/g)) {
    at = (at as Record<string, unknown> | undefined)?.[key];
    const { library, metadata } = (at ?? {}) as { library?: unknown; metadata?: { title?: unknown } };
    if (typeof library === 'string') {
      const title = typeof metadata?.title === 'string' ? asWritten(metadata.title).trim() : '';
      pieces.unshift({ machineName: library.split(' ')[0] ?? library, title });
    }
  }
  return pieces;
}

function lineFor(lost: LostFile, locale: Locale, pieceTitle: PieceTitle): string {
  const named = piecesAround(lost).map(({ machineName, title }) => {
    const type = pieceTitle(machineName, locale);
    if (title === '' || TITLE_BY_H5P.test(title)) return type;
    // WHY: by signs and not by JavaScript's units, of which an emoji has two; half of one is shown as a broken sign.
    const signs = Array.from(title);
    const shown = signs.length > MAX_TITLE ? `${signs.slice(0, MAX_TITLE).join('').trimEnd()}…` : title;
    return t('page.lostFiles.titled', { type, title: shown }, locale);
  });
  const joined = named.length
    ? named.reduce((inner, outer) => t('page.lostFiles.inside', { inner, outer }, locale))
    : '';
  const place = placeOf(lost, locale);
  const params = {
    file: t(kindOf(lost), {}, locale),
    piece: joined || t('page.lostFiles.activity', {}, locale),
    place,
  };
  return t(place ? 'page.lostFiles.lineWithPlace' : 'page.lostFiles.line', params, locale);
}

/**
 * The lines for the author, one for each field without its file.
 * @param lost - What the save left without a file.
 * @param locale - The author's language.
 * @param pieceTitle - The names of the types, as the editor's list has them.
 * @returns The lines, in the order of the activity.
 * @spec H5P-006
 */
export function lostFileMessages(
  lost: readonly LostFile[],
  locale: Locale,
  pieceTitle: PieceTitle = (machineName) => machineName,
): LostFileMessage[] {
  const byField = new Map<string, LostFileMessage>();
  for (const one of lost) {
    // WHY: a film or a sound is a list of versions in one field of the form, and the field is what the author fills in.
    const path = one.jsonPath.replace(/^\$\.?/, '').replace(/\[\d+\]$/, '');
    if (!byField.has(path)) byField.set(path, { message: lineFor(one, locale, pieceTitle), path });
  }
  return [...byField.values()];
}

/**
 * The same lines as errors of a refusal, each a statement that stands on its own after «Feil:» (Error).
 * @param lost - The places whose file is gone.
 * @param locale - The author's language.
 * @param pieceTitle - The names of the types, as the editor's list has them.
 * @returns The errors, in the order of the activity.
 * @spec PROD-007
 */
export const goneFileErrors = (
  lost: readonly LostFile[],
  locale: Locale,
  pieceTitle?: PieceTitle,
): LostFileMessage[] =>
  lostFileMessages(lost, locale, pieceTitle).map(({ message, path }) => ({
    message: t('page.lostFiles.gone', { line: message }, locale),
    path,
  }));
