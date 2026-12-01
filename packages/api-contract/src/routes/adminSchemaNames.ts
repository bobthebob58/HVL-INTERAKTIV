/**
 * adminSchemaNames — the component names of the schemas the admin page's routes use: the list's page, and the
 * hand-over's body and answer (query parameters are described inline, ../openApi.ts).
 *
 * Why: the OpenAPI document refers to request and answer schemas by name (D-077); D-099 keeps one name list per area,
 *      like the registry (./adminRoutes.ts).
 * Spec: DOC-012, PROD-017
 * Invariants:
 *   - A name is unique across every area and both lists; ../apiSchemaNames.ts refuses a repeated name. The people
 *     search's schemas keep their names in ./collaborationSchemaNames.ts.
 * Collaborators: ./adminRoutes.ts, ../apiSchemaNames.ts, ../admin.ts.
 * Tests: packages/api-contract/test/openApi.test.ts, packages/api-contract/test/adminSchemas.test.ts
 */
import * as admin from '../admin.js';
import type { ApiSchemaNames } from '../apiRouteTypes.js';

/** The named schemas of this area. */
export const ADMIN_SCHEMA_NAMES: ApiSchemaNames = {
  request: { HandOverRequest: admin.handOverRequestSchema },
  response: {
    AdminContentItem: admin.adminContentItemSchema,
    AdminContentPage: admin.adminContentPageSchema,
    HandOverResponse: admin.handOverResponseSchema,
  },
};
