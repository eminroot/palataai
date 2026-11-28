import type { IncomingMessage, ServerResponse } from "node:http";
import { admissions } from "./admissions";
import { alerts } from "./alerts";
import { wardRoute } from "./roster";

type Route = (req: IncomingMessage, res: ServerResponse, next: () => void) => unknown;
const routes: Route[] = [admissions, wardRoute, alerts];

/** The ward server's API: admissions, the ward roster for phones, and alerts. Anything else goes to `next`. */
export function wardServer(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const run = (i: number): unknown => (i < routes.length ? routes[i](req, res, () => run(i + 1)) : next());
  return run(0);
}
