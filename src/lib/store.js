// Single source of truth for the app. State is kept in this browser's localStorage.
import { useMemo, useSyncExternalStore } from "react";
import { HOUSE_ID, demoOrders, seedListings } from "@/data/listings";
import { PLANS } from "@/data/site";
import { dayKey } from "./format";
import { dropMedia } from "./media";

const KEY = "hometrace:v2";
const DEMO = { email: "admin@hometrace.com", password: "admin123" };
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

const fresh = () => ({
  users: [],
  session: null,
  listings: seedListings,
  orders: [],
  views: {},
  saved: [],
  activity: [],
});

const read = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return raw && Array.isArray(raw.listings) ? { ...fresh(), ...raw } : fresh();
  } catch {
    return fresh();
  }
};

let state = read();
const subs = new Set();
const emit = () => subs.forEach((f) => f());

const set = (patch) => {
  const next = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw new Error("This browser's storage is full or blocked, so that change was not saved.");
  }
  state = next;
  emit();
};

window.addEventListener("storage", (e) => {
  if (e.key === KEY) {
    state = read();
    emit();
  }
});

const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};

export const useStore = () => useSyncExternalStore(subscribe, () => state);

export const useUser = () => {
  const s = useStore();
  return s.users.find((u) => u.id === s.session) || null;
};

const me = () => state.users.find((u) => u.id === state.session);
const log = (userId, type, text) => [{ id: uid(), userId, type, text, ts: now() }, ...state.activity].slice(0, 200);

/* ---------- accounts ---------- */

const hashPassword = async (password, salt) => {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 150000 },
    key,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

const credentials = async (password) => {
  const salt = uid();
  return { salt, hash: await hashPassword(password, salt) };
};

const newUser = (over) => ({
  id: uid(),
  phone: "",
  gender: "",
  avatar: "",
  plan: "basic",
  verification: { status: "none" },
  prefs: { newListing: true, priceDrop: true },
  createdAt: now(),
  ...over,
});

const byEmail = (email) => state.users.find((u) => u.email === email.trim().toLowerCase());

export const signUp = async ({ fullName, email, password }) => {
  const clean = email.trim().toLowerCase();
  if (byEmail(clean) || clean === DEMO.email) throw new Error("An account with this email already exists. Sign in instead.");
  const user = newUser({ fullName: fullName.trim(), email: clean, ...(await credentials(password)) });
  set({ users: [...state.users, user], session: user.id, activity: log(user.id, "account", "You created your agent account") });
};

export const signInDemo = () => {
  if (!state.users.some((u) => u.id === HOUSE_ID)) {
    const user = newUser({
      id: HOUSE_ID,
      demo: true,
      fullName: "HomeTrace Demo",
      email: DEMO.email,
      phone: "+234 816 888 4332",
      plan: "standard",
      verification: { status: "approved" },
    });
    const sampleViews = [120, 160, 90, 180, 140, 200, 150];
    const views = { ...state.views };
    seedListings.forEach((l, li) => {
      const days = { ...views[l.id] };
      for (let i = 0; i < 28; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const k = dayKey(d);
        days[k] = (days[k] || 0) + Math.round((sampleViews[(i + li) % 7] / 6) * (1 - i * 0.012));
      }
      views[l.id] = days;
    });
    const t = Date.now();
    set({
      users: [...state.users, user],
      views,
      orders: [
        ...state.orders,
        ...demoOrders.map((o, i) => ({
          ...o,
          sample: true,
          ownerId: HOUSE_ID,
          date: "",
          createdAt: new Date(t - (i * 40 + 3) * 3600e3).toISOString(),
        })),
      ],
      activity: [
        ...demoOrders.map((o, i) => ({
          id: "a-" + o.id,
          userId: HOUSE_ID,
          type: "order",
          text: `${o.name} asked to view ${seedListings.find((l) => l.id === o.listingId).title}`,
          ts: new Date(t - (i * 40 + 3) * 3600e3).toISOString(),
        })),
        ...state.activity,
      ],
    });
  }
  set({ session: HOUSE_ID });
};

