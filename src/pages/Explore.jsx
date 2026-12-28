import { useDeferredValue, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Search, SearchX, X } from "lucide-react";
import PropertyCard from "@/components/PropertyCard";
import { Empty } from "@/components/ui";
import { useStore } from "@/lib/store";
import { nairaShort } from "@/lib/format";
import { KINDS } from "@/data/site";

const PRICES = [5e6, 10e6, 20e6, 50e6, 100e6];
const SORTS = {
  "": (a, b) => b.boosted - a.boosted || b.verified - a.verified || b.createdAt.localeCompare(a.createdAt),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  new: (a, b) => b.createdAt.localeCompare(a.createdAt),
};

export default function Explore() {
  const { listings } = useStore();
  const [params, setParams] = useSearchParams();
  const f = Object.fromEntries(["q", "kind", "purpose", "max", "beds", "sort", "verified"].map((k) => [k, params.get(k) || ""]));
  // The box keeps its own text, so fast typing never waits for the address bar to catch up.
  const { key, state } = useLocation();
  const [box, setBox] = useState({ key, text: f.q });
  if (box.key !== key) setBox({ key, text: state?.typing ? box.text : f.q });
  const q = useDeferredValue(box.text);
  const put = (k, v) => {
    const next = new URLSearchParams(window.location.search);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true, preventScrollReset: true, state: { typing: k === "q" } });
  };
  const type = (text) => {
    setBox({ key, text });
    put("q", text);
  };

  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return listings
      .filter((l) => {
        const text = `${l.title} ${l.location} ${l.description} ${KINDS[l.kind]} ${l.amenities} ${l.institutions}`.toLowerCase();
        return (
          l.status === "active" &&
          words.every((w) => text.includes(w)) &&
          (!f.kind || l.kind === f.kind) &&
          (!f.purpose || l.purpose === f.purpose) &&
          (!f.max || l.price <= +f.max) &&
          (!f.beds || +l.bedrooms >= +f.beds) &&
          (!f.verified || l.verified)
        );
      })
      .sort(SORTS[f.sort] || SORTS[""]);
  }, [listings, q, f.kind, f.purpose, f.max, f.beds, f.sort, f.verified]);

  const dirty = Object.entries(f).some(([k, v]) => v && k !== "sort");
  const select = "chip min-w-0 appearance-auto pr-3";

  return (
    <>
      <title>Explore homes and land | HomeTrace</title>
      <section className="on-brand bg-brand pt-10 pb-16 text-white">
        <div className="wrap">
          <h1 className="h-section">Explore homes and land</h1>
          <label className="mt-6 flex min-h-14 max-w-2xl items-center gap-3 rounded-full bg-white px-5 text-ink focus-within:ring-3 focus-within:ring-sun">
            <Search size={21} className="shrink-0 text-brand" />
            <span className="sr-only">Search by address, area or feature</span>
            <input type="text" value={box.text} onChange={(e) => type(e.target.value)} placeholder="Address, area or feature" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted" />
            {box.text && (
              <button onClick={() => type("")} aria-label="Clear search" className="-mr-3 grid size-11 shrink-0 place-items-center"><X size={19} /></button>
            )}
          </label>
        </div>
      </section>
      <div className="wrap pb-24">
        <div className="-mt-7 flex flex-wrap gap-2 rounded-3xl border border-line bg-white p-3">
          {Object.entries(KINDS).map(([k, t]) => (
            <button key={k} className="chip" aria-pressed={f.kind === k} onClick={() => put("kind", f.kind === k ? "" : k)}>{t}</button>
          ))}
          <select aria-label="Buy or rent" className={select} value={f.purpose} onChange={(e) => put("purpose", e.target.value)}>
            <option value="">Buy or rent</option>
            <option value="sale">Buy</option>
            <option value="rent">Rent</option>
          </select>
          <select aria-label="Highest price" className={select} value={f.max} onChange={(e) => put("max", e.target.value)}>
            <option value="">Any price</option>
            {PRICES.map((p) => <option key={p} value={p}>Up to {nairaShort(p)}</option>)}
          </select>
          <select aria-label="Bedrooms" className={select} value={f.beds} onChange={(e) => put("beds", e.target.value)}>
            <option value="">Any bedrooms</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+ bedrooms</option>)}
          </select>
          <button className="chip" aria-pressed={!!f.verified} onClick={() => put("verified", f.verified ? "" : "1")}>Verified only</button>
        </div>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 py-7">
          <p role="status" className="font-medium">
            {found.length} {found.length === 1 ? "property" : "properties"}
            {dirty && <button onClick={() => setParams({}, { replace: true, preventScrollReset: true })} className="ml-4 min-h-11 text-brand underline underline-offset-4">Clear filters</button>}
          </p>
          <label className="flex items-center gap-2 text-sm">
            Sort by
            <select className={select} value={f.sort} onChange={(e) => put("sort", e.target.value)}>
              <option value="">Recommended</option>
              <option value="new">Newest</option>
              <option value="low">Price, low to high</option>
              <option value="high">Price, high to low</option>
            </select>
          </label>
        </div>
        {found.length ? (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {found.map((l, i) => (
                <motion.div
                  key={l.id}
                  layout="position"
                  initial={{ opacity: 0, y: 60 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] } }}
                  exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.2 } }}
                >
                  <PropertyCard l={l} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <Empty icon={SearchX} title="No homes match yet" text="Try a wider price range or fewer filters.">
            <button className="btn btn-brand" onClick={() => setParams({}, { replace: true })}>Show all homes</button>
          </Empty>
        )}
      </div>
    </>
  );
}
