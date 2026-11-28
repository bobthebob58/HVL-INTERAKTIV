/**
 * packageContentFileTypes — an imported package's content files are of accepted types, checked by name before
 * anything is unpacked.
 *
 * Why: SEC-001 refuses SVG, and SEC-002 holds content files to a short list of types. Lumi checks a package's
 *      `content/` files against that list too, but its answer (`package-validation-failed`) reaches the author
 *      only as "the request could not be handled". An author who imports a package made elsewhere must be told
 *      which file stops it and, for an SVG picture, what to do (D-155).
 * Spec: SEC-001, SEC-002
 * Invariants:
 *   - Exactly the entries the unpacker writes out as content files are checked (`isUnpackedContentFile`): files
 *     under `content/` whose own name starts with neither a dot nor an underscore. Lumi reads no others as content:
 *     its PackageValidator passes over such names (a `.DS_Store` from a hand-made zip, say) and holds every other
 *     folder to the library list, which keeps `svg` for the libraries' own icons. Directory entries are skipped.
 *   - The extension is read as everywhere else (../../security/fileExtension.ts): the last one, lower-cased, as
 *     Lumi's check reads it too, so `Foto.JPG` is a `jpg`.
 *   - The first entry outside the list refuses the whole package, with the entry's name:
 *     `upload.package.svgNotAccepted` for an SVG, `upload.package.fileWithoutType` for a name without an
 *     extension, `upload.package.fileNotAllowed` for any other type. Nothing is unpacked or imported, so an
 *     activity is never imported without one of its files.
 *   - Only the zip's central directory is read, and the reader is always closed.
 *   - SECURITY: this check adds the message, not the refusal. Lumi's own check and the content check of every
 *     unpacked file (../../security/FileTypeSniffer.ts) stay behind it, and an entry this check passes over is
 *     never unpacked, so it cannot be stored.
 * Collaborators: ../../security/zipEntryGuard.ts (`inspectZip` has run, so every name is in one safe form),
 *   ./checkedPackageReading.ts (which entries are unpacked), ../../security/FileTypeSniffer.ts (the list),
 *   ../HvlH5PEditor.ts (calls it for every import).
 * Tests: apps/server/test/h5p/libraries/packageContentFileTypes.test.ts,
 *   apps/server/test/http/packageImportFileTypes.int.test.ts
 */
import { fileExtension } from '../../security/fileExtension.js';
import { ALLOWED_EXTENSIONS, SVG_EXTENSION } from '../../security/FileTypeSniffer.js';
import { openZip, readEntries, ZipRejectedError } from '../../security/zipEntryGuard.js';
import { isUnpackedContentFile } from './checkedPackageReading.js';

/**
 * Refuses a package that holds a content file of a type outside the list.
 * @param path - Path of the uploaded package, which `inspectZip` has accepted.
 * @throws ZipRejectedError `upload.package.svgNotAccepted`, `upload.package.fileWithoutType` or
 *   `upload.package.fileNotAllowed` (400), naming the first such entry; `upload.archive.unreadable` when the file is
 *   not a readable zip.
 */
export async function assertContentFileTypes(path: string): Promise<void> {
  const zip = await openZip(path);
  try {
    for await (const entry of readEntries(zip)) {
      // SECURITY: a backslash is read as a separator, as the extension reader does. That is the stricter reading:
      // an entry named `content\a.svg` is refused, though the unpacker takes no such entry for a content file.
      const name = entry.fileName.replace(/\\/g, '/');
      if (!isUnpackedContentFile(name)) continue;
      const extension = fileExtension(name);
      if (extension === SVG_EXTENSION) {
        throw new ZipRejectedError('upload.package.svgNotAccepted', { entry: name });
      }
      if (extension === '') throw new ZipRejectedError('upload.package.fileWithoutType', { entry: name });
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        throw new ZipRejectedError('upload.package.fileNotAllowed', { entry: name, extension });
      }
    }
  } finally {
    zip.close();
  }
}
