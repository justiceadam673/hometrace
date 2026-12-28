let items = [];
let n = 0;
const subs = new Set();
const push = (next) => {
  items = next;
  subs.forEach((f) => f());
};

export const toastStore = {
  subscribe: (f) => {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => items,
  close: (id) => push(items.filter((t) => t.id !== id)),
};

export const toast = (text, tone = "ok") => {
  const id = ++n;
  push([...items.slice(-2), { id, text, tone }]);
  setTimeout(() => toastStore.close(id), tone === "bad" ? 6000 : 3500);
};

/** Runs an action and shows its error, if any, as a toast. Returns true on success. */
export const attempt = async (fn, done) => {
  try {
    await fn();
    if (done) toast(done);
    return true;
  } catch (e) {
    toast(e.message, "bad");
    return false;
  }
};
