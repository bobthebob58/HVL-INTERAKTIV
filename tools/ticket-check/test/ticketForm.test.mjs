/**
 * Tests the ticket form support files a ticket with (D-186): it passes GitHub's form syntax as tools/issue-forms checks
 * it, uses only the labels the ticket check knows, asks for no name or address, and requires the privacy tick.
 *
 * Spec: NFR-010
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configProblems, formProblems, readYaml } from '../../issue-forms/issueFormRules.mjs';
import { TICKET_LABELS } from '../ticketRules.mjs';

const text = readFileSync(new URL('../ticket-form.yml', import.meta.url), 'utf8');
const { value: form, problems } = readYaml(text);
const fields = () => form.body.filter((field) => field.type !== 'markdown');

describe('[NFR-010] the ticket form', () => {
  it('[NFR-010] passes the issue-form rules with the ticket labels', () => {
    // Act
    const found = [...problems, ...formProblems(form, new Set(TICKET_LABELS))];
    // Assert
    expect(found).toEqual([]);
    expect(form.labels).toEqual(['sak']);
  });

  it('[NFR-010] asks for what a fix needs, and for no name, address or ID', () => {
    // Act
    const ids = fields().map((field) => field.id);
    const labels = fields().map((field) => field.attributes.label.toLowerCase());
    // Assert
    expect(ids).toEqual(['kva-skjedde', 'side', 'nettlesar', 'steg', 'tekniske', 'personvern']);
    for (const word of ['namn', 'e-post', 'feide', 'fødselsnummer', 'telefon', 'adresse']) {
      expect(
        labels.some((label) => label.includes(word)),
        word,
      ).toBe(false);
    }
  });

  it('[NFR-010] the private place offers only the form: blank issues are off', () => {
    // Act
    const chooser = readYaml(readFileSync(new URL('../ticket-chooser.yml', import.meta.url), 'utf8'));
    // Assert
    expect([...chooser.problems, ...configProblems(chooser.value)]).toEqual([]);
    expect(chooser.value).toEqual({ blank_issues_enabled: false });
  });

  it('[NFR-010] requires the tick that personal data is removed', () => {
    // Act
    const tick = fields().find((field) => field.id === 'personvern');
    // Assert
    expect(tick.type).toBe('checkboxes');
    expect(tick.attributes.options).toEqual([
      { label: 'Eg har fjerna namn, e-postadresser og andre personopplysningar.', required: true },
    ]);
  });
});
