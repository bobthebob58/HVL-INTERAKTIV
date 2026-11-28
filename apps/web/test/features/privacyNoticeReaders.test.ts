/**
 * Reader tests for the privacy notice: what it says about who can see a learner's data is what the server allows, and
 * it names the choices a Branching Scenario stores (D-154).
 *
 * The notice once said that administrators see data "only through a support action that is logged". INS-007 plans
 * such an action, and it is not built: the administrator role opens no insight (D-106), and the one tool that looks up
 * a person's data is the data-subject tool that HVL operations run, which audits each use (D-108). The server's rules
 * are pinned beside the words, so a change on either side fails until both agree again.
 *
 * Spec: DATA-006
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { t, type Locale } from '../../src/i18n/translate';

const LOCALES: readonly Locale[] = ['nn', 'nb', 'en'];

/** The words each locale uses for the administrator role, the logged tool, a decision and a learner's choices. */
const WORDS: Readonly<
  Record<
    Locale,
    { readonly role: string; readonly logged: string; readonly decision: string; readonly choices: string }
  >
> = {
  nn: {
    role: 'Administratorrolla',
    logged: 'kvar slik bruk blir logga',
    decision: 'kva alternativ du valde ved kvar avgjerd',
    choices: 'svara eller vala til ein einskild student',
  },
  nb: {
    role: 'Administratorrollen',
    logged: 'hver slik bruk blir logget',
    decision: 'hvilket alternativ du valgte ved hver avgjørelse',
    choices: 'svarene eller valgene til en enkelt student',
  },
  en: {
    role: 'The administrator role',
    logged: 'each such use is logged',
    decision: 'which option you chose at each decision',
    choices: 'the answers or choices of an individual student',
  },
};

/** One server source file. */
const serverSource = (path: string): string =>
  readFileSync(fileURLToPath(new URL(`../../../server/src/${path}`, import.meta.url)), 'utf8');

describe('[DATA-006] the privacy notice says who can see a learner’s data, as the server allows', () => {
  it.each(LOCALES)(
    '[DATA-006] in %s promises no support action for administrators, and says what the role gives',
    (locale) => {
      // Act
      const text = t('privacy.who3', locale);
      // Assert: the planned action of INS-007 is not built, so the notice does not lean on it
      expect(text).not.toMatch(/støttehandling|support action/i);
      expect(text).toContain(WORDS[locale].role);
      expect(text).toContain(WORDS[locale].logged);
    },
  );

  it('[DATA-006] the server gives the administrator role no insight and audits each data request, as the notice says', () => {
    // Arrange
    const access = serverSource('insight/http/insightAccess.ts');
    const audit = serverSource('privacy/dsr/dsrAudit.ts');
    // Act
    const authorOnly = access.includes("if (!principal.roles.includes('author')) return undefined;");
    const audited = [...audit.matchAll(/'dataSubject\.(export|erase)'/g)].map((match) => match[1]);
    // Assert
    expect(authorOnly).toBe(true);
    expect(audited).toEqual(['export', 'erase']);
  });

  it.each(LOCALES)(
    '[DATA-006] in %s says that the choices at a scenario’s decisions are stored, as the player sends them',
    (locale) => {
      // Arrange: the player script that hands on each choice (D-154)
      const assets = serverSource('h5p/h5pAssets.ts');
      // Act
      const stored = t('privacy.learners4', locale);
      const seen = t('privacy.who1', locale);
      // Assert
      expect(assets).toContain("'xapiBranchingChoices.js'");
      expect(stored).toContain(WORDS[locale].decision);
      expect(seen).toContain(WORDS[locale].choices);
    },
  );
});
