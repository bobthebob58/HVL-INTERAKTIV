/**
 * buildHistoryOwner — the owner form of the build-history check: the repository owner credited with a decision or a
 * request.
 *
 * Why: who asked for something is build history, and a newcomer needs the reason instead (D-206). The owner is also a
 *      role the project's rules name (a new dependency needs the owner's approval) and the word for the owner of an
 *      activity; those present-tense uses must pass, or the clean-up would reword correct text.
 * Spec: DOC-015, DOC-016
 * Invariants:
 *   - Counts the word owner, or repository owner, after «the» or «our», or where it opens a line, a bracket, a list
 *     item, a quote or a table cell, when a possessive and a noun of deciding follow, or a verb of deciding in the
 *     past or perfect tense, or decision, request or choice without the possessive. The nouns (NOUNS) are such as
 *     decision, request, choice or mock-up, perhaps after up to three words that describe them, as in
 *     «the owner's own later decision» or «the owner's two colour mock-ups». A word that starts a new phrase (an
 *     article, a preposition, a conjunction or a form of «be») ends the owner's phrase, and so does a word read as a
 *     verb: a modal or helping verb (will, may, can, must, does, has, not and the like), a verb of need (needs,
 *     requires, gets, awaits, waits, asks, seeks), a lower-case word that ends in a single «s» (lists, holds,
 *     lacks, receives; «access», «status», «analysis», «canvas» and «analytics» end otherwise), and a word of
 *     acting on a file (upload,
 *     download, import, export, save, delete, publish, restore, archive, launch, pull, push) but only before
 *     «request», where it names the request («the owner's upload request»). So «the owner's name in the request»,
 *     «the owner's account needs approval», «the owner's page lists requests» and «the owner's pull request» pass,
 *     while «the owner's archive decision» counts. Other verbs do not end the phrase: a word in «-ed» may be a
 *     participle that describes the noun («the owner's revised decision»), and a verb without an «s» cannot be told
 *     from a noun. A noun joined to more by a hyphen passes («the owner's request-id header»). Try and merge,
 *     which are verbs too, count as nouns only bare or after words of order or time
 *     («the owner's second quick try», «the owner's later merge»), so that «the owner's save will try» and
 *     «the owner's branches merge» pass. The verbs of deciding (VERBS) are such as decided, asked, approved or
 *     merged, also after «has» or «had», or after one adverb of time or addition (ADVERB: also, then, later, first,
 *     once and the like).
 *   - Also counts the owner as the subject of a past-tense verb of acting on the project (ACTED: made, set, opened,
 *     turned, gave, let, kept, removed, added, deleted, moved, changed, wrote, allowed, named, tried and the like),
 *     right after the owner or after one such adverb, as in «the owner made them public» or
 *     «the owner also tried the app». Here the owner opens with «the» or «our», a list item, a table cell or a
 *     bracket, never a bare line start or a hyphen: a wrapped line that starts with «owner» continues «its» or
 *     «the activity's» on the line before, and «co-owner» or «non-owner» is another person. Added and removed with a
 *     co-author as their object, or after one («a co-author the owner removed»), describe the app. ACTED is a
 *     closed list: it leaves out what an activity's owner does in the app (listed, accepted, published, archived,
 *     shared), which present-tense comments describe in the past tense
 *     («when the owner listed the activity»). It does not count the perfect tense («once the owner has made the
 *     ticket place» names a condition still to be met); a base form after a verb such as «lets», «makes» or «did»,
 *     after a modal («can the owner set …») or after «requires that» and the like («requires that the owner set a
 *     password»); a participle followed by a preposition such as by, from, to, in, as or of («the owner removed from
 *     the course loses access», «the owner kept as co-author»); or a noun compound followed by a form of «be» or a
 *     modal («the owner set is empty»).
 *   - Also counts such a verb of deciding followed by «by» or «with» the owner, such a noun followed by «of the
 *     owner», the owner followed by a comma and a date, the shape «(owner, YYYY-MM-DD)», and «by the owner on» a
 *     date.
 *   - A phrase may wrap onto the next line: the comment or quote marker that opens that line is read as spaces, so
 *     offsets do not move.
 *   - Passes, as a rule of the present: the owner's noun after a word of need (needs, requires, without, waits for,
 *     asks for, seeks); a merge or an approval followed by what it does in the process, in the present tense
 *     («the owner's merge approves it», «the owner's merge is the approval»), while a decision, a choice, a request
 *     or a go-ahead followed so («the owner's decision settles it») still counts; «of the owner's choice», which
 *     means any the owner picks; a decision or choice followed by a colon and two ways joined by «or», which is a
 *     question still open. Also passes: an owner named with another possessive or article, followed by «of»,
 *     accepting a consent text, or written as an identifier.
 *   - Known limits: an activity's owner written as «the owner» before a verb of deciding or acting in the past tense
 *     counts; write «the activity's owner» there. A plural noun that describes the noun reads as a verb, so
 *     «the owner's settings decision» passes; a past-tense verb outside ACTED and VERBS («the owner listed»), and one
 *     followed by a preposition («the owner put in a request»), pass.
 * Collaborators: ./buildHistoryForms.mjs (the only caller).
 * Tests: tools/doc-lint/test/buildHistoryOwner.test.mjs, tools/doc-lint/test/buildHistoryOwnerVerbs.test.mjs,
 *   tools/doc-lint/test/buildHistoryOwnerActed.test.mjs, tools/doc-lint/test/buildHistoryForms.test.mjs,
 *   tools/doc-lint/test/buildHistoryExports.test.mjs
 */

