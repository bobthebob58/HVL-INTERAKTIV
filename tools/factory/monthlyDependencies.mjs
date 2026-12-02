/**
 * monthlyDependencies — the monthly health report's «Dependencies» (D-187): for the server, the web app, and the
 * tools and packages, how many direct dependencies have a newer release, and for how long the one furthest behind has
 * been behind.
 *
 * Why: exact pins (CLAUDE.md §1) never move by themselves, and Dependabot leaves major versions to a person (D-148).
 *      How far each part has fallen behind tells the owner and HVL where an update step is due (NFR-009).
 * Spec: NFR-009
 * Invariants:
 *   - The pins are the exact versions in each part's package.json (dependencies and devDependencies); a workspace
 *     reference or a range is not a pin and is left out, and so are the workspace's own packages, which are not on
 *     npm.
 *   - A newer release is a plain release version (no `-beta` or the like) after the pin, not after the registry's
 *     `latest`, and still listed (an unpublished version keeps its time but is no release); «behind since» is when the
 *     first of them came out, or when the pin itself came out if that was later (a newer major line can be older than
 *     the pin's own release), in whole months of 30.44 days.
 *   - A package the registry did not answer for is named once, never dropped and never counted as current.
 * Collaborators: ./monthlyRun.mjs, ./upstreamPins.mjs (`newerVersions`), ./factorySources.mjs (`npmTimes`).
 * Tests: tools/factory/test/monthlyDependencies.test.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { newerVersions } from './upstreamPins.mjs';

const EXACT = /^\d+\.\d+\.\d+$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_DAYS = 30.44;

/** The exact pins of one or more package.json files, each name once, leaving out the workspace's own packages. */
function pinsOf(manifests, own) {
  const pins = new Map();
  for (const manifest of manifests) {
    for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
      if (EXACT.test(version) && !own.has(name) && !pins.has(name)) pins.set(name, { name, version });
    }
  }
  return [...pins.values()];
}

/**
 * The direct pins of the server, the web app, and the tools and packages.
 * @param {URL} root - The repository's root folder.
 * @returns {{ group: string, pins: { name: string, version: string }[] }[]} The three groups.
 */
export function readDirectPins(root) {
  const manifest = (path) => JSON.parse(readFileSync(new URL(`${path}/package.json`, root), 'utf8'));
  const packages = readdirSync(new URL('packages/', root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => manifest(`packages/${entry.name}`));
  const [top, server, web] = [manifest('.'), manifest('apps/server'), manifest('apps/web')];
  const own = new Set([top, server, web, ...packages].map((each) => each.name));
  return [
    { group: 'The server', pins: pinsOf([server], own) },
    { group: 'The web app', pins: pinsOf([web], own) },
    { group: 'Tools and packages', pins: pinsOf([top, ...packages], own) },
  ];
}

/** When the first release after the pin came out, or nothing when the pin is the newest. */
function behindSince(pin, { latest, time, versions: listed }) {
  const versions = Object.keys(time);
  const pastLatest = new Set(latest ? newerVersions(latest, versions) : []);
  const stillListed = Array.isArray(listed) ? new Set(listed) : undefined;
  const dates = newerVersions(pin.version, versions)
    .filter((version) => !pastLatest.has(version) && (!stillListed || stillListed.has(version)))
    .map((version) => time[version])
    .filter(Boolean)
    .sort();
  if (dates.length === 0) return undefined;
  const pinned = time[pin.version];
  return pinned && pinned > dates[0] ? pinned : dates[0];
}

/** How long since a date, in words. */
function howLong(since, today) {
  const months = Math.floor((Date.parse(today) - Date.parse(since)) / DAY_MS / MONTH_DAYS);
  if (months < 1) return 'less than a month';
  return months === 1 ? '1 month' : `${months} months`;
}

/**
 * The «Dependencies» section.
 * @param {{ group: string, pins: { name: string, version: string }[] }[]} groups - The pins by part.
 * @param {Map<string, { latest?: string, time: Record<string, string>, versions?: string[] }>} times - The
 *   registry's answers by name.
 * @param {string} today - Today, `YYYY-MM-DD`.
 * @returns {{ title: string, lines: string[] }} The section.
 */
export function dependencySection(groups, times, today) {
  const lines = groups.map(({ group, pins }) => {
    const read = pins.filter((pin) => times.has(pin.name));
    const behind = read
      .map((pin) => ({ pin, since: behindSince(pin, times.get(pin.name)) }))
      .filter(({ since }) => since)
      .sort((a, b) => a.since.localeCompare(b.since));
    const of = `${behind.length} of ${read.length} direct ${read.length === 1 ? 'dependency' : 'dependencies'}`;
    if (behind.length === 0) return `${group}: ${of} have a newer release.`;
    const [{ pin, since }] = behind;
    const has = behind.length === 1 ? 'has' : 'have';
    return `${group}: ${of} ${has} a newer release; ${pin.name} (${pin.version}) has been behind for ${howLong(since, today)}.`;
  });
  const unread = [...new Set(groups.flatMap(({ pins }) => pins.map((pin) => pin.name)))].filter(
    (name) => !times.has(name),
  );
  if (unread.length > 0) {
    const count = unread.length === 1 ? '1 package' : `${unread.length} packages`;
    lines.push(`${count} could not be read from npm this month: ${unread.join(', ')}.`);
  }
  return { title: 'Dependencies', lines };
}
