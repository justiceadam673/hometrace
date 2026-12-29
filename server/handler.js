import { connect } from "./db.js";
import { currentUser } from "./auth.js";
import { Problem, run, snapshot } from "./ops.js";

const MAX_BODY = 1_000_000;

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
};

const readBody = async (req) => {
  // Vercel has already parsed the body. The local server has not.
  if (req.body && typeof req.body === "object") return req.body;
  let size = 0;
  const parts = [];
  for await (const p of req) {
    size += p.length;
    if (size > MAX_BODY) throw new Problem("That is too large to send.", 413);
    parts.push(p);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
};

const guard = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e instanceof Problem) return send(res, e.status, { error: e.message });
    console.error(e);
    send(res, 500, { error: "Something went wrong on our side. Please try again." });
  }
};

/** GET returns what the visitor can see. POST runs one action and returns the new state. */
export const app = guard(async (req, res) => {
  if (req.method === "GET") {
    const c = await connect();
    return send(res, 200, { state: await snapshot(c, await currentUser(c, req)) });
  }
  if (req.method !== "POST") throw new Problem("Not allowed", 405);
  const { origin, host } = req.headers;
  if (!String(req.headers["content-type"]).startsWith("application/json") || (origin && new URL(origin).host !== host))
    throw new Problem("Not allowed", 403);
  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    throw e instanceof Problem ? e : new Problem("The request could not be read.");
  }
  const { op, args } = body || {};
  if (typeof op !== "string" || (args !== undefined && (args === null || typeof args !== "object"))) throw new Problem("The request could not be read.");
  const c = await connect();
  const x = {
    c,
    req,
    res,
    user: await currentUser(c, req),
    ip: String(req.headers["x-real-ip"] || req.socket?.remoteAddress || ""),
  };
  const result = await run(x, op, args || {});
  if (op === "upload" || op === "addView") return send(res, 200, { result });
  const user = x.user && (await c("users").findOne({ _id: x.user._id }));
  send(res, 200, { result, state: await snapshot(c, user) });
});

export const media = guard(async (req, res) => {
  const id = new URL(req.url, "http://local").searchParams.get("id") || "";
  const c = await connect();
  const m = /^[\w-]{43}$/.test(id) && (await c("media").findOne({ _id: id }));
  if (!m) throw new Problem("Photo not found", 404);
  res.setHeader("Content-Type", m.type);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "public, max-age=604800, s-maxage=604800, immutable");
  res.end(Buffer.from(m.data.value()));
});
