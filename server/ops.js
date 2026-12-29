import { randomUUID } from "node:crypto";
import { PLANS, KINDS } from "../src/data/site.js";
import { HOUSE_ID } from "../src/data/listings.js";
import { dayKey, isEmail, isPhone, passwordIssue } from "../src/lib/format.js";
import { checkPassword, endSession, hashPassword, sha, startSession, token } from "./auth.js";

export class Problem extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const MAX_IMAGE = 600_000;
const MAX_MEDIA_PER_USER = 12_000_000;
// The database is a small shared cluster, so photos may only take up this much of it in total.
const MAX_MEDIA = 40_000_000;
const MEDIA = "/api/media?id=";

const now = () => new Date().toISOString();
const need = (ok, message, status) => {
  if (!ok) throw new Problem(message, status);
};
const text = (v, max, name) => {
  need(v === undefined || v === null || typeof v === "string" || typeof v === "number", `${name} is not valid`);
  const s = String(v ?? "").trim();
  need(s.length <= max, `${name} is too long`);
  return s;
};
const required = (v, max, name) => {
  const s = text(v, max, name);
  need(s, `${name} is missing`);
  return s;
};
const count = (v, name, optional) => {
  if (optional && (v === "" || v === undefined || v === null)) return "";
  need(Number.isInteger(v) && v > 0 && v < 1000, `${name} is not valid`);
  return v;
};
const money = (v, name) => {
  need(Number.isFinite(v) && v > 0 && v < 1e13, `${name} is not valid`);
  return Math.round(v);
};
const email = (v) => {
  const s = required(v, 200, "Email").toLowerCase();
  need(isEmail(s), "Enter a valid email address");
  return s;
};
const password = (v) => {
  need(typeof v === "string" && v.length <= 200, "Password is not valid");
  const issue = passwordIssue(v);
  need(!issue, issue);
  return v;
};

const limit = async ({ c, ip }, name, max, minutes) => {
  const slot = Math.floor(Date.now() / (minutes * 60e3));
  const r = await c("limits").findOneAndUpdate(
    { _id: sha(`${name}:${ip}:${slot}`) },
    { $inc: { n: 1 }, $setOnInsert: { expires: new Date((slot + 1) * minutes * 60e3) } },
    { upsert: true, returnDocument: "after" }
  );
  need(r.n <= max, "Too many tries. Wait a few minutes and try again.", 429);
};

const log = (c, userId, type, message) => c("activity").insertOne({ userId, type, text: message, ts: now() });
const isTeam = (user) => user.role === "team";
/** Listings from the HomeTrace team are shared by everyone on it. */
const owners = (user) => (isTeam(user) ? [user._id, HOUSE_ID] : [user._id]);
const mine = async (c, user, id) => {
  const l = await c("listings").findOne({ _id: text(id, 80, "Listing"), ownerId: { $in: owners(user) } });
  need(l, "That listing isn't yours, or it was deleted.", 404);
  return l;
};
const atLimit = async (c, user) =>
  !isTeam(user) && (await c("listings").countDocuments({ ownerId: user._id, status: "active" })) >= PLANS[user.plan].limit;

const mediaIds = (refs) => refs.filter((r) => r?.startsWith(MEDIA)).map((r) => r.slice(MEDIA.length));
const dropMedia = (c, refs) => {
  const ids = mediaIds(refs);
  return ids.length ? c("media").deleteMany({ _id: { $in: ids } }) : null;
};
const keepMedia = async (c, user, refs) => {
  const ids = mediaIds(refs);
  if (!ids.length) return;
  const own = await c("media").countDocuments({ _id: { $in: ids }, ownerId: user._id });
  need(own === new Set(ids).size, "A photo has expired. Remove it and add it again.");
  await c("media").updateMany({ _id: { $in: ids } }, { $unset: { expires: "" } });
};

const imageType = (b) =>
  b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
    ? "image/jpeg"
    : b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP"
      ? "image/webp"
      : "";

