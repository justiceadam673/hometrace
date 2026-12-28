import { Link } from "react-router-dom";
import { Megaphone } from "lucide-react";
import { motion } from "motion/react";
import PageHead from "@/components/PageHead";
import { attempt } from "@/components/toast";
import { Empty, Photo, Toggle } from "@/components/ui";
import { toggleBoost, useAgent } from "@/lib/store";
import { priceLabel } from "@/lib/format";
import { PLANS } from "@/data/site";

export default function Adverts() {
  const { user, listings } = useAgent();
  const active = listings.filter((l) => l.status === "active").sort((a, b) => b.boosted - a.boosted);
  const can = PLANS[user.plan].boost;
  return (
    <>
      <PageHead title="Adverts" text="Featured homes appear first in search and carry a yellow tag." />
      {!can && (
        <div className="on-brand mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand p-6 text-white">
          <p className="max-w-lg text-lg">Priority placement comes with the Standard and Premium plans.</p>
          <Link to="/plans" className="btn btn-sun">See plans</Link>
        </div>
      )}
      {active.length ? (
        <ul className="panel">
          {active.map((l) => (
            <motion.li layout key={l.id} transition={{ type: "spring", stiffness: 300, damping: 30 }} className="flex items-center gap-4 border-t border-line p-4 first:border-0 sm:px-6">
              <Photo src={l.images[0]} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <h2 className="text-base">{l.title}</h2>
                <p className="truncate text-[15px] text-muted">{priceLabel(l)}, {l.location}</p>
              </div>
              <Toggle on={l.boosted} label={`Feature ${l.title}`} onChange={() => attempt(() => toggleBoost(l.id), l.boosted ? "No longer featured" : `${l.title} is now featured`)} />
            </motion.li>
          ))}
        </ul>
      ) : (
        <div className="panel"><Empty icon={Megaphone} title="Nothing to promote yet" text="Add a listing first, then feature it here."><Link to="/agent/listings/new" className="btn btn-brand">Add property</Link></Empty></div>
      )}
    </>
  );
}
