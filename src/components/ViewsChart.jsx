import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { dayKey } from "@/lib/format";

const niceTop = (n) => {
  if (n <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 5, 8, 10].map((m) => m * mag).find((m) => m >= n);
};

export default function ViewsChart({ views, ids }) {
  const [range, setRange] = useState(7);
  const [on, setOn] = useState(null);
  const data = useMemo(
    () =>
      Array.from({ length: range }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (range - 1 - i));
        const k = dayKey(d);
        return {
          k,
          n: ids.reduce((s, id) => s + (views[id]?.[k] || 0), 0),
          short: range === 7 ? d.toLocaleDateString("en-NG", { weekday: "short" }) : d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
          long: d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }),
        };
      }),
    [views, ids, range]
  );
  const total = data.reduce((s, d) => s + d.n, 0);
  const top = niceTop(Math.max(...data.map((d) => d.n)));
  return (
    <section className="panel p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl">Listing views</h2>
          <p className="mt-1 text-muted">{total.toLocaleString("en-NG")} in the last {range} days</p>
        </div>
        <div className="flex gap-2">
          {[7, 28].map((r) => (
            <button key={r} className="chip" aria-pressed={range === r} onClick={() => { setRange(r); setOn(null); }}>{r} days</button>
          ))}
        </div>
      </div>
      <div className="mt-7 flex" aria-hidden="true">
        <div className="flex h-56 w-9 shrink-0 flex-col justify-between pr-2 text-right text-[13px] leading-none text-muted">
          {[top, top / 2, 0].map((v) => <span key={v}>{v}</span>)}
        </div>
        <div className="relative min-w-0 flex-1" onPointerLeave={() => setOn(null)}>
          <div className="relative flex h-56 border-b border-muted">
            <span className="absolute inset-x-0 top-0 border-t border-line" />
            <span className="absolute inset-x-0 top-1/2 border-t border-line" />
            {data.map((d, i) => (
              <div key={d.k} onPointerEnter={() => setOn(i)} onPointerDown={() => setOn(i)} className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px">
                <motion.div
                  key={range + d.k}
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.7, delay: i * (0.25 / range), ease: [0.22, 1, 0.36, 1] }}
                  style={{ height: `${(d.n / top) * 100}%` }}
                  className={`w-full max-w-9 origin-bottom rounded-t transition-colors ${on === i ? "bg-ink" : "bg-brand"}`}
                />
              </div>
            ))}
            {on !== null && (
              <div
                className="pointer-events-none absolute -top-3 z-10 w-max rounded-xl bg-ink px-3 py-2 text-sm text-white"
                style={{ left: `${((on + 0.5) / range) * 100}%`, transform: `translateX(${on < range / 4 ? "0" : on > (range * 3) / 4 ? "-100%" : "-50%"})` }}
              >
                <strong className="font-semibold">{data[on].n}</strong> views<br />{data[on].long}
              </div>
            )}
          </div>
          <div className="mt-2 flex text-[13px] text-muted">
            {data.map((d, i) => (
              <span key={d.k} className="flex min-w-0 flex-1 justify-center whitespace-nowrap">{range === 7 || i % 7 === 3 ? d.short : ""}</span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>Listing views by day</caption>
        <tbody>{data.map((d) => <tr key={d.k}><th scope="row">{d.long}</th><td>{d.n}</td></tr>)}</tbody>
      </table>
    </section>
  );
}
