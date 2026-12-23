/**
 * plainRedisStandIn — a tiny stand-in for a Redis, or a proxy in front of one, that knows only the older greeting.
 *
 * Why: the Redis client's newer greeting is the `HELLO` command. A server that does not know it answers with an
 *      error, and a client that insists on it never finishes connecting. No real Redis the tests run refuses
 *      `HELLO`, so this stand-in does, and it records what the client sent while connecting.
 * Spec: NFR-002
 * Invariants:
 *   - `HELLO`, `CLIENT SETINFO` and `CLIENT MAINT_NOTIFICATIONS`, which a Redis older than each of them does not
 *     know, get an "unknown command" error; `PING` gets `PONG`; every other command, `AUTH` among them, gets
 *     `OK`. Each command gets exactly one answer, in order.
 *   - It keeps nothing: it is not a Redis and holds no keys.
 * Collaborators: ../redisConnection.int.test.ts
 * Tests: none of its own; the test file above runs it.
 */
import { createServer, type Server, type Socket } from 'node:net';

/**
 * Reads the complete commands at the start of a buffer in Redis's wire format (an array of bulk strings).
 * @param text - What has arrived and is not yet answered.
 * @returns The commands as word lists, and the rest that is not a complete command yet.
 */
export function readCommands(text: string): { commands: string[][]; rest: string } {
  const commands: string[][] = [];
  let at = 0;
  for (;;) {
    const header = /^\*(\d+)\r\n/.exec(text.slice(at));
    if (!header) break;
    let cursor = at + header[0].length;
    const words: string[] = [];
    for (let n = 0; n < Number(header[1]); n += 1) {
      const length = /^\$(\d+)\r\n/.exec(text.slice(cursor));
      if (!length) return { commands, rest: text.slice(at) };
      const start = cursor + length[0].length;
      const end = start + Number(length[1]);
      if (text.length < end + 2) return { commands, rest: text.slice(at) };
      words.push(text.slice(start, end));
      cursor = end + 2;
    }
    commands.push(words);
    at = cursor;
  }
  return { commands, rest: text.slice(at) };
}

const answerTo = (words: string[]): string => {
  const name = words.slice(0, 2).join(' ').toUpperCase();
  if (name.startsWith('HELLO') || name === 'CLIENT SETINFO' || name === 'CLIENT MAINT_NOTIFICATIONS')
    return `-ERR unknown command '${words[0] ?? ''}'\r\n`;
  return name.startsWith('PING') ? '+PONG\r\n' : '+OK\r\n';
};

/** A server that speaks only as much of Redis's protocol as a client needs to connect and ping. */
export class PlainRedisStandIn {
  private server: Server | undefined;
  private readonly sockets = new Set<Socket>();
  /** The first two words of every command received, upper-cased, in order. */
  readonly received: string[] = [];
  /** The port it listens on. */
  port = 0;

  /** Starts listening on a free port of this machine. */
  async open(): Promise<void> {
    this.server = createServer((socket) => {
      let pending = '';
      this.sockets.add(socket);
      socket.on('close', () => this.sockets.delete(socket));
      socket
        .on('error', () => undefined)
        .on('data', (chunk) => {
          const { commands, rest } = readCommands(pending + chunk.toString('latin1'));
          pending = rest;
          for (const words of commands) {
            this.received.push(words.slice(0, 2).join(' ').toUpperCase());
            socket.write(answerTo(words));
          }
        });
    });
    const server = this.server;
    await new Promise<void>((resolve, reject) =>
      server.once('error', reject).listen(0, '127.0.0.1', resolve),
    );
    const address = server.address();
    if (address && typeof address === 'object') this.port = address.port;
  }

  /** Stops listening and closes the connections. */
  async close(): Promise<void> {
    const server = this.server;
    if (!server) return;
    for (const socket of this.sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    this.server = undefined;
  }
}
