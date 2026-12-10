/**
 * Tests for the save-time sub-content policy: allowed libraries, DragQuestion and sanitised list items and titles.
 *
 * Spec: H5P-002, SEC-008
 */
import { describe, it, expect, afterAll } from 'vitest';
import { LibraryManager, fsImplementations } from '@lumieducation/h5p-server';
import { SemanticsEnforcer } from '../../../src/h5p/lumiInternals.js';
import { SubContentPolicy } from '../../../src/h5p/semantics/SubContentPolicy.js';
import { removeExcludedChoices } from '../../../src/h5p/semantics/excludedEditorChoices.js';
import { removeSyntheticLibraryDirs, syntheticLibraryDir } from '../../support/syntheticLibraries.js';

afterAll(removeSyntheticLibraryDirs);

const XSS = '<img src=x onerror=alert(1)>Svar';
const MAIN = { machineName: 'H5P.QSet', majorVersion: 1, minorVersion: 0 };
const LIBRARIES = [
  {
    machineName: 'H5P.QSet',
    runnable: true,
    semantics: [
      { name: 'introduction', type: 'text', tags: ['strong'] },
      { name: 'notes', type: 'list', field: { name: 'note', type: 'text' } },
      {
        name: 'questions',
        type: 'list',
        field: { name: 'q', type: 'library', options: ['H5P.MultiChoice 1.16', 'H5P.DragQuestion 1.14'] },
      },
    ],
  },
  {
    machineName: 'H5P.MultiChoice',
    minorVersion: 16,
    semantics: [{ name: 'answers', type: 'list', field: { name: 'answer', type: 'text', tags: ['strong'] } }],
  },
  { machineName: 'H5P.DragQuestion', minorVersion: 14 },
];

const manager = (alter = true) =>
  new LibraryManager(
    new fsImplementations.FileLibraryStorage(syntheticLibraryDir(LIBRARIES)),
    undefined,
    alter ? removeExcludedChoices : undefined,
  );

const question = (library: string, answers: string[] = ['ok'], title = 'Q') => ({
  library,
  params: { answers },
  metadata: { title },
  subContentId: '5f1c2a3b-4d5e-4f60-8a7b-9c0d1e2f3a4b',
});

describe('[H5P-002] sub-content rules on save', () => {
  it('[H5P-002] refuses H5P.DragQuestion as a list item, also when the semantics still offer it', async () => {
    for (const alter of [true, false]) {
      const params = { questions: [question('H5P.MultiChoice 1.16'), question('H5P.DragQuestion 1.14')] };
      await expect(new SubContentPolicy(manager(alter)).enforce(params, {}, MAIN)).rejects.toMatchObject({
        errorId: 'hvl:sub-content-not-allowed',
        httpStatusCode: 403,
        replacements: { library: 'H5P.DragQuestion' },
      });
    }
  });

  it('[H5P-002] refuses libraries and versions a field does not offer', async () => {
    for (const library of ['H5P.TrueFalse 1.8', 'H5P.MultiChoice 1.15', 'nonsense']) {
      const params = { questions: [question(library)] };
      await expect(new SubContentPolicy(manager()).enforce(params, {}, MAIN)).rejects.toMatchObject({
        httpStatusCode: 403,
      });
    }
    await expect(
      new SubContentPolicy(manager()).enforce({ questions: [question('H5P.MultiChoice 1.16')] }, {}, MAIN),
    ).resolves.toBe(0);
  });

  it('[H5P-002] refuses a library hidden under a key no field defines, which Lumi would still load', async () => {
    // Arrange: a library under an undefined key, and one deep inside a sub-content's params.
    const hidden = [
      { questions: [question('H5P.MultiChoice 1.16')], extra: question('H5P.DragQuestion 1.14') },
      {
        questions: [
          { ...question('H5P.MultiChoice 1.16'), params: { deep: [{ library: 'H5P.TrueFalse 1.8' }] } },
        ],
      },
    ];
    // Act and assert: each hidden library is refused.
    for (const params of hidden) {
      await expect(new SubContentPolicy(manager()).enforce(params, {}, MAIN)).rejects.toMatchObject({
        errorId: 'hvl:sub-content-not-allowed',
        httpStatusCode: 403,
      });
    }
    // Act and assert: a plain value under a "library" key is no reason to refuse the save.
    // WHY: Lumi only collects "Name x.y" values, so a plain text called "library" is not a dependency; the key
    // no field defines is removed like any other (D-123).
    const label = { questions: [question('H5P.MultiChoice 1.16')], note: { library: 'school library' } };
    await expect(new SubContentPolicy(manager()).enforce(label, {}, MAIN)).resolves.toBe(1);
    expect(label).not.toHaveProperty('note');
  });
});

