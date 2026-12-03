/**
 * videoSources — the video files and text tracks of an `H5P.InteractiveVideo` or `H5P.Video` node, and every field
 * of a node that holds video files.
 *
 * Why: the types store the same things in different places. InteractiveVideo keeps files in
 *      `interactiveVideo.video.files` and tracks in `interactiveVideo.video.textTracks.videoTrack`; H5P.Video keeps
 *      files in `sources` and tracks in `a11y` (a one-field group, which H5P stores as the list itself). An
 *      `H5P.QuestionSet` has two more video fields, the videos it plays at its end (`endGame.successVideo` and
 *      `endGame.failVideo`), which it hands to H5P.Video as sources when `endGame.showAnimations` is set.
 * Spec: UD-021, DATA-011
 * Invariants:
 *   - A node with no video file has no video (`undefined`); rules then have nothing to check.
 *   - Track kinds are as stored; a missing or empty kind stays `undefined` or `''` (the editor always writes one,
 *     but H5P.Video does not show a track without it, so rules must not assume a default).
 *   - `videoFieldsOf` lists every field of type `video` in the installed content types (the three above); a field
 *     without files is left out, and so are a QuestionSet's end videos while `endGame.showAnimations` is not set:
 *     it shows them to no learner then.
 * Collaborators: ./rules/videoCaptionsRule.ts, ./rules/videoTranscriptRule.ts, ./rules/videoSourceRule.ts.
 * Tests: apps/server/test/validation/rules/videoCaptionsRule.test.ts,
 *   apps/server/test/validation/rules/videoSourceRule.test.ts
 */
import type { ContentNode } from './contentWalker.js';
import { pathOf } from './contentPath.js';
import { asArray, asString, fieldAt } from './paramReaders.js';

/** A text track (WebVTT file) of a video. */
export interface VideoTrack {
  /** `subtitles`, `captions`, `descriptions`, `chapters`, or `undefined` when not set. */
  readonly kind: string | undefined;
  /** The track file's path, or `''` when no file is uploaded. */
  readonly file: string;
}

/** The video of one node. */
export interface NodeVideo {
  /** Path of the files field (for findings about the video itself). */
  readonly filesPath: string;
  /** Each file's path or URL. */
  readonly files: readonly string[];
  /** Path of the text-track field. */
  readonly tracksPath: string;
  readonly tracks: readonly VideoTrack[];
}

const filePaths = (value: unknown): string[] =>
  asArray(value)
    .map((file) => asString(fieldAt(file, 'path')) ?? '')
    .filter((path) => path !== '');

const tracksOf = (value: unknown): VideoTrack[] =>
  asArray(value).map((track) => ({
    kind: asString(fieldAt(track, 'kind')),
    file: asString(fieldAt(track, 'track', 'path')) ?? '',
  }));

/**
 * The video files and tracks of a node.
 * @param node - A walked node.
 * @returns Its video, or `undefined` for other content types and for a video without files.
 */
export function videoOf(node: ContentNode): NodeVideo | undefined {
  const { params, path } = node;
  let video: NodeVideo | undefined;
  if (node.machineName === 'H5P.InteractiveVideo') {
    const base = ['interactiveVideo', 'video'] as const;
    video = {
      filesPath: pathOf(path, ...base, 'files'),
      files: filePaths(fieldAt(params, ...base, 'files')),
      tracksPath: pathOf(path, ...base, 'textTracks'),
      tracks: tracksOf(fieldAt(params, ...base, 'textTracks', 'videoTrack')),
    };
  } else if (node.machineName === 'H5P.Video') {
    video = {
      filesPath: pathOf(path, 'sources'),
      files: filePaths(fieldAt(params, 'sources')),
      tracksPath: pathOf(path, 'a11y'),
      tracks: tracksOf(fieldAt(params, 'a11y')),
    };
  }
  return video && video.files.length > 0 ? video : undefined;
}

/** A field that holds video files. */
export interface VideoField {
  /** Path of the field, from the params root. */
  readonly path: string;
  /** Each file's path or URL. */
  readonly files: readonly string[];
}

/** The videos an `H5P.QuestionSet` plays when the learner has passed or failed. */
const END_VIDEOS = ['successVideo', 'failVideo'] as const;

/**
 * Every field of a node that holds video files.
 * @param node - A walked node.
 * @returns The video of an InteractiveVideo or H5P.Video, or the end videos a QuestionSet shows; fields with a
 *   file only.
 */
export function videoFieldsOf(node: ContentNode): readonly VideoField[] {
  const video = videoOf(node);
  if (video) return [{ path: video.filesPath, files: video.files }];
  if (node.machineName !== 'H5P.QuestionSet') return [];
  // UPSTREAM: https://github.com/h5p/h5p-question-set/blob/1.21.13/js/questionset.js plays them only when set.
  if (fieldAt(node.params, 'endGame', 'showAnimations') !== true) return [];
  return END_VIDEOS.map((name) => ({
    path: pathOf(node.path, 'endGame', name),
    files: filePaths(fieldAt(node.params, 'endGame', name)),
  })).filter((field) => field.files.length > 0);
}

/**
 * The origin of an absolute http(s) URL.
 * @param file - A file path or URL.
 * @returns e.g. `https://hvl.cloud.panopto.eu`, or `undefined` for a relative path or another scheme.
 */
export function originOf(file: string): string | undefined {
  if (!/^https?:\/\//i.test(file)) return undefined;
  try {
    return new URL(file).origin;
  } catch {
    return undefined;
  }
}
