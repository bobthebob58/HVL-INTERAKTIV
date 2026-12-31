/**
 * Tests for the sentence under the Innsikt tab's participation numbers that says why completed, the completion rate and
 * attempts cannot be shown (D-241): it stands there when the numbers are missing, and stays away when they are shown
 * from results stored before the author changed the activity's settings.
 *
 * Spec: INS-001
 */
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ParticipationSection } from '../../../src/features/insight/ParticipationSection';
import { REPORT } from './insightAnswers';
import { VIDEO_REPORT } from './insightOtherAnswers';

const SENTENCE = /^Slik aktiviteten er sett opp, sender han ikkje noko sluttresultat/;

describe('[INS-001] why the final results are missing', () => {
  it('[INS-001] is said when completed is not available', () => {
    render(<ParticipationSection participation={VIDEO_REPORT.participation} sendsRootResult={false} k={5} />);
    expect(screen.getByText(SENTENCE)).toBeTruthy();
  });

  it('[INS-001] is not said beside stored results that are shown', () => {
    // Act
    render(<ParticipationSection participation={REPORT.participation} sendsRootResult={false} k={5} />);
    // Assert
    expect(screen.getByText('18')).toBeTruthy();
    expect(screen.queryByText(SENTENCE)).toBeNull();
  });
});
