import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { toastStore } from "./toast";

export default function Toaster() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.get);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[100] flex flex-col items-center gap-2 md:bottom-8">
      <AnimatePresence>
        {items.map((t) => {
          const Icon = t.tone === "bad" ? CircleAlert : CircleCheck;
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 40, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink py-2 pr-2 pl-4 text-sm text-white"
            >
              <Icon size={20} className={t.tone === "bad" ? "shrink-0 text-[#ff9c94]" : "shrink-0 text-sun"} />
              <span>{t.text}</span>
              <button onClick={() => toastStore.close(t.id)} aria-label="Dismiss" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10">
                <X size={16} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
