/**
 * Tests which tickets the check accepts (D-186): open, accepted by a person on the run's list, not a security
 * problem, not too long, and without personal data; and that its verdict names only kinds, never the text found or
 * who set a label.
 *
 * Spec: NFR-010
 */
import { describe, expect, it } from 'vitest';
import { MAX_CHARACTERS, checkTicket, verdictLine } from '../ticketRules.mjs';

const ACCEPTER = 'stotte-a';
const ACCEPTED_AT = '2026-12-02T10:00:00Z';
const ticket = (overrides = {}) => ({
  title: 'Sak: lagring feilar',
  body: 'Kva skjedde?\nLagring av aktiviteten feilar.',
  state: 'open',
  labels: [{ name: 'sak' }, { name: 'klar' }],
  comments: 0,
  updated_at: ACCEPTED_AT,
  ...overrides,
});
const labelled = (login, name = 'klar', created_at = ACCEPTED_AT) => ({
  event: 'labeled',
  label: { name },
  actor: { login },
  created_at,
});
const comment = (body, created_at = '2026-12-02T09:00:00Z', updated_at = created_at) => ({
  body,
  created_at,
  updated_at,
});
const check = (overrides = {}, events = [labelled(ACCEPTER)], extra = {}) =>
  checkTicket({ ticket: ticket(overrides), events, comments: [], accepters: [ACCEPTER], ...extra });

describe('[NFR-010] who may hand a ticket to the AI', () => {
  it('[NFR-010] an open ticket a person on the list accepted, without personal data, is accepted', () => {
    // Act
    const result = check();
    // Assert
    expect(result).toEqual({ accepted: true, reasons: [] });
    expect(verdictLine(result)).toBe('godteke');
  });

  it('[NFR-010] a ticket without the label, or whose label was taken off, is not accepted', () => {
    // Act
    const none = check({}, []);
    const removed = check({ labels: [{ name: 'sak' }] });
    // Assert
    expect(none.reasons).toEqual(['notAccepted']);
    expect(removed.reasons).toEqual(['notAccepted']);
  });

  it('[NFR-010] the latest label must come from someone on the list, compared without case', () => {
    // Act
    const stranger = check({}, [labelled('someone')]);
    const later = check({}, [labelled(ACCEPTER), labelled('someone')]);
    const capitals = check({}, [labelled('Stotte-A')]);
    const nobody = check({}, [labelled(ACCEPTER)], { accepters: [] });
    const otherLabel = check({}, [labelled(ACCEPTER, 'sak')]);
    // Assert
    expect(stranger.reasons).toEqual(['wrongAccepter']);
    expect(later.reasons).toEqual(['wrongAccepter']);
    expect(capitals).toEqual({ accepted: true, reasons: [] });
    expect(nobody.reasons).toEqual(['wrongAccepter']);
    expect(otherLabel.reasons).toEqual(['notAccepted']);
  });

  it('[NFR-010] a closed ticket and a security problem are refused', () => {
    // Act
    const closed = check({ state: 'closed' });
    const security = check({ labels: [{ name: 'klar' }, { name: 'tryggleik' }] });
    const english = check({ labels: [{ name: 'klar' }, { name: 'Security' }] });
    // Assert
    expect(closed.reasons).toEqual(['closed']);
    expect(security.reasons).toEqual(['security']);
    expect(english.reasons).toEqual(['security']);
  });
});

