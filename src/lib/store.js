// The app's view of the server. The server decides what each visitor may see and do.
import { useMemo, useSyncExternalStore } from "react";
import { HOUSE_ID, demoOrders, seedListings } from "@/data/listings";
import { PLANS } from "@/data/site";
import { dayKey } from "./format";

const SAVED = "hometrace:saved";
const DEMO = "hometrace:demo";
const DEMO_LOGIN = { email: "admin@hometrace.com", password: "admin123" };

const readSaved = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SAVED)) || JSON.parse(localStorage.getItem("hometrace:v2"))?.saved;
    return Array.isArray(s) ? s.filter((x) => typeof x?.id === "string") : [];
  } catch {
    return [];
  }
};

let state = { ready: false, failed: false, user: null, listings: [], orders: [], activity: [], views: {}, agents: [], saved: readSaved() };
const subs = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};

window.addEventListener("storage", (e) => e.key === SAVED && set({ saved: readSaved() }));

export const useStore = () => useSyncExternalStore(subscribe, () => state);
export const useUser = () => useStore().user;

/* ---------- talking to the server ---------- */

const request = async (options) => {
  let res;
  try {
    res = await fetch("/api", { ...options, signal: AbortSignal.timeout(30000) });
  } catch {
    throw new Error("We couldn't reach HomeTrace. Check your connection and try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Something went wrong. Please try again.");
  return body;
};

const PUBLIC = new Set(["signUp", "signIn", "resetPassword", "addOrder", "addView"]);

let latest = 0;
let acting = 0;
const call = async (op, args) => {
  if (state.user?.demo && !PUBLIC.has(op)) throw new Error("The demo is for looking around. Create your own account to make changes.");
  const turn = ++latest;
  acting++;
  const { result, state: next } = await request({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op, args }),
  }).finally(() => acting--);
  // Replies can arrive out of order. Only the newest request may update the screen.
  if (next && turn === latest && !state.user?.demo) set({ ...next, ready: true, failed: false });
  return result;
};

const inDemo = () => {
  try {
    return sessionStorage.getItem(DEMO) === "1";
  } catch {
    return false;
  }
};
const markDemo = (on) => {
  try {
    if (on) sessionStorage.setItem(DEMO, "1");
    else sessionStorage.removeItem(DEMO);
  } catch {
    /* the demo then lasts until the page is reloaded */
  }
};

export const refresh = async () => {
  // An action already under way brings back newer data than this would.
  if (acting) return;
  const turn = ++latest;
  try {
    const { state: next } = await request();
    if (turn === latest) set({ ...next, ready: true, failed: false, ...(inDemo() && demoState(next.listings)) });
  } catch {
    if (turn === latest) set({ failed: !state.ready });
  }
};

refresh();
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && state.ready && refresh());

/* ---------- demo ---------- */

const demoState = (listings) => {
  const pattern = [120, 160, 90, 180, 140, 200, 150];
  const own = seedListings.map((l) => ({ ...l, mine: true, agent: "HomeTrace team" }));
  const views = Object.fromEntries(
    own.map((l, li) => [
      l.id,
      Object.fromEntries(
        Array.from({ length: 28 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - i);
          return [dayKey(d), Math.round((pattern[(i + li) % 7] / 6) * (1 - i * 0.012))];
        })
      ),
    ])
  );
  const orders = demoOrders.map((o, i) => ({
    ...o,
    ownerId: HOUSE_ID,
    date: "",
    title: own.find((l) => l.id === o.listingId).title,
    createdAt: new Date(Date.now() - (i * 40 + 3) * 3600e3).toISOString(),
  }));
  return {
    user: {
      id: HOUSE_ID,
      demo: true,
      fullName: "HomeTrace Demo",
      email: DEMO_LOGIN.email,
      phone: "",
      gender: "",
      avatar: "",
      plan: "standard",
      verification: { status: "approved" },
      prefs: { newListing: true, priceDrop: true },
      createdAt: new Date().toISOString(),
    },
    listings: [...own, ...listings.filter((l) => !own.some((o) => o.id === l.id)).map((l) => ({ ...l, mine: false }))],
    orders,
    views,
    agents: [],
    activity: orders.map((o) => ({ id: "a-" + o.id, type: "order", text: `${o.name} asked to view ${o.title}`, ts: o.createdAt })),
  };
};

export const signInDemo = () => {
  latest++;
  markDemo(true);
  set({ ...demoState(state.listings), ready: true });
};

