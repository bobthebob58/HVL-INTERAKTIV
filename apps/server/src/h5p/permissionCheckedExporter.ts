/**
 * permissionCheckedExporter — gives HvlH5PEditor a package exporter that asks HVL's permission system and closes
 * every file it opens.
 *
 * Why: Lumi 10.0.4 builds the editor's PackageExporter from the config, which carries no permission system, so a
 *      download would never be checked (H5PEditor.js:108). This replaces it with one that asks ours for
 *      `ContentPermission.Download` (`H5P-006`). Lumi's exporter also opens every file of a package ahead and leaves
 *      them open when the download stops, so each download gets views of the storages that do neither (`NFR-002`).
 * Spec: H5P-006, NFR-002
 * Invariants:
 *   - The exporter uses the editor's own library manager, content storage and path-length limit.
 *   - It is installed in the editor's constructor, before any route can call `exportContent`.
 *   - The exporter keeps the permission system in its own `permissionSystem`, where ./permissionSystemGuard.ts looks,
 *     and each download asks that same system before a file is opened.
 *   - The files of one download are never shared with another.
 * Collaborators: ./HvlH5PEditor.ts (the caller), ./packageFiles.ts (the views), ./permissionSystemGuard.ts (checks the
 *   exporter's system), ../http/routes/packageDownloadRoutes.ts (sends the package).
 * Tests: apps/server/test/h5p/HvlH5PEditor.library.test.ts, apps/server/test/h5p/permissionSystemGuard.test.ts,
 *   apps/server/test/h5p/permissionCheckedExporter.int.test.ts, apps/server/test/http/packageDownload.int.test.ts,
 *   apps/server/test/http/packageDownloadLeaving.int.test.ts, apps/server/test/http/packageDownloadFaults.int.test.ts
 */
import type { Writable } from 'node:stream';
import {
  PackageExporter,
  type ContentId,
  type H5PEditor,
  type IPermissionSystem,
  type IUser,
} from '@lumieducation/h5p-server';
import type { HvlH5pUser } from './HvlH5pUser.js';
import { PackageFiles } from './packageFiles.js';

/** Lumi's exporter, with one inner exporter for each download. */
class PermissionCheckedExporter extends PackageExporter {
  constructor(
    private readonly editor: H5PEditor,
    private readonly options: ConstructorParameters<typeof PackageExporter>[2],
  ) {
    super(editor.libraryManager, editor.contentStorage, options);
  }

  override async createPackage(contentId: ContentId, output: Writable, user: IUser): Promise<void> {
    // UPSTREAM: https://github.com/Lumieducation/H5P-Nodejs-library/blob/v10.0.4/packages/h5p-server/src/PackageExporter.ts
    // Lumi's exporter opens every file ahead, and neither it nor its archive (yazl) listens to the files or closes
    // them. The views can be removed when the exporter opens each file only when the archive reads it, listens to it
    // and closes it itself. A version that only closes its files, and still opens them ahead, is not enough: each
    // file would stay open from its queuing until its turn.
    const files = new PackageFiles(output);
    const { libraryManager, contentStorage } = this.editor;
    // SECURITY: the inner exporter does the checking of Download permission, so it gets the same permission system.
    const exporter = new PackageExporter(
      files.viewOf(libraryManager),
      files.viewOf(contentStorage),
      this.options,
    );
    await exporter.createPackage(contentId, output, user);
  }
}

/**
 * Replaces the editor's package exporter with one that checks Download permission and closes its files.
 * @param editor - The editor, during its construction.
 * @param permissionSystem - The permission system Lumi also holds.
 * @spec H5P-006, NFR-002
 */
export function usePermissionCheckedExporter(
  editor: H5PEditor,
  permissionSystem: IPermissionSystem<HvlH5pUser>,
): void {
  // SECURITY: without this, Lumi's exporter has no permission system and every download is allowed.
  (editor as unknown as { packageExporter: PackageExporter }).packageExporter = new PermissionCheckedExporter(
    editor,
    { exportMaxContentPathLength: editor.config.exportMaxContentPathLength, permissionSystem },
  );
}