const checkListing = (d, old) => {
  need(d && typeof d === "object", "Listing is not valid");
  need(Object.hasOwn(KINDS, d.kind), "Choose a type");
  need(d.purpose === "sale" || d.purpose === "rent", "Choose sale or rent");
  const land = d.kind === "land";
  need(Array.isArray(d.images) && d.images.length >= 1 && d.images.length <= 6, "Add between one and six photos");
  need(d.images.every((r) => typeof r === "string" && (r.startsWith(MEDIA) || old?.images.includes(r))), "A photo is not valid");
  const video = text(d.video, 300, "Video link");
  need(!video || /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(video), "Use a YouTube link for the video");
  return {
    kind: d.kind,
    purpose: d.purpose,
    title: required(d.title, 120, "Name"),
    price: money(d.price, "Price"),
    buildingCost: land || !d.buildingCost ? "" : money(d.buildingCost, "Building cost"),
    location: required(d.location, 200, "Location"),
    bedrooms: land ? "" : count(d.bedrooms, "Bedrooms"),
    bathrooms: land ? "" : count(d.bathrooms, "Bathrooms", true),
    lots: land ? count(d.lots, "Number of plots") : "",
    size: text(d.size, 60, "Size"),
    amenities: text(d.amenities, 400, "Amenities"),
    institutions: text(d.institutions, 400, "Institutions"),
    description: required(d.description, 4000, "Description"),
    images: d.images,
    video,
  };
};

const guest = {
  async signUp(x, a) {
    await limit(x, "signup", 8, 60);
    const user = {
      _id: randomUUID(),
      fullName: required(a.fullName, 100, "Full name"),
      email: email(a.email),
      password: await hashPassword(password(a.password)),
      phone: "",
      gender: "",
      avatar: "",
      plan: "basic",
      verification: { status: "none" },
      prefs: { newListing: true, priceDrop: true },
      createdAt: now(),
    };
    try {
      await x.c("users").insertOne(user);
    } catch (e) {
      if (e.code === 11000) throw new Problem("An account with this email already exists. Sign in instead.", 409);
      throw e;
    }
    await log(x.c, user._id, "account", "You created your agent account");
    await startSession(x.c, x.res, user._id);
    x.user = user;
  },

  async signIn(x, a) {
    const e = email(a.email);
    await limit(x, "signin", 20, 15);
    await limit({ ...x, ip: e }, "signin-account", 10, 15);
    const user = await x.c("users").findOne({ email: e });
    need(await checkPassword(String(a.password ?? "").slice(0, 200), user?.password), "That email and password don't match.", 401);
    await startSession(x.c, x.res, user._id);
    x.user = user;
  },

  async signOut(x) {
    await endSession(x.c, x.req, x.res);
    x.user = null;
  },

  async resetPassword(x, a) {
    await limit(x, "reset", 10, 15);
    const next = await hashPassword(password(a.password));
    const r = await x.c("resets").findOneAndDelete({ _id: sha(required(a.token, 100, "Link")), expires: { $gt: new Date() } });
    need(r, "This link has expired or was already used. Ask our team for a new one.");
    await x.c("users").updateOne({ _id: r.userId }, { $set: { password: next } });
    await x.c("sessions").deleteMany({ userId: r.userId });
  },

  async addOrder(x, a) {
    await limit(x, "order", 10, 60);
    const l = await x.c("listings").findOne({ _id: text(a.listingId, 80, "Listing"), status: "active", verified: true });
    need(l, "This home is no longer available.", 404);
    const phone = required(a.phone, 40, "Phone number");
    need(isPhone(phone), "Enter a valid phone number");
    const date = text(a.date, 10, "Date");
    need(!date || /^\d{4}-\d{2}-\d{2}$/.test(date), "Date is not valid");
    const order = {
      _id: randomUUID(),
      listingId: l._id,
      ownerId: l.ownerId,
      title: l.title,
      name: required(a.name, 100, "Name"),
      email: email(a.email),
      phone,
      date,
      message: text(a.message, 2000, "Message"),
      status: "Process",
      createdAt: now(),
    };
    await x.c("orders").insertOne(order);
    await log(x.c, l.ownerId, "order", `${order.name} asked to view ${l.title}`);
  },

  async addView(x, a) {
    await limit(x, "view", 200, 60);
    const id = text(a.id, 80, "Listing");
    const l = await x.c("listings").findOne({ _id: id, verified: true }, { projection: { ownerId: 1 } });
    if (l && !(x.user && owners(x.user).includes(l.ownerId)))
      await x.c("views").updateOne({ _id: id }, { $inc: { [`days.${dayKey()}`]: 1 } }, { upsert: true });
  },
};