describe('[SEC-008] text that Lumi does not sanitise', () => {
  it('[SEC-008] sanitises list-item text at the top level and inside sub-content', async () => {
    const params = {
      notes: [XSS],
      questions: [question('H5P.MultiChoice 1.16', [XSS, '<strong>riktig</strong><script>x()</script>'])],
    };
    await new SubContentPolicy(manager()).enforce(params, {}, MAIN);
    const answers = params.questions[0]?.params.answers ?? [];
    for (const text of [...params.notes, ...answers]) {
      expect(text).not.toMatch(/onerror|<img|<script/);
    }
    expect(answers[1]).toBe('<strong>riktig</strong>');
  });

  it('[SEC-008] sanitises the titles of the content and of each sub-content', async () => {
    const metadata = { title: `${XSS}</script>`, license: 'U', source: 'https://example.org/?a=1&b=2' };
    const params = { questions: [question('H5P.MultiChoice 1.16', ['ok'], XSS)] };
    await new SubContentPolicy(manager()).enforce(params, metadata, MAIN);
    expect(metadata.title).not.toMatch(/onerror|<img|<\/script/);
    expect(metadata.source).toBe('https://example.org/?a=1&b=2');
    expect(params.questions[0]?.metadata.title).not.toMatch(/onerror|<img/);
  });

  it('[SEC-008] every metadata string the "Rights of use" dialog shows is plain text; source stays a web link', async () => {
    // Arrange: the payload in every metadata string, and a script link as a sub-content's source.
    const payload = '<img src=x onerror=alert(1)>';
    const metadata = {
      title: 'T',
      license: 'CC BY',
      licenseVersion: `4.0${payload}`,
      licenseExtras: payload,
      contentType: payload,
      yearFrom: `2020${payload}`,
      yearTo: payload,
      authors: [{ name: payload, role: payload }],
      changes: [{ author: 'A', log: payload, date: payload }],
      source: `https://x.example/"><img src=x onerror=alert(1)>`,
    };
    const sub = {
      ...question('H5P.MultiChoice 1.16'),
      metadata: { licenseExtras: payload, source: 'javascript:alert(1)//' },
    };
    // Act
    await new SubContentPolicy(manager()).enforce({ questions: [sub] }, metadata, MAIN);
    // Assert: markup is gone, the source is an escaped web link, and empty or unsafe values are dropped.
    expect(JSON.stringify(metadata)).not.toMatch(/<img|onerror=alert\(1\)>|">/);
    expect(metadata.source).toBe('https://x.example/%22%3E%3Cimg%20src=x%20onerror=alert(1)%3E');
    expect(metadata.yearFrom).toBe('2020');
    expect(sub.metadata).toEqual({});
    expect(metadata).not.toHaveProperty('licenseExtras');
  });

  it('[SEC-008] on save, rights-of-use values under unknown keys are removed and an unsafe file path is refused', async () => {
    const params = { introduction: 'ok', extra: { metadata: { license: 'CC BY', title: `T${XSS}` } } };
    await new SubContentPolicy(manager()).enforce(params, {}, MAIN);
    expect(params).toEqual({ introduction: 'ok' });
    const unsafe = { introduction: 'ok', extra: { path: 'a.png" onerror="x' } };
    await expect(new SubContentPolicy(manager()).enforce(unsafe, {}, MAIN)).rejects.toMatchObject({
      errorId: 'hvl:unsafe-file-path',
      httpStatusCode: 400,
    });
  });

  it('[SEC-008] together with Lumi enforcer, no text in the content can carry script', async () => {
    const lumi = manager();
    const params = {
      introduction: XSS,
      notes: [XSS],
      questions: [question('H5P.MultiChoice 1.16', [XSS])],
    };
    await new SubContentPolicy(lumi).enforce(params, {}, MAIN);
    await new SemanticsEnforcer(lumi).enforceSemanticStructure(params, MAIN);
    expect(JSON.stringify(params)).not.toMatch(/onerror|<img|<script/);
  });
});
