/**
 * Tests the Innsikt bars in the warmer look (D-183, the dataviz guide's mark specs): each bar is at most 24 px thick
 * with 4 px rounded ends on a rounded track, its length a share of the track in percent, so the rounding is never
 * stretched; the first attempt stays solid and the latest striped.
 *
 * Spec: INS-008, UD-003
 */
// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ItemDifficultySection } from '../../../src/features/insight/ItemDifficultySection';
import { REPORT } from './insightAnswers';

describe('[INS-008] the Innsikt bars', () => {
  it('[INS-008] are rounded, at most 24 px thick, with lengths in percent of an unstretched track', () => {
    // Act
    const { container } = render(<ItemDifficultySection items={REPORT.items} k={5} />);
    // Assert
    const first = container.querySelector('[aria-hidden="true"] li') as HTMLElement;
    const drawings = [...first.querySelectorAll('svg')];
    expect(drawings.length).toBe(2);
    for (const svg of drawings) {
      expect(svg.hasAttribute('preserveAspectRatio')).toBe(false);
      expect(svg.getAttribute('class')).toMatch(/\bh-5\b/);
      expect([...svg.querySelectorAll('rect')].every((rect) => rect.getAttribute('rx') === '4')).toBe(true);
    }
    const bars = first.querySelectorAll('svg rect:not([class*="stroke"])');
    expect([...bars].map((bar) => bar.getAttribute('width'))).toEqual(['40%', '65%']);
  });
});
