import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Small helpers the ward server's routes share.
 *
 * The nurse app (Expo, nurse-app/) is a native app and sends no Origin header, so it needs
 * no CORS. A browser preview of it is another origin; list such origins in
 * PALATA_ALLOWED_ORIGINS (comma-separated) to let them in. Any other browser origin is
 * refused, as the admissions route does.
 */
const APP_ORIGINS = new Set(
  (process.env.PALATA_ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
);

export function send(res: ServerResponse, code: number, value: unknown) {
  res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
}

/** No origin (the camera model, a script, the nurse app), this server's own pages, or an allowed preview origin. */
export function allowedOrigin(req: IncomingMessage) {
  const origin = req.headers.origin;
  if (!origin || APP_ORIGINS.has(origin)) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/** Adds CORS headers for allowed preview origins. Returns true when the request was a preflight and has been answered. */
export function cors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (origin && APP_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  if (req.method !== "OPTIONS") return false;
  if (origin && APP_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  res.writeHead(204);
  res.end();
  return true;
}

/** The JSON body, or a status code to answer with. */
export async function readJson(req: IncomingMessage, limit = 20_000): Promise<{ body: unknown } | { code: number }> {
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") return { code: 415 };
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return { code: 413 };
    chunks.push(chunk);
  }
  try {
    return { body: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return { code: 400 };
  }
}

export const path = (req: IncomingMessage) => req.url?.split("?")[0] ?? "";
export const query = (req: IncomingMessage) => new URL(req.url ?? "/", "http://ward").searchParams;
