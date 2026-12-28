/**
 * Tests of reading the one text field of a multipart request that carries no file: the field arrives whole up to
 * its limit, and a longer field, a second part (the same field twice too), a file, another field name, a body
 * that is cut off or a request that is not multipart is refused with 400. A body longer than the field and its
 * envelope is 413: unread when its length is stated, and read no further than the cap when it is not. The
 * editor's route is covered in ./uploadedContentFilter.int.test.ts.
 *
 * Spec: SEC-005
 */
import { once } from 'node:events';
import { Agent, request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { HttpError } from '../../src/http/HttpError.js';
import { ENVELOPE_BYTES, readMultipartField } from '../../src/http/multipartTextField.js';

const LIMIT = 1024;

/** Sends one request to an app that reads the field `text`; answers the status and what was read. */
async function sent(build: (test: request.Test) => request.Test): Promise<{ status: number; read?: string }> {
  const seen: { read?: string } = {};
  const app = express().post('/f', async (req, res) => {
    try {
      const read = await readMultipartField(req, 'text', LIMIT);
      if (read !== undefined) seen.read = read;
      res.json({});
    } catch (error) {
      res.status(error instanceof HttpError ? error.status : 500).end();
    }
  });
  const { status } = await build(request(app).post('/f'));
  return { status, ...seen };
}

describe('[SEC-005] the one text field of a multipart request', () => {
  it('[SEC-005] the field arrives whole, up to the limit in bytes', async () => {
    const longest = 'å'.repeat(LIMIT / 2);
    expect(await sent((test) => test.field('text', '{"a":"ø"}'))).toEqual({ status: 200, read: '{"a":"ø"}' });
    expect(await sent((test) => test.field('text', longest))).toEqual({ status: 200, read: longest });
  });

  it('[SEC-005] a longer field, a second part, a file or another name is 400 and nothing is handed on', async () => {
    // Arrange
    const tooLong = 'å'.repeat(LIMIT / 2) + 'a';
    // Act
    const refused = [
      await sent((test) => test.field('text', tooLong)),
      await sent((test) => test.field('text', 'a').field('more', 'b')),
      await sent((test) => test.field('text', 'a').field('text', 'b')),
      await sent((test) => test.field('more', 'b').field('text', 'a')),
      await sent((test) => test.field('text', 'a').attach('file', Buffer.from('x'), 'a.txt')),
      await sent((test) => test.attach('file', Buffer.from('x'), 'a.txt')),
      await sent((test) => test.field('other', 'a')),
    ];
    // Assert
    expect(refused).toEqual(Array.from({ length: 7 }, () => ({ status: 400 })));
  });

  it('[SEC-005] a request that is not multipart, or whose body is cut off, is 400', async () => {
    // Arrange: a multipart body that ends inside its field
    const boundary = 'x-boundary';
    const cut = `--${boundary}\r\nContent-Disposition: form-data; name="text"\r\n\r\nhalf`;
    // Act
    const notMultipart = await sent((test) => test.type('form').send({ text: 'a' }));
    const cutOff = await sent((test) =>
      test.set('Content-Type', `multipart/form-data; boundary=${boundary}`).send(cut),
    );
    // Assert
    expect([notMultipart, cutOff]).toEqual([{ status: 400 }, { status: 400 }]);
  });

  it('[SEC-005] a multipart request without the field reads as no field', async () => {
    const boundary = 'x-boundary';
    const empty = await sent((test) =>
      test.set('Content-Type', `multipart/form-data; boundary=${boundary}`).send(`--${boundary}--\r\n`),
    );
    expect(empty).toEqual({ status: 200 });
  });

  it('[SEC-005] a body longer than the field and its envelope is 413: unread when its length is stated, read no further than the cap when it is not', async () => {
    // Arrange: an app that notes how much of the request it took, and a body with 2 MB before its one small field
    const seen: { touched?: boolean; socketBytes?: number } = {};
    const app = express().post('/f', async (req, res) => {
      const failed = await readMultipartField(req, 'text', LIMIT).catch((error: unknown) => error);
      seen.touched = req.readableDidRead;
      seen.socketBytes = req.socket.bytesRead;
      res.status(failed instanceof HttpError ? failed.status : 200).end();
    });
    const type = 'multipart/form-data; boundary=x-boundary';
    const field =
      '--x-boundary\r\nContent-Disposition: form-data; name="text"\r\n\r\na\r\n--x-boundary--\r\n';
    const body = `${'x'.repeat(2 * 1024 * 1024)}\r\n${field}`;
    // Act: once with its length stated, once in chunks without one
    // WHY: a client that asks to keep the connection, as a browser does; to one that does not, Node closes anyway.
    const keepAlive = new Agent({ keepAlive: true });
    const stated = await request(app).post('/f').agent(keepAlive).set('Content-Type', type).send(body);
    keepAlive.destroy();
    const statedTouched = seen.touched;
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const unstated = await new Promise<number>((resolve) => {
      const headers = { 'content-type': type, 'transfer-encoding': 'chunked' };
      const { port } = server.address() as AddressInfo;
      const sending = httpRequest({ host: '127.0.0.1', port, method: 'POST', path: '/f', headers }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      });
      sending.on('error', () => resolve(0));
      sending.end(body);
    });
    server.close();
    // Assert
    expect([stated.status, statedTouched]).toEqual([413, false]);
    expect(stated.headers.connection).toBe('close');
    expect(unstated).toBe(413);
    expect(seen.socketBytes).toBeLessThan(LIMIT + ENVELOPE_BYTES + 512 * 1024);
  });
});
