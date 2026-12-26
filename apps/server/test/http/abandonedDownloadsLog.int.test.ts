/**
 * Integration tests of what the log says when a file is not sent to its end, through the whole app and the real
 * storage: a reader who left is a line of the request log marked as aborted and no error; a storage that fails while
 * the reader is there is one error.
 *
 * Spec: NFR-006
 */
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { FILE_BYTES, openLeavingReaders, type LeavingReaders } from '../support/leavingReaders.js';
import { describeWithServices } from '../support/services.js';

/** The levels the operations guide asks for an alert on. */
const FAULT_LEVELS = ['error', 'fatal'];

describeWithServices('[NFR-006] the log of a file that is not sent to its end', () => {
  let readers: LeavingReaders;
  let path: string;
  let from: number;
  beforeAll(async () => {
    readers = await openLeavingReaders();
  }, 60_000);
  beforeEach(() => {
    path = readers.pathOf('/h5p/files');
    from = readers.tb.logs.length;
  });
  afterEach(() => readers?.releaseStreams());
  afterAll(() => readers?.close());

  /** What the log says of this test: which requests were cut off, and the messages of the error lines. */
  const logged = async (requestId: string) => {
    const lines = () =>
      readers.tb.logs.slice(from).map((line) => JSON.parse(line) as Record<string, unknown>);
    const answered = (id: string) => lines().find((line) => line.msg === 'request' && line.requestId === id);
    // WHY: the server has dealt with the cut-off request long before it has answered a whole read that came after it.
    const later = randomUUID();
    await expect(readers.read(path, { 'X-Request-Id': later })).resolves.toEqual([200, FILE_BYTES]);
    await vi.waitFor(() => expect(answered(later)).toBeDefined());
    const errors = lines().filter((line) => FAULT_LEVELS.includes(String(line.level)));
    return { aborted: answered(requestId)?.aborted, errors: errors.map((line) => line.msg) };
  };

  it('[NFR-006] a reader who leaves before the file is sent is no error', async () => {
    // Arrange
    const requestId = randomUUID();
    // Act
    const { stream } = await readers.leaveEarly(path, { 'X-Request-Id': requestId });
    await stream;
    // Assert
    expect(await logged(requestId)).toEqual({ aborted: true, errors: [] });
  });

  it('[NFR-006] a reader who leaves in the middle of the file is no error', async () => {
    // Arrange
    const requestId = randomUUID();
    const gone = readers.nextResponseClosed();
    // Act
    const reader = await readers.readFirstBytes(path, { 'X-Request-Id': requestId }, () => gone);
    reader.destroy();
    await gone;
    // Assert
    expect(await logged(requestId)).toEqual({ aborted: true, errors: [] });
  });

  it('[NFR-006] a storage that fails in the middle of the file is one error', async () => {
    // Arrange
    const requestId = randomUUID();
    const cut = readers.nextResponseClosed();
    let fail = (_fault: Error): void => undefined;
    const failure = new Promise<never>((_resolve, reject) => (fail = reject));
    // Act
    await readers.readFirstBytes(path, { 'X-Request-Id': requestId }, () => failure);
    fail(new Error('the storage dropped the connection'));
    await cut;
    // Assert
    expect(await logged(requestId)).toEqual({ aborted: true, errors: ['h5p request failed'] });
  });
});