describe('[NFR-010] the ticket the person accepted is the ticket the AI reads', () => {
  it('[NFR-010] a ticket changed after it was accepted is refused until it is accepted again', () => {
    // Act
    const edited = check({ updated_at: '2026-12-02T10:05:00Z' });
    const sameMoment = check({ updated_at: '2026-12-02T10:00:02Z' });
    const fiveSeconds = check({ updated_at: '2026-12-02T10:00:05Z' });
    const noTime = check({ updated_at: undefined });
    const newComment = check({ comments: 1 }, [labelled(ACCEPTER)], {
      comments: [comment('Eitt spørsmål til', '2026-12-02T10:01:00Z')],
    });
    const editedComment = check({ comments: 1 }, [labelled(ACCEPTER)], {
      comments: [comment('Endra', '2026-12-02T09:00:00Z', '2026-12-02T10:02:00Z')],
    });
    const acceptedAgain = check({ updated_at: '2026-12-02T10:05:00Z' }, [
      labelled(ACCEPTER),
      labelled(ACCEPTER, 'klar', '2026-12-02T10:05:00Z'),
    ]);
    // Assert
    expect(edited.reasons).toEqual(['changedAfterAcceptance']);
    expect(sameMoment).toEqual({ accepted: true, reasons: [] });
    expect(fiveSeconds.reasons).toEqual(['changedAfterAcceptance']);
    expect(noTime.reasons).toEqual(['changedAfterAcceptance']);
    expect(newComment.reasons).toEqual(['changedAfterAcceptance']);
    expect(editedComment.reasons).toEqual(['changedAfterAcceptance']);
    expect(acceptedAgain).toEqual({ accepted: true, reasons: [] });
  });

  it('[NFR-010] every comment must be handed over, and an acceptance without a time is no acceptance', () => {
    // Act
    const missing = check({ comments: 2 }, [labelled(ACCEPTER)], { comments: [comment('Ok')] });
    const noCount = check({ comments: undefined });
    const timeless = check({}, [{ event: 'labeled', label: { name: 'klar' }, actor: { login: ACCEPTER } }]);
    // Assert
    expect(missing.reasons).toEqual(['commentsMissing']);
    expect(noCount.reasons).toEqual(['commentsMissing']);
    expect(timeless.reasons).toEqual(['notAccepted']);
  });
});

describe('[NFR-010] every text the AI could read is checked', () => {
  it('[NFR-010] a ticket or comment fetched as text or HTML is checked in those fields too', () => {
    // Act
    const bodyText = check({ body: undefined, body_text: 'Svar til kari@hvl.no' });
    const bodyHtml = check({ comments: 1 }, [labelled(ACCEPTER)], {
      comments: [{ ...comment(undefined), body_html: '<p>010190 12345</p>' }],
    });
    // Assert
    expect(bodyText.reasons).toEqual(['address']);
    expect(bodyHtml.reasons).toEqual(['identityNumber']);
  });

  it('[NFR-010] a ticket fetched in all three forms counts its text once toward the length limit', () => {
    // Arrange
    const text = 'Lagring feilar. '.repeat(440);
    // Act
    const result = check({ body: text, body_text: text, body_html: `<p>${text}</p>` });
    // Assert
    expect(text.length).toBeGreaterThan(7_000);
    expect(result).toEqual({ accepted: true, reasons: [] });
  });
});

describe('[NFR-010] personal data and length', () => {
  it('[NFR-010] personal data in the title, the text or a comment is refused', () => {
    // Act
    const inTitle = check({ title: 'Sak frå ola@hvl.no' });
    const inBody = check({ body: 'Fødselsnummer 010190 12345' });
    const inComment = check({ comments: 1 }, [labelled(ACCEPTER)], {
      comments: [comment('Svar til kari@hvl.no')],
    });
    // Assert
    expect(inTitle.reasons).toEqual(['address']);
    expect(inBody.reasons).toEqual(['identityNumber']);
    expect(inComment.reasons).toEqual(['address']);
  });

  it('[NFR-010] a ticket over the limit is refused before its text is read', () => {
    // Arrange
    const body = `ola@hvl.no ${'x'.repeat(MAX_CHARACTERS)}`;
    // Act
    const result = check({ body, state: 'closed' }, []);
    // Assert
    expect(MAX_CHARACTERS).toBe(20_000);
    expect(result).toEqual({ accepted: false, reasons: ['tooLong'] });
  });

  it('[NFR-010] the verdict names the kinds in Nynorsk, never the text found or who set a label', () => {
    // Arrange
    const result = check(
      {
        title: 'ola.nordmann@hvl.no',
        body: '010190 12345',
        labels: [{ name: 'klar' }, { name: 'tryggleik' }],
      },
      [labelled('someone')],
    );
    // Act
    const line = verdictLine(result);
    // Assert
    expect(line).toBe(
      'avvist: merkt som tryggleiksproblem (send til den private kanalen); godteken av ein som ikkje står på lista; ' +
        'e-postadresse eller Feide-ID; noko som kan vere eit fødselsnummer, D-nummer eller H-nummer',
    );
    for (const found of ['ola', 'nordmann', 'hvl.no', '010190', '12345', 'someone']) {
      expect(line).not.toContain(found);
    }
  });
});