export const signIn = async (email, password) => {
  if (email.trim().toLowerCase() === DEMO.email && password === DEMO.password) return signInDemo();
  const user = byEmail(email);
  if (!user?.salt || (await hashPassword(password, user.salt)) !== user.hash) throw new Error("That email and password don't match.");
  set({ session: user.id });
};

export const signOut = () => set({ session: null });

export const hasAccount = (email) => Boolean(byEmail(email)?.salt);

export const resetPassword = async (email, password) => {
  const user = byEmail(email);
  if (!user?.salt) throw new Error("No account with that email on this device.");
  const cred = await credentials(password);
  set({ users: state.users.map((u) => (u.id === user.id ? { ...u, ...cred } : u)) });
};

export const changePassword = async (current, next) => {
  const user = me();
  if (!user.salt) throw new Error("The demo account's password can't be changed.");
  if ((await hashPassword(current, user.salt)) !== user.hash) throw new Error("Your current password is wrong.");
  await resetPassword(user.email, next);
};

export const updateUser = (patch) => {
  if (patch.email) {
    patch = { ...patch, email: patch.email.trim().toLowerCase() };
    const clash = byEmail(patch.email);
    if (clash && clash.id !== state.session) throw new Error("Another account already uses this email.");
  }
  set({ users: state.users.map((u) => (u.id === state.session ? { ...u, ...patch } : u)) });
};

export const submitVerification = ({ phone, nin, documentName }) => {
  // Only the last four digits are kept. The full number never needs to sit in the browser.
  updateUser({ phone, verification: { status: "pending", nin: nin.slice(-4), documentName, sentAt: now() } });
  set({ activity: log(state.session, "account", "You submitted your verification details") });
};

export const choosePlan = (plan) => {
  updateUser({ plan });
  const patch = { activity: log(state.session, "account", `You switched to the ${PLANS[plan].name} plan`) };
  if (!PLANS[plan].boost)
    patch.listings = state.listings.map((l) => (l.ownerId === state.session ? { ...l, boosted: false } : l));
  set(patch);
};

export const deleteAccount = () => {
  const id = state.session;
  const mine = state.listings.filter((l) => l.ownerId === id);
  const user = me();
  const keepSeeds = id === HOUSE_ID;
  const gone = keepSeeds ? [] : mine.map((l) => l.id);
  set({
    session: null,
    users: state.users.filter((u) => u.id !== id),
    listings: keepSeeds ? state.listings : state.listings.filter((l) => l.ownerId !== id),
    orders: state.orders.filter((o) => (keepSeeds ? !o.sample : o.ownerId !== id)),
    activity: state.activity.filter((a) => a.userId !== id),
    saved: state.saved.filter((s) => !gone.includes(s.id)),
  });
  dropMedia([user?.avatar, ...(keepSeeds ? [] : mine.flatMap((l) => [...l.images, l.video]))]);
};

/* ---------- listings ---------- */

const activeCount = (userId, except) =>
  state.listings.filter((l) => l.ownerId === userId && l.status === "active" && l.id !== except).length;

export const atLimit = (user, except) => activeCount(user.id, except) >= PLANS[user.plan].limit;

export const saveListing = (data, id) => {
  const user = me();
  const old = id && state.listings.find((l) => l.id === id && l.ownerId === user.id);
  if (id && !old) throw new Error("That listing is no longer yours to edit.");
  if (!old && atLimit(user)) throw new Error(`Your ${PLANS[user.plan].name} plan allows ${PLANS[user.plan].limit} active listings.`);
  if (old) {
    set({
      listings: state.listings.map((l) => (l.id === id ? { ...l, ...data } : l)),
      activity: log(user.id, "listing", `You updated ${data.title}`),
    });
    dropMedia([...old.images, old.video].filter((r) => r && !data.images.includes(r) && r !== data.video));
    return id;
  }
  const listing = { ...data, id: uid(), ownerId: user.id, verified: false, boosted: false, status: "active", createdAt: now() };
  set({ listings: [listing, ...state.listings], activity: log(user.id, "listing", `You added ${data.title}`) });
  return listing.id;
};

