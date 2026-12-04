/**
 * Tests for packing a content type's `.h5p`: the library closure, sub-content libraries, Nynorsk defaults, assets,
 * byte-for-byte reproducible output, and the extra pieces the piece register adds (D-204).
 *
 * Spec: H5P-003, H5P-002
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import yauzl from 'yauzl';
import { libraryClosure, packContentType, subContentLibraries } from '../packContentTypes.mjs';

const dirs = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'h5p-pack-'));
  dirs.push(dir);
  return dir;
};
const dep = (name, v) => ({
  machineName: name,
  majorVersion: Number(v.split('.')[0]),
  minorVersion: Number(v.split('.')[1]),
});
const writeJson = (path, value) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
};

/** Three libraries: Main → Helper (preloaded), Main → Editor widget (editor), and a sub-content Text type. */
function libraries() {
  const dir = temp();
  writeJson(join(dir, 'H5P.Main-1.2/library.json'), {
    ...dep('H5P.Main', '1.2'),
    embedTypes: ['iframe'],
    preloadedDependencies: [dep('H5P.Helper', '1.0')],
    editorDependencies: [dep('H5PEditor.Widget', '1.1')],
  });
  writeJson(join(dir, 'H5P.Main-1.2/semantics.json'), [{ name: 'label', type: 'text', default: 'Check' }]);
  writeJson(join(dir, 'H5P.Main-1.2/language/nn.json'), { semantics: [{ default: 'Sjekk' }] });
  writeJson(join(dir, 'H5P.Helper-1.0/library.json'), dep('H5P.Helper', '1.0'));
  writeJson(join(dir, 'H5PEditor.Widget-1.1/library.json'), dep('H5PEditor.Widget', '1.1'));
  writeJson(join(dir, 'H5P.Text-1.1/library.json'), dep('H5P.Text', '1.1'));
  writeJson(join(dir, 'H5P.Unused-1.0/library.json'), dep('H5P.Unused', '1.0'));
  return dir;
}
const textOf = (file, wanted) =>
  new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      zip.on('entry', (e) => {
        if (e.fileName !== wanted) return zip.readEntry();
        zip.openReadStream(e, (err, stream) => {
          if (err) return reject(err);
          const chunks = [];
          stream.on('data', (c) => chunks.push(c));
          stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        });
      });
      zip.on('end', () => resolve(undefined));
      zip.readEntry();
    });
  });
const entriesOf = (file) =>
  new Promise((resolve, reject) => {
    yauzl.open(file, { lazyEntries: false }, (error, zip) => {
      if (error) return reject(error);
      const names = [];
      zip.on('entry', (e) => names.push(e.fileName));
      zip.on('end', () => resolve(names));
    });
  });

