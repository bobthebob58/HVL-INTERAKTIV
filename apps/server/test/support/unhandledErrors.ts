/**
 * unhandledErrors — collects the errors nothing in the test's process handled, instead of letting them end it.
 *
 * Why: such an error ends the real server (../../src/server/processFaults.ts). Vitest reports one as an error of the
 *      whole run, not of the test that caused it, so a test that must show there is none listens itself.
 * Spec: NFR-002
 * Invariants: the listeners of the process are put back whatever `act` does.
 * Collaborators: none.
 * Tests: used by apps/server/test/http/packageDownloadFaults.int.test.ts
 */
const EVENTS = ['uncaughtException', 'unhandledRejection'] as const;

/**
 * Runs `act` and collects the errors that nothing handled meanwhile.
 * @param act - What the test does; it must wait until everything it started is over.
 * @returns The messages of the unhandled errors, and what `act` returned.
 * @spec NFR-002
 */
export async function collectingUnhandled<T>(
  act: () => Promise<T>,
): Promise<{ unhandled: string[]; result: T }> {
  const unhandled: string[] = [];
  const collect = (error: unknown) =>
    void unhandled.push(error instanceof Error ? error.message : String(error));
  const others = EVENTS.map((event) => process.listeners(event as 'uncaughtException'));
  EVENTS.forEach((event) => process.removeAllListeners(event).on(event, collect));
  try {
    return { result: await act(), unhandled };
  } finally {
    EVENTS.forEach((event, at) => {
      process.off(event, collect);
      others[at]!.forEach((listener) => process.on(event, listener));
    });
  }
}
