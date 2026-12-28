import { WifiOff } from "lucide-react";
import { refresh, useStore } from "@/lib/store";
import { Empty } from "./ui";

/** Shows its children once the server has answered. Until then it shows a placeholder, or a way to retry. */
export default function ServerGate({ children, wait }) {
  const { ready, failed } = useStore();
  if (ready) return children;
  if (failed)
    return (
      <Empty icon={WifiOff} title="We couldn't load this" text="Check your connection and try again.">
        <button className="btn btn-brand" onClick={refresh}>Try again</button>
      </Empty>
    );
  return wait;
}

export function CardsLoading({ n = 3 }) {
  return (
    <div role="status" aria-label="Loading homes" className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/3.4] rounded-3xl bg-line" />
          <div className="mt-4 h-7 w-1/2 rounded bg-line" />
          <div className="mt-3 h-4 w-4/5 rounded bg-line" />
        </div>
      ))}
    </div>
  );
}
