import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { Heart, Mail, Menu, Phone, X } from "lucide-react";
import { useStore, useUser } from "@/lib/store";
import { CONTACT } from "@/data/site";
import Logo from "./Logo";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/explore", label: "Explore" },
  { to: "/#about", label: "About" },
  { to: "/#faqs", label: "FAQs" },
  { to: "/plans", label: "Plans" },
];

function Header() {
  const { pathname, hash } = useLocation();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [top, setTop] = useState(true);
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(null);
  const saved = useStore().saved.length;
  const user = useUser();
  const light = open || (pathname === "/" && top);

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setTop(y < 40);
    if (Math.abs(y - prev) > 4) setHidden(y > prev && y > 160);
  });

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const isOn = (l) => (l.to.includes("#") ? "/" + hash === l.to && pathname === "/" : l.end ? pathname === "/" && !hash : pathname.startsWith(l.to));

  return (
    <motion.header
      animate={{ y: hidden && !open ? "-100%" : 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      onFocus={() => setHidden(false)}
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${light ? "on-brand text-white" : "border-b border-line bg-white text-ink"}`}
    >
      <div className="wrap relative z-10 flex h-18 items-center justify-between">
        <div onClick={() => setOpen(false)}>
          <Logo light={light} />
        </div>
        <nav aria-label="Main" className="hidden lg:block" onMouseLeave={() => setHover(null)}>
          <ul className="flex">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  viewTransition={!l.to.includes("#")}
                  onMouseEnter={() => setHover(l.to)}
                  aria-current={isOn(l) ? "page" : undefined}
                  className="relative flex h-11 items-center px-4 text-[15px] font-medium"
                >
                  {(hover ? hover === l.to : isOn(l)) && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className={`absolute inset-0 rounded-full ${light ? "bg-white/18" : "bg-wash"}`}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <NavLink
            to="/saved"
            viewTransition
            onClick={() => setOpen(false)}
            aria-label={`Saved homes, ${saved}`}
            className={`relative grid size-11 place-items-center rounded-full ${light ? "hover:bg-white/15" : "hover:bg-wash"}`}
          >
            <Heart size={21} />
            <AnimatePresence>
              {saved > 0 && (
                <motion.span
                  key={saved}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 600, damping: 18 }}
                  className="absolute top-0.5 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sun px-1 text-[12px] font-semibold text-ink"
                >
                  {saved}
                </motion.span>
              )}
            </AnimatePresence>
          </NavLink>
          <Link to={user ? "/agent" : "/signin"} viewTransition className={`btn btn-sm hidden sm:inline-flex ${light ? "btn-sun" : "btn-brand"}`}>
            {user ? "Dashboard" : "Agent sign in"}
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid size-11 place-items-center rounded-full lg:hidden"
          >
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: "circle(0% at calc(100% - 42px) 36px)" }}
            animate={{ clipPath: "circle(160% at calc(100% - 42px) 36px)" }}
            exit={{ clipPath: "circle(0% at calc(100% - 42px) 36px)" }}
            transition={{ duration: 0.65, ease: [0.65, 0, 0.35, 1] }}
            className="fixed inset-0 flex h-svh flex-col justify-between overflow-y-auto bg-brand px-6 pt-26 pb-8 lg:hidden"
          >
            <nav aria-label="Mobile">
              {LINKS.map((l, i) => (
                <motion.div key={l.to} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.12 + i * 0.05 }}>
                  <Link to={l.to} onClick={() => setOpen(false)} className="block border-b border-white/20 py-3.5 text-3xl font-semibold tracking-tight">
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="mt-8 grid gap-3">
              <Link to={user ? "/agent" : "/signin"} onClick={() => setOpen(false)} className="btn btn-sun">
                {user ? "Dashboard" : "Agent sign in"}
              </Link>
              {!user && (
                <Link to="/signup" onClick={() => setOpen(false)} className="btn btn-ghost">
                  Become an agent
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

function Footer() {
  return (
    <footer className="on-brand overflow-hidden bg-brand-deep text-white">
      <div className="wrap grid gap-10 pt-16 pb-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.4fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-xs text-white/85">Verified homes. Real peace of mind.</p>
        </div>
        <div>
          <h2 className="mb-2 text-base">Find a home</h2>
          {[["/explore?kind=house", "Houses"], ["/explore?kind=apartment", "Apartments"], ["/explore?kind=land", "Land"], ["/saved", "Saved homes"]].map(([to, t]) => (
            <Link key={to} to={to} className="block py-1.5 text-white/85 hover:text-sun">{t}</Link>
          ))}
        </div>
        <div>
          <h2 className="mb-2 text-base">For agents</h2>
          {[["/signup", "Create an account"], ["/signin", "Sign in"], ["/plans", "Plans"], ["/#faqs", "FAQs"]].map(([to, t]) => (
            <Link key={to} to={to} className="block py-1.5 text-white/85 hover:text-sun">{t}</Link>
          ))}
        </div>
        <div>
          <h2 className="mb-2 text-base">Contact</h2>
          <a href={`tel:${CONTACT.tel}`} className="flex items-center gap-2 py-1.5 text-white/85 hover:text-sun"><Phone size={17} /> {CONTACT.phone}</a>
          <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 py-1.5 text-white/85 hover:text-sun"><Mail size={17} /> {CONTACT.email}</a>
        </div>
      </div>
      <div aria-hidden="true" className="flex justify-center text-[18.4vw] leading-[.8] font-bold tracking-[-0.06em] select-none">
        {[..."HomeTrace"].map((c, i) => (
          <motion.span
            key={i}
            initial={{ y: "70%" }}
            whileInView={{ y: "14%" }}
            viewport={{ once: true, margin: "80px" }}
            transition={{ duration: 0.9, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="inline-block text-brand transition-colors duration-700 hover:text-sun hover:duration-0"
          >
            {c}
          </motion.span>
        ))}
      </div>
    </footer>
  );
}

export default function SiteLayout() {
  const { pathname } = useLocation();
  return (
    <>
      <a href="#main" className="fixed top-2 left-2 z-[99] -translate-y-20 rounded-full bg-sun px-4 py-2 font-medium text-ink focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main" className={pathname === "/" ? "" : "min-h-svh pt-18"}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}
