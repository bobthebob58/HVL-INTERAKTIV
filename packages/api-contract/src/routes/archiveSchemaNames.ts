/**
 * archiveSchemaNames — the component names of the schemas the archive routes use: the owner's archived list and the
 * Canvas course count.
 *
 * Why: the OpenAPI document refers to answer schemas by name (D-077); D-099 keeps one name list per area, like the
 *      registry (./archiveRoutes.ts).
 * Spec: DOC-012, PROD-016
 * Invariants:
 *   - A name is unique across every area and both lists; ../apiSchemaNames.ts refuses a repeated name.
 * Collaborators: ./archiveRoutes.ts, ../apiSchemaNames.ts, ../archive.ts.
 * Tests: packages/api-contract/test/openApi.test.ts, packages/api-contract/test/archiveSchemas.test.ts
 */
import type { ApiSchemaNames } from '../apiRouteTypes.js';
import * as archive from '../archive.js';

/** The named schemas of this area: its routes have no body, so only answers. */
export const ARCHIVE_SCHEMA_NAMES: ApiSchemaNames = {
  request: {},
  response: {
    ArchivedContent: archive.archivedContentSchema,
    ArchivedContentList: archive.archivedContentListSchema,
    CanvasCourseCount: archive.canvasCourseCountSchema,
  },
};