const agent = {
  async updateUser(x, a) {
    const set = {};
    if ("fullName" in a) set.fullName = required(a.fullName, 100, "Full name");
    if ("email" in a) set.email = email(a.email);
    if ("phone" in a) {
      set.phone = text(a.phone, 40, "Phone number");
      need(!set.phone || isPhone(set.phone), "Enter a valid phone number");
    }
    if ("gender" in a) {
      set.gender = text(a.gender, 10, "Gender");
      need(["", "Female", "Male"].includes(set.gender), "Gender is not valid");
    }
    if ("prefs" in a) set.prefs = { newListing: a.prefs?.newListing === true, priceDrop: a.prefs?.priceDrop === true };
    if ("avatar" in a) {
      set.avatar = text(a.avatar, 120, "Photo");
      need(set.avatar.startsWith(MEDIA), "Photo is not valid");
      await keepMedia(x.c, x.user, [set.avatar]);
    }
    if (!Object.keys(set).length) return;
    try {
      await x.c("users").updateOne({ _id: x.user._id }, { $set: set });
    } catch (e) {
      if (e.code === 11000) throw new Problem("Another account already uses this email.", 409);
      throw e;
    }
    if (set.avatar && set.avatar !== x.user.avatar) await dropMedia(x.c, [x.user.avatar]);
  },

  async submitVerification(x, a) {
    const phone = required(a.phone, 40, "Phone number");
    need(isPhone(phone), "Enter a valid phone number");
    need(x.user.verification.status !== "approved", "Your account is already verified.");
    // Only the last four digits of the NIN are ever sent here.
    need(/^\d{4}$/.test(a.nin), "NIN is not valid");
    const verification = { status: "pending", nin: a.nin, documentName: required(a.documentName, 200, "Certificate"), sentAt: now() };
    await x.c("users").updateOne({ _id: x.user._id }, { $set: { phone, verification } });
    await log(x.c, x.user._id, "account", "You submitted your verification details");
  },

  async choosePlan(x, a) {
    need(typeof a.plan === "string" && Object.hasOwn(PLANS, a.plan), "Choose a plan");
    await x.c("users").updateOne({ _id: x.user._id }, { $set: { plan: a.plan } });
    if (!PLANS[a.plan].boost) await x.c("listings").updateMany({ ownerId: x.user._id }, { $set: { boosted: false } });
    await log(x.c, x.user._id, "account", `You switched to the ${PLANS[a.plan].name} plan`);
  },

  async changePassword(x, a) {
    await limit({ ...x, ip: x.user._id }, "password", 10, 15);
    need(await checkPassword(String(a.current ?? "").slice(0, 200), x.user.password), "Your current password is wrong.");
    await x.c("users").updateOne({ _id: x.user._id }, { $set: { password: await hashPassword(password(a.next)) } });
    await x.c("sessions").deleteMany({ userId: x.user._id });
    await startSession(x.c, x.res, x.user._id);
  },

  async deleteAccount(x, a) {
    await limit({ ...x, ip: x.user._id }, "password", 10, 15);
    need(await checkPassword(String(a.password ?? "").slice(0, 200), x.user.password), "Your password is wrong.");
    const id = x.user._id;
    const ids = (await x.c("listings").find({ ownerId: id }, { projection: { _id: 1 } }).toArray()).map((l) => l._id);
    await x.c("listings").deleteMany({ ownerId: id });
    await x.c("views").deleteMany({ _id: { $in: ids } });
    for (const [name, key] of [["orders", "ownerId"], ["activity", "userId"], ["media", "ownerId"], ["resets", "userId"], ["sessions", "userId"]])
      await x.c(name).deleteMany({ [key]: id });
    await x.c("users").deleteOne({ _id: id });
    await endSession(x.c, x.req, x.res);
    x.user = null;
  },

  async upload(x, a) {
    need(typeof a.data === "string" && a.data.length < MAX_IMAGE * 1.4, "That photo is too large.");
    const data = Buffer.from(a.data, "base64");
    const type = imageType(data);
    need(type && data.length <= MAX_IMAGE, "That photo couldn't be used. Try a JPG or PNG.");
    const [use] = await x.c("media").aggregate([
      { $group: { _id: null, all: { $sum: "$size" }, own: { $sum: { $cond: [{ $eq: ["$ownerId", x.user._id] }, "$size", 0] } } } },
    ]).toArray();
    need((use?.own || 0) + data.length <= MAX_MEDIA_PER_USER || isTeam(x.user), "You've used all your photo space. Delete an old listing to free some up.");
    need((use?.all || 0) + data.length <= MAX_MEDIA, "Photo storage is full right now. Please contact our team.", 507);
    const id = token();
    await x.c("media").insertOne({ _id: id, ownerId: x.user._id, type, data, size: data.length, expires: new Date(Date.now() + 864e5) });
    return MEDIA + id;
  },

  async saveListing(x, a) {
    if (a.id) {
      const old = await mine(x.c, x.user, a.id);
      const data = checkListing(a.data, old);
      await keepMedia(x.c, x.user, data.images.filter((r) => !old.images.includes(r)));
      // A new price is fine. Anything else means the team has to look again.
      const changed = Object.keys(data).some((k) => k !== "price" && JSON.stringify(data[k]) !== JSON.stringify(old[k] ?? ""));
      const verified = isTeam(x.user) || (old.verified && !changed);
      await x.c("listings").updateOne({ _id: old._id }, { $set: { ...data, verified, review: verified ? "" : "pending" } });
      await dropMedia(x.c, old.images.filter((r) => !data.images.includes(r)));
      await log(x.c, x.user._id, "listing", `You updated ${data.title}`);
      return { id: old._id, verified };
    }
    need(!(await atLimit(x.c, x.user)), `Your ${PLANS[x.user.plan].name} plan allows ${PLANS[x.user.plan].limit} active listings.`);
    const data = checkListing(a.data);
    await keepMedia(x.c, x.user, data.images);
    const verified = isTeam(x.user);
    const l = { _id: randomUUID(), ...data, ownerId: x.user._id, verified, review: verified ? "" : "pending", boosted: false, status: "active", createdAt: now() };
    await x.c("listings").insertOne(l);
    await log(x.c, x.user._id, "listing", `You added ${data.title}`);
    return { id: l._id, verified };
  },

  async deleteListing(x, a) {
    const l = await mine(x.c, x.user, a.id);
    await x.c("listings").deleteOne({ _id: l._id });
    await x.c("views").deleteOne({ _id: l._id });
    await dropMedia(x.c, l.images);
    await log(x.c, x.user._id, "listing", `You removed ${l.title}`);
  },

  async setListingStatus(x, a) {
    need(a.status === "active" || a.status === "sold", "Status is not valid");
    const l = await mine(x.c, x.user, a.id);
    if (a.status === l.status) return;
    need(a.status === "sold" || !(await atLimit(x.c, x.user)), "You have reached your plan's active listing limit.");
    await x.c("listings").updateOne({ _id: l._id }, { $set: { status: a.status, ...(a.status === "sold" && { boosted: false }) } });
  },

  async setBoost(x, a) {
    need(PLANS[x.user.plan].boost || isTeam(x.user), "Priority placement needs the Standard or Premium plan.");
    const l = await mine(x.c, x.user, a.id);
    await x.c("listings").updateOne({ _id: l._id }, { $set: { boosted: a.on === true && l.status === "active" } });
  },

  async setOrderStatus(x, a) {
    need(["Process", "Completed", "Failed"].includes(a.status), "Status is not valid");
    const o = await x.c("orders").findOneAndUpdate({ _id: text(a.id, 80, "Order"), ownerId: { $in: owners(x.user) } }, { $set: { status: a.status } });
    need(o, "That order wasn't found.", 404);
    await log(x.c, x.user._id, "order", `You marked ${o.name}'s request as ${a.status === "Process" ? "in process" : a.status.toLowerCase()}`);
  },
};

