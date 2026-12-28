import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);
const COOKIE = "ht_session";
const DAYS = 30;

export const token = () => randomBytes(32).toString("base64url");
export const sha = (s) => createHash("sha256").update(s).digest("hex");

export const hashPassword = async (password) => {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
};

const DUMMY = `${"0".repeat(32)}:${"0".repeat(128)}`;

/** Does the same work when there is no such user, so timing does not reveal who has an account. */
export const checkPassword = async (password, stored) => {
  const [salt, hash] = (stored || DUMMY).split(":");
  const same = timingSafeEqual(await scrypt(password, salt, 64), Buffer.from(hash, "hex"));
  return Boolean(stored) && same;
};

const readCookie = (req) =>
  (req.headers.cookie || "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);

const setCookie = (res, value, seconds) =>
  res.setHeader("Set-Cookie", `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${process.env.VERCEL ? "; Secure" : ""}`);

export const startSession = async (c, res, userId) => {
  const t = token();
  await c("sessions").insertOne({ _id: sha(t), userId, expires: new Date(Date.now() + DAYS * 864e5) });
  setCookie(res, t, DAYS * 86400);
};

export const endSession = async (c, req, res) => {
  const t = readCookie(req);
  if (t) await c("sessions").deleteOne({ _id: sha(t) });
  setCookie(res, "", 0);
};

export const currentUser = async (c, req) => {
  const t = readCookie(req);
  if (!t) return null;
  const s = await c("sessions").findOne({ _id: sha(t), expires: { $gt: new Date() } });
  return s && c("users").findOne({ _id: s.userId });
};
