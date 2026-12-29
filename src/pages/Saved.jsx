import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Heart, TrendingDown } from "lucide-react";
import PropertyCard from "@/components/PropertyCard";
import { Empty } from "@/components/ui";
import ServerGate, { CardsLoading } from "@/components/ServerGate";
import { useStore } from "@/lib/store";
import { nairaShort } from "@/lib/format";

export default function Saved() {
  const { saved, listings } = useStore();
  const homes = saved.map((s) => ({ s, l: listings.find((l) => l.id === s.id) })).filter((h) => h.l);
  return (
    <div className="wrap py-12 pb-24">
      <title>Saved homes | HomeTrace</title>
      <h1 className="h-section">Saved homes</h1>
      <ServerGate wait={<div className="mt-10"><CardsLoading /></div>}>
      {homes.length ? (
        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {homes.map(({ s, l }) => (
              <motion.div key={l.id} layout="position" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.85 }}>
                <PropertyCard
                  l={l}
                  extra={
                    l.status === "sold" ? (
                      <p className="mt-3 text-sm font-medium text-bad">No longer available</p>
                    ) : l.price < s.price ? (
                      <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-ok"><TrendingDown size={17} /> Down from {nairaShort(s.price)}</p>
                    ) : null
                  }
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Empty icon={Heart} title="Nothing saved yet" text="Tap the heart on any home to keep it here and see if its price drops.">
          <Link to="/explore" viewTransition className="btn btn-brand">Explore homes</Link>
        </Empty>
      )}
      </ServerGate>
    </div>
  );
}