const team = {
  async reviewListing(x, a) {
    const note = a.approve === true ? "" : required(a.note, 400, "Reason");
    const l = await x.c("listings").findOneAndUpdate(
      { _id: text(a.id, 80, "Listing") },
      { $set: a.approve === true ? { verified: true, review: "" } : { verified: false, review: "declined", reviewNote: note } }
    );
    need(l, "That listing was deleted.", 404);
    await log(x.c, l.ownerId, "listing", a.approve === true ? `${l.title} was verified and is now public` : `${l.title} needs changes: ${note}`);
  },

  async reviewAgent(x, a) {
    const status = a.approve === true ? "approved" : "none";
    const u = await x.c("users").findOneAndUpdate({ _id: text(a.id, 80, "Agent"), "verification.status": "pending" }, { $set: { "verification.status": status } });
    need(u, "That request was already handled.", 404);
    await log(x.c, u._id, "account", status === "approved" ? "Your account was verified" : "Your verification was declined. Check your details and send them again.");
  },

  async resetLink(x, a) {
    const u = await x.c("users").findOne({ email: email(a.email) });
    need(u, "No account uses that email.", 404);
    need(!isTeam(u) || u._id === x.user._id, "Team passwords can't be reset here.", 403);
    const t = token();
    await x.c("resets").insertOne({ _id: sha(t), userId: u._id, expires: new Date(Date.now() + 864e5) });
    return `/forgot-password?token=${t}`;
  },
};

