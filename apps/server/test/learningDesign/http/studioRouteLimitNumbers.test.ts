/**
 * Tests for the numbers of the studio's per-person limits: each is the decided one, and the documented 429 names the
 * same number, so the API description cannot promise another limit than the server keeps.
 *
 * Spec: PROD-007, PED-031, MAPPE-001
 */
import { API_ROUTES, type ApiRoute } from '@hvl-interaktiv/api-contract';
import { expect, it } from 'vitest';
import {
  COAUTHOR_ADDS_PER_TEN_MINUTES,
  MAPPE_REQUESTS_PER_TEN_MINUTES,
  PLANNER_REQUESTS_PER_TEN_MINUTES,
} from '../../../src/learningDesign/http/studioRouteLimits.js';

const documentedLimit = (operationId: string): string | undefined =>
  (API_ROUTES as readonly ApiRoute[]).find((route) => route.operationId === operationId)?.responses[429]
    ?.description;

it.each([
  ['addCoAuthor', COAUTHOR_ADDS_PER_TEN_MINUTES],
  ['getPlanner', PLANNER_REQUESTS_PER_TEN_MINUTES],
  ['previewMappe', MAPPE_REQUESTS_PER_TEN_MINUTES],
  ['exportMappe', MAPPE_REQUESTS_PER_TEN_MINUTES],
] as [string, number][])(
  '[PROD-007] %s allows 120 in ten minutes, and its 429 says so',
  (operationId, limit) => {
    expect(limit).toBe(120);
    expect(documentedLimit(operationId)).toMatch(
      new RegExp(`^\`hvl:rate-limited\`: more than ${limit} .*in ten minutes`),
    );
  },
);
