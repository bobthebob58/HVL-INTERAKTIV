/**
 * selfSignedCertificate — makes a certificate for 127.0.0.1, with its private key, in the memory of the test that asks.
 *
 * Why: a test of an encrypted connection needs a server with a certificate. One stored in the repository would put a
 *      private key there and run out one day, and the `openssl` command is not on every machine the tests run on.
 *      Node makes keys and signatures but no certificates, so this file writes the few fields a certificate needs in
 *      their standard form (X.509, in the DER encoding) and lets Node sign them.
 * Spec: DATA-004
 * Invariants:
 *   - Each call makes a new key, which is never written to a file.
 *   - The certificate signs itself: a client trusts it only when it is given this very certificate.
 *   - It names the address 127.0.0.1 and no other, and is valid from an hour ago to an hour from now.
 * Collaborators: ../redisEncrypted.int.test.ts, ./redisRelay.ts (the relay that shows it).
 * Tests: none of its own; the test file above runs it.
 */
import { generateKeyPairSync, sign } from 'node:crypto';

/** A certificate and its private key, both as PEM text. */
export interface TestCertificate {
  readonly cert: string;
  readonly key: string;
}

const HOUR_MS = 3_600_000;
/** The DER tags of the parts used here. */
const TAG = { integer: 2, bits: 3, octets: 4, oid: 6, utf8: 12, utcTime: 23, sequence: 48, set: 49 } as const;
/** The object identifiers used here, already encoded: the signature method, the name field and the address field. */
const ECDSA_WITH_SHA256 = '2a8648ce3d040302';
const COMMON_NAME = '550403';
const SUBJECT_ALT_NAME = '551d11';

/** One DER element: its tag, the length of its content, and the content. */
function der(tag: number, ...content: Buffer[]): Buffer {
  const body = Buffer.concat(content);
  const { length } = body;
  const size = length < 128 ? [length] : length < 256 ? [0x81, length] : [0x82, length >> 8, length & 255];
  return Buffer.concat([Buffer.from([tag, ...size]), body]);
}

const sequence = (...content: Buffer[]): Buffer => der(TAG.sequence, ...content);
const oid = (hex: string): Buffer => der(TAG.oid, Buffer.from(hex, 'hex'));
/** A bit string of whole bytes: the leading zero says that no bit of the last byte is unused. */
const bits = (content: Buffer): Buffer => der(TAG.bits, Buffer.from([0]), content);
/** A time as `YYMMDDHHMMSSZ`. */
const utcTime = (ms: number): Buffer =>
  der(TAG.utcTime, Buffer.from(`${new Date(ms).toISOString().replace(/\D/g, '').slice(2, 14)}Z`));

/**
 * Makes a self-signed certificate for 127.0.0.1.
 * @returns The certificate and its private key.
 */
export function selfSignedCertificate(): TestCertificate {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const method = sequence(oid(ECDSA_WITH_SHA256));
  const name = sequence(
    der(TAG.set, sequence(oid(COMMON_NAME), der(TAG.utf8, Buffer.from('HVL Interaktiv test')))),
  );
  // The tag 0x87 says that the alternative name is an IP address.
  const address = sequence(
    oid(SUBJECT_ALT_NAME),
    der(TAG.octets, sequence(der(0x87, Buffer.from([127, 0, 0, 1])))),
  );
  const facts = sequence(
    der(0xa0, der(TAG.integer, Buffer.from([2]))), // version 3, counted from zero
    der(TAG.integer, Buffer.from([1])), // serial number
    method,
    name, // who signed it
    sequence(utcTime(Date.now() - HOUR_MS), utcTime(Date.now() + HOUR_MS)),
    name, // whom it is for
    publicKey.export({ type: 'spki', format: 'der' }),
    der(0xa3, sequence(address)), // extensions
  );
  const certificate = sequence(facts, method, bits(sign('sha256', facts, privateKey)));
  return {
    cert: `-----BEGIN CERTIFICATE-----\n${certificate.toString('base64')}\n-----END CERTIFICATE-----\n`,
    key: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
  };
}
