/**
 * people — the preview's made-up staff (D-184): the reviewer's own account when they are the teacher, and colleagues
 * to search for, share with and hand activities to. No learner appears by name anywhere in the preview.
 *
 * Why: NFR-008's reviewer should see the sharing, co-author and admin views filled in. The names are invented and
 *      belong to no one at HVL.
 * Spec: NFR-008
 * Invariants:
 *   - Staff only, with invented names and fixed IDs; no e-mail address, Feide ID or learner (CLAUDE.md §1).
 *   - A search matches a part of the name, ignoring case, and returns at most ten, as the API does.
 *   - An activity has one owner on every page (`ownerOf`): the sharing tab, the content bank and the admin list.
 * Collaborators: ./sampleAnswers.mjs, ./activities.mjs.
 * Tests: tools/web-preview/test/routeTable.test.mjs
 */

/** The sample ID with the given number. */
const id = (n) => `7c0ffee0-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** The reviewer's own account when they are the teacher. */
export const SELF = { userId: id(1), displayName: 'Kari Nordmann' };

/** The made-up colleagues. */
export const PEOPLE = [
  { userId: id(2), displayName: 'Ingrid Fjell' },
  { userId: id(3), displayName: 'Ola Lie' },
  { userId: id(4), displayName: 'Siri Berg' },
  { userId: id(5), displayName: 'Jonas Dal' },
  { userId: id(6), displayName: 'Marit Haug' },
];

/**
 * The colleagues whose name holds the search text.
 * @param {string | null} query - What was typed.
 * @returns {Array<{ userId: string, displayName: string }>} At most ten.
 */
export const searchPeople = (query) => {
  const text = (query ?? '').trim().toLocaleLowerCase('nn');
  return PEOPLE.filter((person) => person.displayName.toLocaleLowerCase('nn').includes(text)).slice(0, 10);
};

/**
 * The owner of a sample activity: the reviewer for their own, Ingrid Fjell for those the reviewer co-authors.
 * @param {{ role: 'owner' | 'coAuthor' | null }} activity - A sample activity.
 * @returns {{ userId: string, displayName: string }} The owner, the same on every page.
 */
export const ownerOf = (activity) => (activity.role === 'coAuthor' ? PEOPLE[0] : SELF);

/**
 * The owner and co-authors of an activity, as the sharing tab shows them.
 * @param {'owner' | 'coAuthor' | null} role - The reviewer's role on the activity.
 * @returns {object} The `GET /api/content/:contentId/coauthors` answer.
 */
export const coAuthorsOf = (role) =>
  role === 'coAuthor'
    ? {
        owner: PEOPLE[0],
        coAuthors: [
          { ...SELF, isSelf: true },
          { ...PEOPLE[1], isSelf: false },
        ],
        mayManage: false,
      }
    : {
        owner: SELF,
        coAuthors: [
          { ...PEOPLE[2], isSelf: false },
          { ...PEOPLE[3], isSelf: false },
        ],
        mayManage: true,
      };