const leaveDemo = () => {
  markDemo(false);
  set({ user: null });
};

/* ---------- accounts ---------- */

export const signUp = ({ fullName, email, password }) => {
  leaveDemo();
  return call("signUp", { fullName, email, password });
};

export const signIn = async (email, password) => {
  if (email.trim().toLowerCase() === DEMO_LOGIN.email && password === DEMO_LOGIN.password) return signInDemo();
  leaveDemo();
  return call("signIn", { email, password });
};

export const signOut = async () => {
  if (!state.user?.demo) return call("signOut");
  leaveDemo();
  return refresh();
};

export const resetPassword = (token, password) => call("resetPassword", { token, password });
export const changePassword = (current, next) => call("changePassword", { current, next });
export const deleteAccount = (password) => call("deleteAccount", { password });
export const updateUser = (patch) => call("updateUser", patch);
export const choosePlan = (plan) => call("choosePlan", { plan });
/** The full NIN never leaves the browser. */
export const submitVerification = ({ phone, nin, documentName }) => call("submitVerification", { phone, nin: nin.slice(-4), documentName });

/* ---------- listings ---------- */

export const isTeam = (user) => user?.role === "team";

export const atLimit = (user) =>
  !isTeam(user) && state.listings.filter((l) => l.mine && l.status === "active").length >= PLANS[user.plan].limit;

export const saveListing = (data, id) => call("saveListing", { data, id });
export const deleteListing = (id) => call("deleteListing", { id });
export const setListingStatus = (id, status) => call("setListingStatus", { id, status });
export const setBoost = (id, on) => call("setBoost", { id, on });
export const upload = (data) => call("upload", { data });

export const addView = (id) => {
  const seen = `ht-view:${id}:${dayKey()}`;
  try {
    if (sessionStorage.getItem(seen)) return;
    sessionStorage.setItem(seen, "1");
  } catch {
    return;
  }
  // Sent on its own, because a missed count is not worth interrupting the visitor.
  request({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "addView", args: { id } }) }).catch(() => {});
};

/** Saved homes stay on this device, so buyers don't need an account. */
export const toggleSaved = (id) => {
  const on = state.saved.some((s) => s.id === id);
  const l = state.listings.find((x) => x.id === id);
  const saved = on ? state.saved.filter((s) => s.id !== id) : [{ id, price: l.price }, ...state.saved];
  try {
    localStorage.setItem(SAVED, JSON.stringify(saved));
  } catch {
    throw new Error("This browser is blocking storage, so the home wasn't saved.");
  }
  set({ saved });
  return !on;
};

/* ---------- viewing requests and review ---------- */

export const addOrder = (listing, form) => call("addOrder", { ...form, listingId: listing.id });
export const setOrderStatus = (id, status) => call("setOrderStatus", { id, status });
export const reviewListing = (id, approve, note) => call("reviewListing", { id, approve, note });
export const reviewAgent = (id, approve) => call("reviewAgent", { id, approve });
export const resetLink = (email) => call("resetLink", { email });

/* ---------- derived ---------- */

export const isPublic = (l) => l.verified && l.status === "active";
export const viewsOf = (s, id) => Object.values(s.views[id] || {}).reduce((a, b) => a + b, 0);

export const useAgent = () => {
  const s = useStore();
  return useMemo(() => {
    const { user } = s;
    const listings = s.listings.filter((l) => l.mine);
    const orders = s.orders.map((o) => ({ ...o, listing: s.listings.find((l) => l.id === o.listingId) }));
    const activity = [...s.activity];
    if (user.prefs.newListing)
      s.listings
        .filter((l) => !l.mine && isPublic(l) && l.createdAt > user.createdAt)
        .forEach((l) => activity.push({ id: "n-" + l.id, type: "listing", text: `New listing: ${l.title}, ${l.location}`, ts: l.createdAt }));
    if (user.prefs.priceDrop)
      s.saved.forEach((sv) => {
        const l = s.listings.find((x) => x.id === sv.id);
        if (l && l.price < sv.price) activity.push({ id: "p-" + l.id, type: "price", text: `Price drop on ${l.title}, a home you saved`, ts: new Date().toISOString() });
      });
    activity.sort((a, b) => b.ts.localeCompare(a.ts));
    return { user, listings, orders, activity, views: s.views, totalViews: listings.reduce((n, l) => n + viewsOf(s, l.id), 0) };
  }, [s]);
};