const NOUNS =
  'decision|request|choice|approval|wish|idea|instruction|answer|go-ahead|preference|mock-?up|suggestion';
// WHY: «try» and «merge» are verbs too («the owner's save will try», «the owner's branches merge»), so as nouns
// only words of order or time may describe them («the owner's second quick try»).
const VERB_NOUNS = 'tries|try|merges?';
const ORDINAL =
  '(?:(?:own|later|earlier|first|second|third|last|final|latest|next|new|quick|late|early|one|two|three)\\s+){0,3}';
// WHY: up to three words may describe the noun («the owner's own later decision»), but a word that starts a new
// phrase, or a modal, helping or need verb, ends the owner's phrase («the owner's name in the request», «the owner's
// job may request», «the owner's account needs approval»); a word of acting on a file ends it only before «request»,
// which it names («the owner's upload request» is any upload's, «the owner's archive decision» the owner's).
const FILE_ACTS = 'upload|download|import|export|save|delete|publish|restore|archive|launch|pull|push';
const ORDER =
  '(?:(?!(?:the|a|an|and|or|of|in|on|at|to|for|from|with|by|is|was|are|were|be|been|being|am|it|its|this|that|' +
  'will|would|may|might|can|cannot|could|should|must|shall|do|does|did|has|have|had|not|never|needs?|needed|' +
  `requires?|required|gets?|got|awaits?|waits?|asks?|seeks?)\\b|(?:${FILE_ACTS})\\s+requests?\\b)[\\w-]+\\s+){0,3}?`;
// WHY: a noun that describes another is singular, so a lower-case word in a single «s» there is a verb of the
// present («the owner's page lists requests»); «access», «status», «analysis» and «canvas» end in «ss», «us», «is»
// or «as», and a word in «-ics» («analytics») is a singular noun, never a verb.
const PRESENT_VERB = /^(?![a-z-]*ics$)[a-z][a-z-]*[^isua]s$/;
// WHY: «accepted» and «confirmed» are left out: an activity's owner accepts a consent text.
const VERBS = 'decided|asked|chose|approved|wanted|wished|agreed|requested|picked|preferred|merged';
const ADVERB =
  '(?:(?:also|then|later|first|once|finally|again|soon|already|just|eventually|afterwards|recently|personally|' +
  'manually|himself|herself|themselves)\\s+)?';
// WHY: these count only as the simple past of the owner as subject («the owner made them public»); what an
// activity's owner does in the app (listed, accepted, published, archived, shared) is left out, since comments
// describe it in the past tense («when the owner listed the activity»).
const ACTED =
  'made|set|opened|turned|gave|let|kept|removed|added|dropped|switched|closed|put|took|enabled|disabled|renamed|' +
  'deleted|moved|changed|wrote|rewrote|allowed|named|tried|tested|ran|replaced|reverted|installed|drew|fixed';
const WHO = '(?:repository\\s+)?owner';
const OPENS = '(?:\\b(?:the|our)\\s+|(?<=(?:^|[(|>*#/-])[ \\t]*))';
const OWNER = new RegExp(
  [
    `${OPENS}${WHO}(?:['’]s\\s+(?:(?<between>${ORDER})(?:${NOUNS})s?|${ORDINAL}(?:${VERB_NOUNS}))(?![\\w-])|\\s+${ADVERB}(?:(?:has|had)\\s+(?:${VERBS}|chosen)|${VERBS})\\b|\\s+(?:decision|request|choice)s?\\b)`,
    `\\b(?:${VERBS})\\s+(?:by|with)\\s+the\\s+${WHO}\\b`,
    `\\b(?:${NOUNS}|${VERB_NOUNS})s?\\s+of\\s+(?:the|our)\\s+${WHO}\\b(?!['’])`,
    `(?<![\\w'’-])(?:the\\s+)?${WHO}(?=,\\s*20\\d\\d-[01]\\d-[0-3]\\d)`,
    `\\bby\\s+(?:the|our)\\s+${WHO}(?=\\s+on\\s+20\\d\\d-[01]\\d-[0-3]\\d)`,
  ].join('|'),
  'gim',
);
// WHY: a participle followed by a preposition («the owner kept as co-author loses …») and a noun compound followed
// by a form of «be» or a modal («the owner set is empty») are not the past tense.
const NOT_FINITE_AFTER =
  '\\s+(?:by|from|to|in|into|as|at|for|with|within|inside|under|via|through|of|is|are|was|were|has|have|had|' +
  'will|would|can|could|may|might|must|should|shall|does|do|did)\\b';
