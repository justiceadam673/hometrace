import { Link, useViewTransitionState } from "react-router-dom";
import { motion, useMotionTemplate, useReducedMotion, useSpring } from "motion/react";
import { Bath, BedDouble, Grid2x2, Heart, MapPin, Ruler } from "lucide-react";
import { toggleSaved, useStore } from "@/lib/store";
import { priceLabel } from "@/lib/format";
import { KINDS } from "@/data/site";
import { Badge, Photo } from "./ui";
import { toast } from "./toast";

export function SaveButton({ id, className = "" }) {
  const on = useStore().saved.some((s) => s.id === id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.75 }}
      aria-pressed={on}
      aria-label={on ? "Remove from saved homes" : "Save this home"}
      onClick={() => {
        try {
          toast(toggleSaved(id) ? "Saved to your homes" : "Removed from saved homes");
        } catch (e) {
          toast(e.message, "bad");
        }
      }}
      className={`grid size-11 place-items-center rounded-full bg-white text-ink ${className}`}
    >
      <motion.span key={on} initial={{ scale: on ? 0.3 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 12 }}>
        <Heart size={20} className={on ? "fill-brand text-brand" : ""} />
      </motion.span>
    </motion.button>
  );
}

export function Facts({ l, className = "" }) {
  const facts = [
    l.bedrooms && [BedDouble, `${l.bedrooms} bed${l.bedrooms > 1 ? "s" : ""}`],
    l.bathrooms && [Bath, `${l.bathrooms} bath${l.bathrooms > 1 ? "s" : ""}`],
    l.lots && [Grid2x2, `${l.lots} plot${l.lots > 1 ? "s" : ""}`],
    l.size && [Ruler, l.size],
  ].filter(Boolean);
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1 text-sm ${className}`}>
      {facts.map(([Icon, t]) => (
        <li key={t} className="flex items-center gap-1.5"><Icon size={17} /> {t}</li>
      ))}
    </ul>
  );
}

export default function PropertyCard({ l, extra, morph = true }) {
  const to = `/property/${l.id}`;
  const moving = useViewTransitionState(to);
  const calm = useReducedMotion();
  const spring = { stiffness: 220, damping: 20 };
  const rx = useSpring(0, spring);
  const ry = useSpring(0, spring);
  const transform = useMotionTemplate`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  return (
    <motion.article
      style={{ transform }}
      onPointerMove={(e) => {
        if (calm || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        ry.set(((e.clientX - r.left) / r.width - 0.5) * 9);
        rx.set(((e.clientY - r.top) / r.height - 0.5) * -7);
      }}
      onPointerLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      className="group relative flex h-full flex-col"
    >
      <div className="relative overflow-hidden rounded-3xl" style={{ viewTransitionName: morph && moving ? "home-photo" : undefined }}>
        <Photo src={l.images[0]} alt={l.title} loading="lazy" className="aspect-[4/3.4] w-full object-cover transition-transform duration-[1200ms] ease-trace group-hover:scale-108" />
        <div className="absolute top-4 left-4 flex flex-wrap gap-2">
          <Badge verified={l.verified} />
          {l.boosted && <span className="rounded-full bg-sun px-2.5 py-1 text-[13px] font-medium">Featured</span>}
        </div>
      </div>
      <SaveButton id={l.id} className="absolute top-3 right-3 z-20" />
      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-2xl font-semibold tracking-tight">{priceLabel(l)}</p>
          <span className="shrink-0 text-sm text-muted">{KINDS[l.kind]}, {l.purpose === "rent" ? "to rent" : "for sale"}</span>
        </div>
        <h3 className="mt-1 text-base font-medium tracking-normal">
          <Link to={to} viewTransition className="after:absolute after:inset-0 after:z-10 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-sky">
            {l.title}
          </Link>
        </h3>
        <p className="mt-1 flex items-start gap-1.5 text-sm text-muted"><MapPin size={17} className="mt-0.5 shrink-0" /> {l.location}</p>
        <Facts l={l} className="mt-3 text-ink" />
        {extra}
      </div>
    </motion.article>
  );
}
