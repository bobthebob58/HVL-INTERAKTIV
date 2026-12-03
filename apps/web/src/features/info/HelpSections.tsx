/**
 * HelpSections — the help page's text: a list of its sections with a link to each, then the sections, with
 * numbered steps, points, terms with explanations and sub-headings.
 *
 * Why: the help page is long (PROD-018, D-198), so a reader must be able to see what it holds and go straight
 *      there. It is read rather than operated, so it uses the body typeface, 70-character lines and line height
 *      1.5 (UD-002). Steps are a numbered list so their order is announced; a type or a term and its explanation
 *      are a description list, so the two are read as belonging together.
 * Spec: PROD-018, UD-013, UD-002, UD-004
 * Invariants:
 *   - The page owns its `h1`. Every section has one `h2`, which carries the section's ID; a sub-heading is an `h3`.
 *   - A11Y: the list of sections is a `nav` named by its own visible heading, so it is told apart from the
 *     header's menus. A section is not a landmark: ten more regions would bury the page's real ones.
 *   - A11Y: a section's heading can take focus (`tabIndex={-1}`), so a link to it moves the focus there, also for a
 *     screen magnifier, and the next Tab goes on from the section. The page's scroll padding keeps the heading
 *     clear of the sticky header (../../styles/components.css, UD-004).
 *   - Draws only what ./helpSections.ts lists; every text comes from the locale files by key (DOC-009).
 * Collaborators: ./helpSections.ts, ../../app/(portal)/hjelp/page.tsx, ../../i18n/translate.ts.
 * Tests: apps/web/test/features/HelpSections.test.tsx, apps/server/test/web/helpPage.browser.int.test.ts
 */
import { t, type Locale } from '../../i18n/translate';
import type { HelpBlock, HelpSection } from './helpSections';

const CONTENTS_HEADING_ID = 'help-contents';

function Block({ block, locale }: { readonly block: HelpBlock; readonly locale: Locale }) {
  switch (block.kind) {
    case 'subheading':
      return <h3 className="mt-4">{t(block.text, locale)}</h3>;
    case 'terms':
      return (
        <dl className="m-0">
          {block.terms.map(({ term, text }) => (
            <div key={term} className="mb-3">
              <dt className="font-bold">{t(term, locale)}</dt>
              <dd className="m-0">{t(text, locale)}</dd>
            </div>
          ))}
        </dl>
      );
    case 'paragraphs':
      return block.texts.map((key) => (
        <p key={key} className="mb-3">
          {t(key, locale)}
        </p>
      ));
    default: {
      const List = block.kind === 'steps' ? 'ol' : 'ul';
      return (
        <List className={`${block.kind === 'steps' ? 'list-decimal' : 'list-disc'} mb-3 pl-6`}>
          {block.texts.map((key) => (
            <li key={key} className="mb-1">
              {t(key, locale)}
            </li>
          ))}
        </List>
      );
    }
  }
}

/**
 * Renders the list of sections and the sections.
 * @param props - The sections and the locale.
 * @returns The help text.
 */
export function HelpSections({
  sections,
  locale,
}: {
  readonly sections: readonly HelpSection[];
  readonly locale: Locale;
}) {
  return (
    <div className="font-body">
      <nav aria-labelledby={CONTENTS_HEADING_ID} className="mt-6">
        <h2 id={CONTENTS_HEADING_ID}>{t('help.contentsHeading', locale)}</h2>
        <ul className="list-disc pl-6">
          {sections.map((section) => (
            <li key={section.id} className="mb-1">
              <a href={`#${section.id}`} className="link-target">
                {t(section.heading, locale)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {sections.map((section) => (
        <section key={section.id} className="mt-6">
          <h2 id={section.id} tabIndex={-1}>
            {t(section.heading, locale)}
          </h2>
          {section.blocks.map((block, index) => (
            // WHY: a section's blocks never change order, so the place in the list is a stable key.
            <Block key={index} block={block} locale={locale} />
          ))}
        </section>
      ))}
    </div>
  );
}