// WHY: a wrapped line that opens with «owner» continues «its» or «the activity's» on the line before, and a
// hyphen joins «co-owner» or «non-owner»; so the owner as a subject opens with «the» or «our», or a list item, a
// table cell or a bracket on its own line.
const ACTED_OPENS =
  '(?:\\b(?:the|our)\\s+|(?<=(?:^[ \\t]*(?:(?:\\/\\/+|\\*+|#+|>+)[ \\t]*)?(?:[-+]|\\d+[.)])[ \\t]+|[(|][ \\t]*)))';
const ACTED_OWNER = new RegExp(
  `${ACTED_OPENS}${WHO}\\s+${ADVERB}(?:${ACTED})(?![\\w'’-])(?!${NOT_FINITE_AFTER})`,
  'gim',
);
// WHY: «a co-author the owner removed» and «the owner added a co-author» describe what an activity's owner does.
const CO_AUTHOR_BEFORE = /\bco-?authors?\s+$/i;
const CO_AUTHOR_AFTER = /^\s+(?:(?:a|an|the|any|every|each|one|two|their|its)\s+)?co-?authors?\b/i;
const isCoAuthorAct = (flat, m) =>
  /(?:added|removed)$/i.test(m[0]) &&
  (CO_AUTHOR_BEFORE.test(flat.slice(Math.max(0, m.index - 20), m.index)) ||
    CO_AUTHOR_AFTER.test(flat.slice(m.index + m[0].length, m.index + m[0].length + 30)));
// WHY: set, put and let are also base forms: after «lets», «did», a modal or «requires that» the verb is not the
// past tense («the page lets the owner set the colour», «can the owner set …», «requires that the owner set …»).
const BASE_FORM_BEFORE = new RegExp(
  '\\b(?:let|lets|letting|make|makes|making|made|help|helps|have|has|had|did|does|do|can|could|will|would|shall|' +
    "should|may|might|must|cannot|(?:can|won|didn|doesn|don|couldn|wouldn|shouldn)['’]t|" +
    '(?:requir|demand|insist|ask|request|suggest|recommend|propos)\\w*\\s+that)\\s+$',
  'i',
);
const RULE_BEFORE =
  /\b(?:needs?|needing|requires?|requiring|without|awaits?|awaiting|(?:waits?|waiting|asks?|asking)\s+for|seeks?|seeking)\s+$/i;
// WHY: «the owner's merge approves it» says how a step is approved today, not who approved something once; only
// a merge or an approval is such a step, so «the owner's decision settles it» and «the owner's go-ahead» count.
const RULE_NOUN = /\b(?:merges?|approvals?)$/i;
const RULE_AFTER =
  /^\s+(?:approves?|decides?|settles?|is\s+(?:the|an?)\s+(?:approval|decision|answer|go-ahead))\b/i;
const LINE_MARKERS = /\n[ \t]*(?:\/\/+|\*+(?!\/)|#+|>+)/g;
// WHY: «Owner decision: pin it or wait» asks for a decision that has not been made; it is present-tense text.
const OPEN_QUESTION = /^\s*:(?:[^.|\n]|\.(?!\s|$))*\bor\b/i;

/** True when a match of the owner with a noun or a verb of deciding is a rule of the present instead. */
function isPresentRule(flat, m) {
  const before = flat.slice(Math.max(0, m.index - 30), m.index);
  if (RULE_BEFORE.test(before)) return true;
  const end = m.index + m[0].length;
  if (RULE_NOUN.test(m[0]) && RULE_AFTER.test(flat.slice(end, end + 40))) return true;
  if (/\b(?:decision|choice)$/i.test(m[0]) && OPEN_QUESTION.test(flat.slice(end, end + 200))) return true;
  return /\bof\s+$/i.test(before) && /\bchoice\b/i.test(m[0]);
}

/**
 * Every place in a text where the repository owner is credited with a decision or a request.
 * @param {string} text - One source comment with its markers, or a whole Markdown document.
 * @returns {{index: number, text: string}[]} Each match and its offset in the text, in the order of the text.
 */
export function ownersIn(text) {
  const flat = text.replace(LINE_MARKERS, (marker) => `\n${' '.repeat(marker.length - 1)}`);
  const acted = [...flat.matchAll(ACTED_OWNER)].filter(
    (m) => !BASE_FORM_BEFORE.test(flat.slice(Math.max(0, m.index - 30), m.index)) && !isCoAuthorAct(flat, m),
  );
  const credited = [...flat.matchAll(OWNER)].filter(
    (m) =>
      !isPresentRule(flat, m) && !(m.groups?.between ?? '').split(/\s+/).some((w) => PRESENT_VERB.test(w)),
  );
  return [...credited, ...acted]
    .sort((a, b) => a.index - b.index)
    .map((m) => ({ index: m.index, text: m[0] }));
}