describe('[H5P-003] packing a content type', () => {
  it('[H5P-003] finds sub-content libraries at any depth and the closure over preloaded and editor dependencies', () => {
    // Arrange
    const params = {
      a: [{ x: { library: 'H5P.Text 1.1', params: { b: { library: 'H5P.Helper 1.0', params: {} } } } }],
    };
    // Act
    const found = subContentLibraries(params).map((d) => d.machineName);
    const closure = libraryClosure(libraries(), [dep('H5P.Main', '1.2')]);
    // Assert
    expect(found.sort()).toEqual(['H5P.Helper', 'H5P.Text']);
    expect(closure).toEqual(['H5P.Helper-1.0', 'H5P.Main-1.2', 'H5PEditor.Widget-1.1']);
  });

  it('[H5P-003] writes h5p.json, defaulted content, assets and the needed libraries, reproducibly', async () => {
    // Arrange
    const libs = libraries();
    const examples = temp();
    writeFileSync(join(examples, 'pic.png'), 'png');
    const exampleFile = join(examples, 'Main.json');
    writeJson(exampleFile, {
      mainLibrary: 'H5P.Main-1.2',
      title: 'Døme',
      language: 'nn',
      license: 'U',
      params: { text: { library: 'H5P.Text 1.1', params: {} } },
      assets: { 'images/pic.png': 'pic.png' },
    });
    const out = temp();
    // Act
    const folders = await packContentType({ librariesDir: libs, exampleFile, outFile: join(out, 'a.h5p') });
    await packContentType({ librariesDir: libs, exampleFile, outFile: join(out, 'b.h5p') });
    // Assert
    expect(folders).toEqual(['H5P.Helper-1.0', 'H5P.Main-1.2', 'H5P.Text-1.1', 'H5PEditor.Widget-1.1']);
    const names = await entriesOf(join(out, 'a.h5p'));
    expect(names).toContain('h5p.json');
    expect(names).toContain('content/images/pic.png');
    expect(names.some((n) => n.startsWith('H5P.Unused'))).toBe(false);
    expect(readFileSync(join(out, 'a.h5p')).equals(readFileSync(join(out, 'b.h5p')))).toBe(true);
  });

  it('[H5P-002] adds the extra pieces with their closure, and leaves h5p.json and the content as the example’s', async () => {
    // Arrange: H5P.Extra needs H5P.Helper (already packed), a library of its own and an editor widget of its own,
    // and that library an editor widget again; the example uses none of them
    const libs = libraries();
    writeJson(join(libs, 'H5P.Extra-1.0/library.json'), {
      ...dep('H5P.Extra', '1.0'),
      preloadedDependencies: [dep('H5P.Helper', '1.0'), dep('H5P.Timer', '0.4')],
      editorDependencies: [dep('H5PEditor.Colour', '1.3')],
    });
    writeJson(join(libs, 'H5P.Timer-0.4/library.json'), {
      ...dep('H5P.Timer', '0.4'),
      editorDependencies: [dep('H5PEditor.Clock', '1.0')],
    });
    for (const [name, version] of [
      ['H5PEditor.Colour', '1.3'],
      ['H5PEditor.Clock', '1.0'],
    ])
      writeJson(join(libs, `${name}-${version}/library.json`), dep(name, version));
    const exampleFile = join(temp(), 'Main.json');
    writeJson(exampleFile, {
      mainLibrary: 'H5P.Main-1.2',
      title: 'Døme',
      language: 'nn',
      license: 'U',
      params: {},
    });
    const out = temp();
    // Act
    const plain = await packContentType({ librariesDir: libs, exampleFile, outFile: join(out, 'plain.h5p') });
    const folders = await packContentType({
      librariesDir: libs,
      exampleFile,
      outFile: join(out, 'extra.h5p'),
      extraLibraries: ['H5P.Extra 1.0'],
    });
    // Assert
    const added = ['H5P.Extra-1.0', 'H5P.Timer-0.4', 'H5PEditor.Clock-1.0', 'H5PEditor.Colour-1.3'];
    expect(folders).toEqual([...plain, ...added].sort());
    for (const name of ['h5p.json', 'content/content.json'])
      expect(await textOf(join(out, 'extra.h5p'), name)).toBe(await textOf(join(out, 'plain.h5p'), name));
  });

  it('[H5P-002] refuses an extra piece that is not written as `Name major.minor`', async () => {
    // Arrange
    const libs = libraries();
    const exampleFile = join(temp(), 'Main.json');
    writeJson(exampleFile, {
      mainLibrary: 'H5P.Main-1.2',
      title: 'Døme',
      language: 'nn',
      license: 'U',
      params: {},
    });
    // Act and assert
    for (const extra of ['H5P.Extra', 'H5P.Extra-1.0', '../H5P.Extra 1.0'])
      await expect(
        packContentType({
          librariesDir: libs,
          exampleFile,
          outFile: join(temp(), 'x.h5p'),
          extraLibraries: [extra],
        }),
      ).rejects.toThrow(/not a library name/);
  });
});