export const run = async (x, op, args) => {
  if (Object.hasOwn(guest, op)) return guest[op](x, args);
  need(Object.hasOwn(agent, op) || Object.hasOwn(team, op), "Unknown request", 404);
  need(x.user, "Sign in to continue.", 401);
  if (Object.hasOwn(agent, op)) return agent[op](x, args);
  need(isTeam(x.user), "Only the HomeTrace team can do that.", 403);
  return team[op](x, args);
};

const withId = ({ _id, ...d }) => ({ id: _id, ...d });

/** Everything this visitor is allowed to see, and nothing else. */
export const snapshot = async (c, user) => {
  const own = user ? owners(user) : [];
  const see = user && isTeam(user) ? {} : { $or: [{ verified: true }, { ownerId: { $in: own } }] };
  const listings = await c("listings").find(see).sort({ createdAt: -1 }).limit(500).toArray();
  const names = await c("users").find({ _id: { $in: [...new Set(listings.map((l) => l.ownerId))] } }, { projection: { fullName: 1 } }).toArray();
  const nameOf = Object.fromEntries(names.map((u) => [u._id, u.fullName]));
  const s = {
    user: null,
    orders: [],
    activity: [],
    views: {},
    agents: [],
    listings: listings.map(({ review, reviewNote, ...l }) => ({
      ...withId(l),
      agent: nameOf[l.ownerId] || "HomeTrace team",
      ...(user && (isTeam(user) || own.includes(l.ownerId)) && { review, reviewNote }),
      mine: own.includes(l.ownerId),
    })),
  };
  if (!user) return s;
  const { password: _PASSWORD, ...safe } = user;
  s.user = withId(safe);
  const [orders, activity, views, agents] = await Promise.all([
    c("orders").find({ ownerId: { $in: own } }).sort({ createdAt: -1 }).limit(300).toArray(),
    c("activity").find({ userId: { $in: own } }).sort({ ts: -1 }).limit(100).toArray(),
    c("views").find({ _id: { $in: s.listings.filter((l) => l.mine).map((l) => l.id) } }).toArray(),
    isTeam(user)
      ? c("users").find({ "verification.status": "pending" }, { projection: { fullName: 1, email: 1, phone: 1, verification: 1 } }).limit(100).toArray()
      : [],
  ]);
  s.orders = orders.map(withId);
  s.activity = activity.map((a) => ({ ...withId(a), id: String(a._id) }));
  s.views = Object.fromEntries(views.map((v) => [v._id, v.days]));
  s.agents = agents.map(withId);
  return s;
};
