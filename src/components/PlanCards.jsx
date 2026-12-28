import { Check, Minus } from "lucide-react";
import { motion } from "motion/react";
import { PLANS } from "@/data/site";
import { naira } from "@/lib/format";

export default function PlanCards({ current, onPick }) {
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-3">
      {Object.entries(PLANS).map(([key, p], i) => {
        const pop = p.popular;
        return (
          <motion.section
            key={key}
            initial={{ opacity: 0, y: 60, rotate: (i - 1) * 3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 17, delay: i * 0.09 }}
            className={`flex flex-col rounded-3xl p-7 ${pop ? "on-brand bg-brand text-white" : "border border-line bg-white"}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-2xl">{p.name}</h3>
              {pop && <span className="rounded-full bg-sun px-3 py-1 text-[13px] font-medium text-ink">Most popular</span>}
            </div>
            <p className={`mt-1 ${pop ? "text-white/90" : "text-muted"}`}>{p.blurb}</p>
            <p className="mt-6 text-5xl font-semibold tracking-tight">{naira(p.price)}<span className="text-base font-normal tracking-normal"> / month</span></p>
            <ul className="mt-6 mb-8 grid gap-3">
              {p.features.map((t) => <li key={t} className="flex gap-3"><Check size={21} className={`shrink-0 ${pop ? "text-sun" : "text-brand"}`} /> {t}</li>)}
              {p.missing.map((t) => <li key={t} className={`flex gap-3 ${pop ? "text-white/90" : "text-muted"}`}><Minus size={21} className="shrink-0" /> {t}</li>)}
            </ul>
            <button onClick={() => onPick(key)} disabled={current === key} className={`btn mt-auto w-full ${pop ? "btn-sun" : "btn-line"}`}>
              {current === key ? "Your current plan" : `Choose ${p.name}`}
            </button>
          </motion.section>
        );
      })}
    </div>
  );
}
