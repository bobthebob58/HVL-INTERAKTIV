/**
 * routeTable — how the preview answers each route of the API list (D-184): a sample answer, a sample file, an answer
 * that changes nothing, a refusal (every save), or not served.
 *
 * Why: NFR-008's preview answers every question the web app's pages ask, from samples. A test holds this table equal
 *      to `API_ROUTES` (packages/api-contract), so a route added to the contract cannot be forgotten here.
 * Spec: NFR-008
 * Invariants:
 *   - Exactly one kind for each `operationId` of `API_ROUTES`, and no other key.
 *   - Every route that would change stored data is `refuse`: the preview saves nothing.
 *   - A refusal carries `PREVIEW_READ_ONLY_CODE`, never a code the web app reacts to (a 401 starts its sign-in
 *     retry; a publish code opens the publish checks).
 * Collaborators: ./apiAnswers.mjs, packages/api-contract/src/apiRoutes.ts.
 * Tests: tools/web-preview/test/routeTable.test.mjs
 */

/** The error code of a refused save. */
export const PREVIEW_READ_ONLY_CODE = 'hvl:preview-read-only';

/**
 * The kind of answer for each route, by `operationId`:
 * `sample` (sample data), `file` (a small sample file), `readOnly` (computed, changes nothing), `refuse` (a save,
 * refused with 409) and `absent` (404).
 */
export const ROUTE_KINDS = Object.freeze({
  getMe: 'sample',
  dismissNotice: 'refuse',
  listContent: 'sample',
  getContent: 'sample',
  getFindings: 'sample',
  publishContent: 'refuse',
  unpublishContent: 'refuse',
  changeSharing: 'refuse',
  // WHY: the server's API description is not a page; the preview does not serve it.
  getApiDocs: 'absent',
  getStudioOverview: 'sample',
  getStudioGuide: 'sample',
  getPatternDetail: 'sample',
  createActivityFromPattern: 'refuse',
  getLearningDesign: 'sample',
  replaceLearningDesign: 'refuse',
  getCourseCodeSuggestions: 'sample',
  getCourseOutcomes: 'sample',
  getPlanner: 'sample',
  searchPeople: 'sample',
  listCoAuthors: 'sample',
  addCoAuthor: 'refuse',
  removeCoAuthor: 'refuse',
  getBankListing: 'sample',
  listInBank: 'refuse',
  unlistFromBank: 'refuse',
  getBank: 'sample',
  duplicateContent: 'refuse',
  getMappeActivities: 'sample',
  getMappeCriteriaSets: 'sample',
  // WHY: the word count is worked out from what the page sends and stored nowhere; the sample stands for it.
  previewMappe: 'readOnly',
  // WHY: the Markdown download is a sample file; the PDF download is refused with its own message.
  exportMappe: 'file',
  listArchivedContent: 'sample',
  countCanvasCourses: 'sample',
  archiveContent: 'refuse',
  restoreContent: 'refuse',
  listAllContent: 'sample',
  handOverContent: 'refuse',
  searchPeopleAsAdmin: 'sample',
  getInsight: 'sample',
  getInsightContexts: 'sample',
  exportInsightCsv: 'file',
  getInsightFindings: 'sample',
  // WHY: the H5P player is a placeholder in the preview, so no learning data is sent; a batch would be stored.
  postXapiBatch: 'refuse',
  getGradeSyncStatus: 'sample',
  retryGradeSync: 'refuse',
});

/**
 * The `either` routes only an author may use: a learner, in the portal or in Canvas, gets 403, as from the server.
 * Every other `either` route is open to anyone signed in or launched.
 */
export const AUTHOR_ONLY = new Set([
  'getFindings',
  'publishContent',
  'unpublishContent',
  'changeSharing',
  'getInsight',
  'getInsightContexts',
  'exportInsightCsv',
  'getInsightFindings',
  'getGradeSyncStatus',
  'retryGradeSync',
]);
