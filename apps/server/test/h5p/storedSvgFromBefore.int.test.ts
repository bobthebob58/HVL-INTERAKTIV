/**
 * Integration test of an activity that already holds an SVG file (stored before SVG stopped being accepted,
 * D-155), on a real content type: the file stays, a copy of the activity carries it along as it is stored, and
 * the header rule gives both names a plain download.
 *
 * Why: no SVG comes in any more, but nothing converts or removes the ones that are there. A copy of an activity
 *      copies its stored files from one activity's storage to another's without running the upload checks (Lumi's
 *      paste copy here; the duplicator's own copier for a name Lumi does not take, ownFileCopies.ts), so this is
 *      how an SVG still moves. The test pins that it moves unchanged and which headers its name gets; that the
 *      files route answers with those headers is in ../http/filesOrigin.int.test.ts.
 * Spec: SEC-001, SEC-004, PROD-007
 */
import { Readable } from 'node:stream';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { contentFileHeaders } from '../../src/security/ContentFileHeaders.js';
import {
  openDuplicateBench,
  type DuplicateBench,
} from '../learningDesign/collaboration/duplicateFilesBench.js';
import { pastedName } from '../learningDesign/collaboration/duplicateFilesPasteSource.js';
import { describeWithRealPackages } from '../support/realPackages.js';
import { describeWithServices } from '../support/services.js';

const OLD_SVG = 'images/gamal-teikning.svg';
const DRAWING =
  '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>';

describeWithServices('[SEC-001] an SVG that was stored before SVG stopped being accepted', () => {
  describeWithRealPackages('[SEC-001] real content types', () => {
    let bench: DuplicateBench;

    beforeAll(async () => {
      bench = await openDuplicateBench();
    }, 180_000);
    afterAll(() => bench.close());

    it('[SEC-001] the file stays, a copy of the activity carries it along unchanged, and both names get the download headers', async () => {
      // Arrange: a bank activity with an SVG put straight into its storage, as an upload before D-155 left one
      const sourceId = await bench.importExample('H5P.ImageHotspots', true);
      const storage = bench.tb.runtime.editor.contentManager.contentStorage;
      await storage.addFile(sourceId, OLD_SVG, Readable.from([Buffer.from(DRAWING)]));
      const { source, params } = await bench.pasteFrom(sourceId);
      const image = (params as unknown as { image: { path: string; mime: string } }).image;
      image.path = `../${sourceId}/${OLD_SVG}`;
      image.mime = 'image/svg+xml';
      // Act: a colleague saves a copy whose picture is that file
      const copyId = await bench.saveCopy(params, source);
      const copied = (await bench.filesOf(copyId)).filter((file) => pastedName(OLD_SVG).test(file.filename));
      const kept = (await bench.filesOf(sourceId)).filter((file) => file.filename === OLD_SVG);
      // Assert: one copy, byte for byte, and the source's file as it was
      expect(copied).toHaveLength(1);
      expect(kept).toHaveLength(1);
      expect(copied[0]?.sha256).toBe(kept[0]?.sha256);
      // Assert: the header rule gives both names a plain download, which a browser does not draw
      for (const name of [OLD_SVG, copied[0]?.filename ?? '']) {
        expect(contentFileHeaders(name)['Content-Type']).toBe('application/octet-stream');
        expect(contentFileHeaders(name)['Content-Disposition']).toMatch(/^attachment;/);
      }
    }, 60_000);
  });
});
