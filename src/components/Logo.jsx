import { Link } from "react-router-dom";

export default function Logo({ light = false }) {
  return (
    <Link to="/" viewTransition className={`group flex items-center gap-2.5 text-lg font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>
      <span className={`grid size-10 place-items-center rounded-xl ${light ? "bg-white" : ""}`}>
        <img src="/brand/logo.webp" alt="" width="32" height="34" className="w-8 transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110" />
      </span>
      HomeTrace
    </Link>
  );
}