export const deleteListing = (id) => {
  const l = state.listings.find((x) => x.id === id);
  if (!l) return;
  set({
    listings: state.listings.filter((x) => x.id !== id),
    saved: state.saved.filter((s) => s.id !== id),
    activity: log(state.session, "listing", `You removed ${l.title}`),
  });
  dropMedia([...l.images, l.video]);
};

export const setListingStatus = (id, status) => {
  if (status === "active" && atLimit(me(), id)) throw new Error("You have reached your plan's active listing limit.");
  set({ listings: state.listings.map((l) => (l.id === id ? { ...l, status, boosted: status === "active" && l.boosted } : l)) });
};

export const toggleBoost = (id) => {
  if (!PLANS[me().plan].boost) throw new Error("Priority placement needs the Standard or Premium plan.");
  set({ listings: state.listings.map((l) => (l.id === id ? { ...l, boosted: !l.boosted } : l)) });
};

export const addView = (id) => {
  const l = state.listings.find((x) => x.id === id);
  if (!l || l.ownerId === state.session) return;
  const seen = `ht-view:${id}:${dayKey()}`;
  try {
    if (sessionStorage.getItem(seen)) return;
    sessionStorage.setItem(seen, "1");
    const days = state.views[id] || {};
    set({ views: { ...state.views, [id]: { ...days, [dayKey()]: (days[dayKey()] || 0) + 1 } } });
  } catch {
    /* a missed view count is not worth interrupting the visitor */
  }
};

export const toggleSaved = (id) => {
  const on = state.saved.some((s) => s.id === id);
  const l = state.listings.find((x) => x.id === id);
  set({ saved: on ? state.saved.filter((s) => s.id !== id) : [{ id, price: l.price }, ...state.saved] });
  return !on;
};

/* ---------- viewing requests ---------- */

export const addOrder = (listing, form) => {
  set({
    orders: [{ ...form, id: uid(), listingId: listing.id, ownerId: listing.ownerId, status: "Process", createdAt: now() }, ...state.orders],
    activity: log(listing.ownerId, "order", `${form.name} asked to view ${listing.title}`),
  });
};

export const setOrderStatus = (id, status) => {
  const o = state.orders.find((x) => x.id === id);
  set({
    orders: state.orders.map((x) => (x.id === id ? { ...x, status } : x)),
    activity: log(state.session, "order", `You marked ${o.name}'s request as ${status === "Process" ? "in process" : status.toLowerCase()}`),
  });
};

/* ---------- derived ---------- */

export const viewsOf = (s, id) => Object.values(s.views[id] || {}).reduce((a, b) => a + b, 0);

export const useAgent = () => {
  const s = useStore();
  const user = useUser();
  return useMemo(() => {
    const listings = s.listings.filter((l) => l.ownerId === user.id);
    const orders = s.orders
      .filter((o) => o.ownerId === user.id)
      .map((o) => ({ ...o, listing: s.listings.find((l) => l.id === o.listingId) }));
    const activity = s.activity.filter((a) => a.userId === user.id);
    if (user.prefs.newListing)
      s.listings
        .filter((l) => l.ownerId !== user.id && l.createdAt > user.createdAt)
        .forEach((l) => activity.push({ id: "n-" + l.id, type: "listing", text: `New listing: ${l.title}, ${l.location}`, ts: l.createdAt }));
    if (user.prefs.priceDrop)
      s.saved.forEach((sv) => {
        const l = s.listings.find((x) => x.id === sv.id);
        if (l && l.price < sv.price) activity.push({ id: "p-" + l.id, type: "price", text: `Price drop on ${l.title}, a home you saved`, ts: now() });
      });
    activity.sort((a, b) => b.ts.localeCompare(a.ts));
    return { user, listings, orders, activity, views: s.views, totalViews: listings.reduce((n, l) => n + viewsOf(s, l.id), 0) };
  }, [s, user]);
};
