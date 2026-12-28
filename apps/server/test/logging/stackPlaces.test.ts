/**
 * Tests for cutting the message off a stack and for telling a place of our own code from one of a package, of Node or
 * of the JavaScript engine: what an error's message rule in the log rests on.
 *
 * Spec: DATA-009, NFR-006
 */
import { describe, expect, it } from 'vitest';
import { isPlaceOfOurs, placesIn } from '../../src/logging/stackPlaces.js';

const PLACES = ['    at save (/app/src/save.ts:3:7)', '    at async /app/src/route.ts:9:1'];

describe('[DATA-009] the places of a stack', () => {
  it.each([
    ['a message', 'Error: gone', 'gone'],
    ['no message', 'Error', ''],
    ['no message, with the colon', 'Error: ', ''],
    ['Node’s form with the code', 'TypeError [ERR_INVALID_URL]: Invalid URL', 'Invalid URL'],
    ['a message of several lines', 'Error: a\n    at b (c.js:1:1)\n', 'a\n    at b (c.js:1:1)\n'],
  ] as [string, string, string][])('[DATA-009] after %s they are kept in order', (_case, above, message) => {
    expect(placesIn([above, ...PLACES].join('\n'), message)).toEqual(PLACES);
  });

  it.each([
    ['another message', 'Error: Kari', 'gone'],
    ['a message, where the error has none', 'Error: Kari', ''],
    ['no kind', 'gone', 'gone'],
  ] as [string, string, string][])('[DATA-009] after %s there are none', (_case, above, message) => {
    expect(placesIn([above, ...PLACES].join('\n'), message)).toEqual([]);
  });
});

describe('[DATA-009] a place of our own code', () => {
  it.each([
    '    at save (/app/apps/server/src/h5p/save.ts:3:7)',
    '    at file:///app/apps/server/src/main.ts:3:7',
    '    at new DecryptionError (C:\\app\\src\\keys.ts:3:7)',
    // A function without a name, as the server's own loader (tsx) writes it, and a listener without one.
    '    at <anonymous> (/app/apps/server/src/keys.ts:3:7)',
    '    at Socket.<anonymous> (/app/apps/server/src/socket.ts:3:7)',
    '    at Object.<anonymous> [as run] (/app/apps/server/src/job.ts:3:7)',
  ] as string[])('[NFR-006] %s is one', (place) => {
    expect(isPlaceOfOurs(place)).toBe(true);
  });

  it.each([
    '    at open (/app/node_modules/yauzl/index.js:3:7)',
    '    at open (C:\\app\\node_modules\\yauzl\\index.js:3:7)',
    '    at open (node:internal/fs/promises:639:25)',
    '    at node:internal/main/run_main_module:33:47',
    '    at <anonymous> (/app/node_modules/yauzl/index.js:3:7)',
    '    at Socket.<anonymous> (/app/node_modules/yauzl/index.js:3:7)',
    '    at Socket.<anonymous> (node:net:3:7)',
    '    at JSON.parse (<anonymous>)',
    '    at <anonymous>:3:7',
    // Code that was made of a text, with and without a name of its own.
    '    at evalmachine.<anonymous>:3:7',
    '    at eval (eval at <anonymous> (/app/src/a.ts:1:1), template.js:1:1)',
    '    at eval (eval at run (/app/src/a.ts:1:1), <anonymous>:1:1)',
    '    at String.repeat (native)',
    // Our line waits here; the error was raised by what it waits for.
    '    at async save (/app/apps/server/src/h5p/save.ts:3:7)',
  ] as string[])('[DATA-009] %s is not', (place) => {
    expect(isPlaceOfOurs(place)).toBe(false);
  });
});
