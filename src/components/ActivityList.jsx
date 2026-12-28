import { motion } from "motion/react";
import { ClipboardList, House, TrendingDown, UserRound } from "lucide-react";
import { ago } from "@/lib/format";

const ICONS = { order: ClipboardList, listing: House, price: TrendingDown, account: UserRound };

export default function ActivityList({ items }) {
  if (!items.length) return <p className="py-10 text-center text-muted">Nothing has happened yet. New requests and changes to your listings show up here.</p>;
  return (
    <ul>
      {items.map((a, i) => {
        const Icon = ICONS[a.type] || House;
        return (
          <motion.li key={a.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 10) * 0.04 }} className="flex items-start gap-3 border-t border-line py-3.5 first:border-0">
            <Icon size={20} className="mt-0.5 shrink-0 text-brand" />
            <span className="min-w-0 flex-1">{a.text}</span>
            <time className="shrink-0 text-sm text-muted" dateTime={a.ts}>{ago(a.ts)}</time>
          </motion.li>
        );
      })}
    </ul>
  );
}
