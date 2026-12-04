/**
 * Tests for the source list's heading level: a page's own list keeps its `h2`; a list inside a panel that has its own
 * heading (the pattern's guidance beside the editor, D-202) sits one level below it, so the page's outline holds.
 *
 * Spec: PED-002, PED-012
 */
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReferenceList } from '../../src/features/studio/guide/ReferenceList';
import { DETAIL } from '../support/studioFixtures';

describe('[PED-012] the source list’s heading', () => {
  it('[PED-002] is an h2 on a page of its own', () => {
    render(<ReferenceList references={DETAIL.references} locale="nn" />);
    expect(screen.getByRole('heading', { name: 'Kjelder' }).tagName).toBe('H2');
    expect(screen.getByRole('region', { name: 'Kjelder' })).toBeTruthy();
  });

  it('[PED-012] is one level below a panel’s heading when it is given one', () => {
    render(<ReferenceList references={DETAIL.references} locale="nn" headingLevel={3} />);
    expect(screen.getByRole('heading', { name: 'Kjelder' }).tagName).toBe('H3');
    expect(screen.getByRole('region', { name: 'Kjelder' })).toBeTruthy();
  });
});
