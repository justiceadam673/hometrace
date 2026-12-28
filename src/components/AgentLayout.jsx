import { Link, Navigate, NavLink, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ClipboardList, Clock3, House, LayoutGrid, LogOut, Megaphone, Settings } from "lucide-react";
import { signOut, useUser } from "@/lib/store";
import { attempt } from "./toast";
import Logo from "./Logo";
import Avatar from "./Avatar";

const NAV = [
  ["/agent", "Home", LayoutGrid],
  ["/agent/listings", "Listings", House],
  ["/agent/orders", "Orders", ClipboardList],
  ["/agent/adverts", "Adverts", Megaphone],
  ["/agent/activity", "Activity", Clock3],
  ["/agent/settings", "Settings", Settings],
];

export default function AgentLayout() {
  const user = useUser();
  const { pathname } = useLocation();
  const go = useNavigate();
  const outlet = useOutlet();
  if (!user) return <Navigate to="/signin" replace state={{ from: pathname }} />;
  const on = (to) => (to === "/agent" ? pathname === to : pathname.startsWith(to));
  return (
    <div className="min-h-svh bg-wash lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="on-brand sticky top-0 hidden h-svh flex-col bg-brand p-5 text-white lg:flex">
        <Logo light />
        <nav aria-label="Dashboard" className="mt-10 grid gap-1">
          {NAV.map(([to, t, Icon]) => (
            <NavLink key={to} to={to} end={to === "/agent"} className={`relative flex min-h-12 items-center gap-3 rounded-xl px-4 font-medium transition-colors ${on(to) ? "text-ink" : "hover:bg-white/10"}`}>
              {on(to) && <motion.span layoutId="agent-nav" transition={{ type: "spring", stiffness: 420, damping: 34 }} className="absolute inset-0 rounded-xl bg-sun" />}
              <Icon size={20} className="relative" /> <span className="relative">{t}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 border-t border-white/25 pt-4">
          <Avatar user={user} />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{user.fullName}</span>
          <button onClick={() => attempt(signOut) && go("/signin")} aria-label="Sign out" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/15"><LogOut size={19} /></button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex h-18 items-center justify-between border-b border-line bg-white px-5 lg:hidden">
          <Logo />
          <button onClick={() => attempt(signOut) && go("/signin")} aria-label="Sign out" className="grid size-11 place-items-center rounded-full hover:bg-wash"><LogOut size={20} /></button>
        </header>
        {user.demo && (
          <p className="bg-sun px-5 py-2.5 text-center text-sm">
            Demo account with sample customers and views. <Link to="/signup" onClick={() => attempt(signOut)} className="font-medium underline underline-offset-4">Create your own</Link>
          </p>
        )}
        <main id="main" className="mx-auto max-w-[1180px] px-5 py-8 pb-32 sm:px-8 lg:py-10">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(([to, t, Icon]) => (
          <NavLink key={to} to={to} end={to === "/agent"} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[12px] font-medium ${on(to) ? "text-brand" : "text-muted"}`}>
            {on(to) && <motion.span layoutId="agent-tab" className="absolute top-0 h-1 w-9 rounded-b-full bg-brand" />}
            <Icon size={21} /> {t}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
