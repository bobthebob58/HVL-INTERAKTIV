/**
 * Tests of how the Redis client connects (D-221): how often it tries again while Redis is away, which greeting it
 * sends, that it signs in with a user name and a password from `REDIS_URL`, and that the client the other test
 * files share is set up the same way.
 *
 * Spec: H5P-004, NFR-002
 */
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, expect, it } from 'vitest';
import { connectRedis, redisClientSettings, type Redis } from '../../src/infra/redisClient.js';
import { openApiTestbed } from '../support/apiTestbed.js';
import { describeWithServices, serviceEnv } from '../support/services.js';
import { PlainRedisStandIn } from './support/plainRedisStandIn.js';
import { outcomeWithin, Relay, until } from './support/redisRelay.js';

const USER = `hvli-test-${process.pid}`;
const KEY = `hvli:test:redis-connection:${process.pid}`;
// WHY: characters that mean something in an address, so the test shows the password is decoded before it is sent.
const PASSWORD = 'p@ss:w/rd#?%&+=';

describeWithServices('[H5P-004] how the Redis client connects', () => {
  let relay: Relay | undefined;
  let standIn: PlainRedisStandIn | undefined;
  const clients: Redis[] = [];
  const connected = async (url: string): Promise<Redis> => {
    const client = await connectRedis(url);
    clients.push(client);
    return client;
  };

  afterEach(async () => {
    for (const client of clients.splice(0)) client.destroy();
    await relay?.cut();
    await standIn?.close();
    relay = standIn = undefined;
  });

  it('[NFR-002] the wait between two tries never passes half a second, whatever the number of tries', () => {
    const { socket } = redisClientSettings('redis://localhost');
    const waits = Array.from({ length: 2001 }, (_, retries) => socket.reconnectStrategy(retries));
    expect([Math.max(...waits), waits[1], waits[2000]]).toEqual([500, 50, 500]);
    // WHY: an idle connection is probed after five seconds without traffic, not the client's half minute
    expect(socket.keepAliveInitialDelay).toBe(5000);
  });

  it('[NFR-002] the client the tests share takes the same settings, and only keeps commands until it is connected', async () => {
    const testbed = openApiTestbed();
    try {
      const { url, socket, ...settings } = redisClientSettings(serviceEnv().REDIS_URL);
      expect(testbed.redis.options).toMatchObject({ ...settings, url, disableOfflineQueue: false });
      const shared = testbed.redis.options.socket as typeof socket;
      expect([shared.keepAliveInitialDelay, shared.reconnectStrategy(2000)]).toEqual([5000, 500]);
    } finally {
      await testbed.close();
    }
  });

  it('[NFR-002] while Redis is away it tries again at most about half a second apart', async () => {
    // Arrange
    relay = new Relay(new URL(serviceEnv().REDIS_URL));
    await relay.open();
    const client = await connected(`redis://127.0.0.1:${relay.port}`);
    const tries: number[] = [];
    client.on('reconnecting', () => tries.push(performance.now()));
    // Act: Redis is away for four seconds
    await relay.cut();
    await delay(4000);
    const gaps = tries.slice(1).map((time, index) => time - (tries[index] ?? time));
    await relay.open();
    await until(() => client.isReady);
    // Assert: the client uses the setting (its own default would wait up to two seconds and try six times)
    expect(Math.max(...gaps)).toBeLessThan(1000);
    expect(tries.length).toBeGreaterThanOrEqual(8);
    expect(await client.ping()).toBe('PONG');
  }, 15_000);

  it('[NFR-002] it signs in to a Redis that knows only the older greeting, with the older commands alone', async () => {
    // Arrange
    standIn = new PlainRedisStandIn();
    await standIn.open();
    // Act
    const connecting = connected(`redis://${USER}:secret@127.0.0.1:${standIn.port}`);
    const outcome = await outcomeWithin(connecting, 3000);
    // Assert: `AUTH` with the user name, and neither the newer greeting nor a request for maintenance notices
    expect(outcome).toBe('answered');
    expect(await (await connecting).ping()).toBe('PONG');
    expect(standIn.received[0]).toBe(`AUTH ${USER.toUpperCase()}`);
    expect(standIn.received.filter((command) => /^HELLO|MAINT_NOTIFICATIONS/.test(command))).toEqual([]);
  });

  it('[H5P-004][NFR-002] it signs in with the user name and the password of the address', async () => {
    // Arrange: a user of the test Redis that may read and write the test keys and nothing else
    const admin = await connected(serviceEnv().REDIS_URL);
    const rights = ['~hvli:test:*', '+set', '+get', '+acl|whoami', '+client|setinfo', '+select'];
    await admin.sendCommand(['ACL', 'SETUSER', USER, 'reset', 'on', `>${PASSWORD}`, ...rights]);
    const address = new URL(serviceEnv().REDIS_URL);
    address.username = USER;
    address.password = encodeURIComponent(PASSWORD);
    try {
      // Act: a sign-in that fails is tried again for ever, so it gets a time limit here
      const connecting = connected(address.href);
      const signedIn = await outcomeWithin(connecting, 3000);
      const client = signedIn === 'answered' ? await connecting : admin;
      const who = await client.sendCommand(['ACL', 'WHOAMI']);
      await client.set(KEY, '1', { PX: 5000 });
      const other = client.set(`hvli:other:${process.pid}`, '1', { PX: 5000 });
      // Assert: it is that user, with that user's rights and no more
      expect([signedIn, who]).toEqual(['answered', USER]);
      expect(await client.get(KEY)).toBe('1');
      expect(await outcomeWithin(other, 2000)).toBe('refused');
    } finally {
      await admin.sendCommand(['ACL', 'DELUSER', USER]);
    }
  });
});
