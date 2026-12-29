/**
 * Tests the rule that a page names every audit exception with its end date, in the same bullet or paragraph. The
 * exception and the page are made up, so the rule is shown to work also while the real list is empty.
 *
 * Spec: NFR-004, DOC-016
 */
import { describe, expect, it } from 'vitest';
import { exceptionDateProblems } from './handoffFacts.mjs';

const MADE_UP = [{ package: 'made-up-package', expires: '2099-03-27' }];
const PAGE =
  'Dates to keep:\n\n- **2099-01-15**: the review.\n- **2099-03-27**: the exception for\n  `made-up-package` ends.\n- The rest.\n';

describe('[NFR-004] a page names each audit exception with its end date', () => {
  it.each([
    ['its end date changed', /2099-03-27/g, '2099-01-01'],
    ['its bullet left out', /\n- \*\*2099-03-27\*\*[^\n]*\n[^\n]*\n/, '\n'],
  ])('[NFR-004] a page that names an exception fails with %s', (_what, pattern, replacement) => {
    // Arrange
    expect(exceptionDateProblems(PAGE, MADE_UP)).toEqual([]);
    expect(PAGE).toMatch(pattern);
    // Act
    const problems = exceptionDateProblems(PAGE.replace(pattern, replacement), MADE_UP);
    // Assert
    expect(problems.length).toBeGreaterThan(0);
  });

  it('[NFR-004] each exception is judged on its own: one that is named does not excuse another', () => {
    // Arrange
    const text =
      '- **2027-03-27**: the exceptions for `first-package` end.\n- **2027-05-01**: a date alone.\n';
    const list = [
      { package: 'first-package', expires: '2027-03-27' },
      { package: 'second-package', expires: '2027-05-01' },
    ];
    // Act
    const problems = exceptionDateProblems(text, list);
    // Assert
    expect(problems).toEqual(['names no end date 2027-05-01 beside second-package']);
  });

  it('[DOC-016] an end date moved away from its package is a problem', () => {
    // Arrange
    const moved =
      PAGE.replace('**2099-03-27**', '**The second date**') + '\nThe second date is 2099-03-27.\n';
    // Act
    const problems = exceptionDateProblems(moved, MADE_UP);
    // Assert
    expect(problems).toEqual(['names no end date 2099-03-27 beside made-up-package']);
  });
});
