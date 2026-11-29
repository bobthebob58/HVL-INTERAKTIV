/**
 * supportAddress — the address problem reports go to, as Express passes it in the request header `x-hvli-support`.
 *
 * Why: HVL sets one address (`SUPPORT_EMAIL`), which the server checks at start-up and hands to every page in a
 *      header a client cannot set (apps/server/src/web/webRoutes.ts removes every client-sent `x-hvli-*` header
 *      first, D-068). Without it there is no problem-report link anywhere (PROD-015, D-156).
 * Spec: PROD-015
 * Invariants:
 *   - The rule is the server's `SUPPORT_ADDRESS_PATTERN`, letter for letter: one plain address, so it goes into a
 *     `mailto:` link as it is. Any other value, a missing header included, is no address.
 *   - The header is read on the server side only; the address reaches the browser in the page it renders.
 * Collaborators: apps/server/src/config/envParsers.ts (the rule), apps/server/src/web/webRoutes.ts (writes the
 *   header), ../components/PortalChrome.tsx, ../features/lti/LtiChrome.tsx, ../app/(portal)/hjelp/problem/page.tsx.
 * Tests: apps/web/test/config/supportAddress.test.ts
 */
import { headers } from 'next/headers';

/** The request header with the support address (same name in apps/server/src/web/webRoutes.ts). */
export const SUPPORT_HEADER = 'x-hvli-support';

/** One plain e-mail address, as the server's start-up check accepts it (D-156). */
export const SUPPORT_ADDRESS_PATTERN =
  /^(?=.{6,254}$)[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*@(?:[A-Za-z0-9]+(?:-+[A-Za-z0-9]+)*\.)+[A-Za-z]{2,63}$/;

/**
 * Reads the support address from the header's value.
 * @param value - The header's value, or null when it is missing.
 * @returns The address, or undefined when there is none or it breaks the rule.
 */
export const supportAddressFromHeader = (value: string | null): string | undefined =>
  value !== null && SUPPORT_ADDRESS_PATTERN.test(value) ? value : undefined;

/**
 * The support address of the current request.
 * @returns The address, or undefined when HVL has set none.
 */
export async function requestSupportAddress(): Promise<string | undefined> {
  return supportAddressFromHeader((await headers()).get(SUPPORT_HEADER));
}
