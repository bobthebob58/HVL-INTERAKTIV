/**
 * routeSettling — tells a test when the handler of a route is over, also when the request's reader has long gone.
 *
 * Why: the request log writes its line as soon as the response closes, while the handler of a reader who left still
 *      works and can still fail. A test that says «no error was logged» must know that the handler has nothing left to
 *      do.
 * Spec: NFR-006
 * Invariants:
 *   - The handler, its result and its error are the route's own; the recorder only listens.
 *   - A route that is not found is an error, so a renamed route cannot make a test wait for nothing.
 * Collaborators: ./packageDownloads.ts, Express's router (whose layers hold the handlers).
 * Tests: used by ./packageDownloads.ts
 */
import type { Express, NextFunction, Request, Response } from 'express';

/** What the recorder reads of a layer of Express's router: a handler, a router with layers of its own, or a route. */
interface Layer {
  handle: ((req: Request, res: Response, next: NextFunction) => unknown) & { stack?: Layer[] };
  route?: { path: string; stack: Layer[] };
}

const withInner = (layer: Layer): Layer[] => [layer, ...(layer.handle.stack ?? []).flatMap(withInner)];

/**
 * Calls `over` each time the handler of a route is over and what it failed with has been dealt with.
 * @param app - The app; a request it is already answering is not seen.
 * @param path - The path as the route writes it, e.g. `/download/:contentId`; the route has one handler.
 * @param over - Called once for each request the handler got.
 * @throws When the app has no such route.
 * @spec NFR-006
 */
export function onRouteOver(app: Express, path: string, over: () => void): void {
  const layers = (app.router.stack as unknown as Layer[]).flatMap(withInner);
  const layer = layers.find(({ route }) => route?.path === path)?.route?.stack[0];
  if (!layer) throw new Error(`the app has no route ${path}`);
  const { handle } = layer;
  layer.handle = (req, res, next) => {
    const result = handle(req, res, next);
    // WHY: Express gives a rejection to the error handler, which logs it, in the turn of the event loop in which the
    // handler rejects; the next turn comes after the line.
    const settled = (): void => void setImmediate(over);
    Promise.resolve(result).then(settled, settled);
    return result;
  };
}
