import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useAnimationFrame, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import { ArrowRight, BadgeCheck, Check, ClipboardList, Headset, Plus, RefreshCw } from "lucide-react";
import TraceHero from "@/components/TraceHero";
import PropertyCard from "@/components/PropertyCard";
import { Magnet, Reveal, Words } from "@/components/ui";
import ServerGate, { CardsLoading } from "@/components/ServerGate";
import { isPublic, useStore } from "@/lib/store";
import { FAQS } from "@/data/site";

const wrapAt = (v, size) => ((v % size) + size) % size;

/** A band of links that speeds up and leans with the scroll. */
function Marquee() {
  const items = [["Houses", "/explore?kind=house"], ["Apartments", "/explore?kind=apartment"], ["Land", "/explore?kind=land"], ["Plateau State", "/explore?q=Plateau"]];
  const calm = useReducedMotion();
  const pause = useRef(false);
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const speed = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const skewX = useTransform(speed, [-3000, 3000], [14, -14]);
  const x = useTransform(base, (v) => `${-wrapAt(v, 25)}%`);
  useAnimationFrame((_, dt) => {
    if (calm || pause.current) return;
    base.set(base.get() + (dt / 1000) * (1.6 + speed.get() / 240));
  });
  return (
    <div className="overflow-hidden bg-sun py-5 text-ink sm:py-7" onPointerEnter={(e) => (pause.current = e.pointerType === "mouse")} onPointerLeave={() => (pause.current = false)}>
      <motion.div className="flex w-max" style={{ x, skewX }}>
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="flex shrink-0" aria-hidden={n > 0 || undefined}>
            {items.map(([t, to]) => (
              <Link key={t} to={to} tabIndex={n ? -1 : undefined} className="group flex items-center gap-5 px-5 text-3xl font-semibold tracking-tight whitespace-nowrap sm:gap-8 sm:px-8 sm:text-5xl">
                {t}
                <ArrowRight className="size-8 transition-transform duration-300 group-hover:translate-x-3 sm:size-11" />
              </Link>
            ))}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

const STEPS = [
  ["We confirm the details", "Location, size, price and the person listing it are checked against what we find."],
  ["We inspect the documents", "Ownership papers are read by our team before a home can carry our badge."],
  ["We make sure it's real", "Only then does it get the Verified badge, so you can move forward with confidence."],
];

/** Pinned section: scrolling turns the drawing into the real home, one check at a time. */
function Standard() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const [step, setStep] = useState(0);
  const cut = useTransform(p, [0.08, 0.88], [100, 0]);
  const clipPath = useMotionTemplate`inset(0 ${cut}% 0 0)`;
  const line = useTransform(cut, (v) => `${100 - v}%`);
  const lineOn = useTransform(p, [0.04, 0.08, 0.88, 0.92], [0, 1, 1, 0]);
  const scale = useTransform(p, [0, 1], [1.12, 1]);
  useMotionValueEvent(p, "change", (v) => setStep(v < 0.12 ? 0 : v < 0.4 ? 1 : v < 0.86 ? 2 : 3));
  return (
    <section id="about" ref={ref} className="relative h-[300vh] scroll-mt-0 bg-white">
      <div className="sticky top-0 flex h-svh items-center py-6">
        <div className="wrap grid items-center gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="order-2 lg:order-1">
            <h2 className="h-section">Real properties, backed by trust</h2>
            <p className="mt-4 hidden max-w-lg text-lg text-muted sm:block">
              In a space crowded with false listings and unreliable deals, we're here to change the standard. Whether you're buying or renting, look for a home that has been checked, not just posted.
            </p>
            <ol className="mt-5 lg:mt-9">
              {STEPS.map(([t, d], i) => {
                const done = step > i;
                return (
                  <li key={t} className="flex gap-4 border-t border-line py-3 lg:py-5">
                    <motion.span
                      animate={{ backgroundColor: done ? "#ffd012" : "#f5f5fa", scale: done ? [1, 1.35, 1] : 1, rotate: done ? [0, -14, 0] : 0 }}
                      transition={{ duration: 0.5 }}
                      className="grid size-9 shrink-0 place-items-center rounded-full"
                    >
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="#100c33" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }} transition={{ duration: 0.35, delay: done ? 0.12 : 0 }} />
                      </svg>
                    </motion.span>
                    <div>
                      <h3 className="text-lg leading-snug lg:text-xl">{t}</h3>
                      <p className="mt-1 hidden text-[15px] text-muted sm:block lg:text-base">{d}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="relative order-1 aspect-[4/3] max-h-[36svh] w-full overflow-hidden rounded-3xl bg-brand lg:order-2 lg:aspect-square lg:max-h-[78svh]">
            <motion.div className="absolute inset-0" style={{ scale }}>
              <img src="/brand/verify-trace.webp" alt="A home as a line drawing" loading="lazy" className="absolute inset-0 size-full object-cover" />
              <motion.img src="/brand/verify-photo.webp" alt="The same home, photographed" loading="lazy" className="absolute inset-0 size-full object-cover" style={{ clipPath }} />
            </motion.div>
            <motion.div className="absolute inset-y-0 w-1.5 bg-sun" style={{ left: line, opacity: lineOn }} />
            <AnimatePresence>
              {step === 3 && (
                <motion.div
                  initial={{ scale: 2.6, rotate: -28, opacity: 0 }}
                  animate={{ scale: 1, rotate: -8, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 17 }}
                  className="absolute right-5 bottom-5 flex items-center gap-2 rounded-2xl bg-sun px-5 py-3 text-xl font-bold lg:right-8 lg:bottom-8 lg:text-3xl"
                >
                  <BadgeCheck className="size-7 lg:size-9" /> Verified
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

const WHY = [
  [BadgeCheck, "Verified agents and properties", "We rigorously verify agents and properties to prevent fraud and build trust.", "/homes/night.webp"],
  [ClipboardList, "Exclusive listing management", "Listings are managed by our in-house team for quality control.", "/homes/living.webp"],
  [RefreshCw, "Real-time listing oversight", "Listings are monitored and reviewed for accuracy, so what you see is current.", "/homes/barn.webp"],
  [Headset, "Dedicated support team", "Our support team is available to help with any question or concern.", "/homes/handshake.webp"],
];

function Why() {
  const [on, setOn] = useState(0);
  return (
    <section className="on-brand bg-brand py-20 text-white lg:py-28">
      <div className="wrap">
        <Words text="Why HomeTrace" className="h-section mb-10 lg:mb-14" />
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            {WHY.map(([Icon, t, d], i) => (
              <div key={t} className="border-t border-white/25 last:border-b">
                <button
                  onClick={() => setOn(i)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
                  aria-expanded={on === i}
                  className={`flex w-full items-center gap-4 py-5 text-left text-xl font-semibold tracking-tight transition-[padding,color] duration-500 ease-trace sm:text-2xl ${on === i ? "pl-3 text-sun" : ""}`}
                >
                  <Icon size={28} strokeWidth={1.75} className="shrink-0" /> {t}
                </button>
                <motion.div initial={false} animate={{ height: on === i ? "auto" : 0, opacity: on === i ? 1 : 0 }} transition={{ duration: 0.45 }} className="overflow-hidden" aria-hidden={on !== i}>
                  <p className="max-w-lg pb-6 pl-14 text-white/90">{d}</p>
                </motion.div>
              </div>
            ))}
          </div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-brand-deep lg:aspect-auto lg:min-h-105">
            <AnimatePresence initial={false}>
              <motion.img
                key={on}
                src={WHY[on][3]}
                alt=""
                className="absolute inset-0 size-full object-cover"
                initial={{ clipPath: "circle(0% at 20% 80%)", scale: 1.2 }}
                animate={{ clipPath: "circle(140% at 20% 80%)", scale: 1 }}
                exit={{ opacity: 0.99 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Featured() {
  const homes = useStore().listings.filter(isPublic).sort((a, b) => b.boosted - a.boosted).slice(0, 3);
  return (
    <section id="explore" className="py-20 lg:py-28">
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5 lg:mb-14">
          <Words text="Explore our verified properties" className="h-section max-w-xl" />
          <Magnet>
            <Link to="/explore" viewTransition className="btn btn-brand group">
              See all homes <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </Magnet>
        </div>
        <ServerGate wait={<CardsLoading />}>
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {homes.map((l, i) => (
            <Reveal key={l.id} delay={i * 0.12} y={80} className={i === 2 ? "md:max-lg:hidden" : ""}>
              <PropertyCard l={l} />
            </Reveal>
          ))}
        </div>
        </ServerGate>
      </div>
    </section>
  );
}

function Story() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  return (
    <section ref={ref} className="grid overflow-hidden bg-[#3b1450] text-white md:grid-cols-[1fr_1.3fr]">
      <div className="relative min-h-85 overflow-hidden md:min-h-130">
        <motion.img src="/homes/fridah.webp" alt="Fridah Samuel" loading="lazy" style={{ y, scale: 1.22 }} className="absolute inset-0 size-full object-cover object-top" />
      </div>
      <figure className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-20">
        <Words
          as="blockquote"
          className="text-2xl leading-snug font-medium tracking-tight sm:text-3xl lg:text-[2.5rem]"
          text="Since I started using HomeTrace, managing listings and leads has been effortless. My sales have increased, and my clients are happier."
        />
        <figcaption className="mt-7 text-lg text-white/90">Fridah Samuel</figcaption>
      </figure>
    </section>
  );
}

function Faqs() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faqs" className="py-20 lg:py-28">
      <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <Words text="Frequently asked questions" className="h-section" />
        <div>
          {FAQS.map((f, i) => (
            <div key={f.q} className="border-t border-line last:border-b">
              <h3>
                <button id={`faq-${i}`} aria-expanded={open === i} aria-controls={`faq-a-${i}`} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 py-5 text-left text-lg sm:text-xl">
                  {f.q}
                  <motion.span animate={{ rotate: open === i ? 135 : 0, backgroundColor: open === i ? "#ffd012" : "#f5f5fa" }} transition={{ type: "spring", stiffness: 300, damping: 18 }} className="grid size-10 shrink-0 place-items-center rounded-full">
                    <Plus size={20} />
                  </motion.span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div id={`faq-a-${i}`} role="region" aria-labelledby={`faq-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4 }} className="overflow-hidden">
                    <p className="max-w-2xl pr-12 pb-6 text-muted">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AgentCall() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const inset = useTransform(scrollYProgress, [0, 1], [4, 0]);
  const radius = useTransform(scrollYProgress, [0, 1], [80, 0]);
  const clipPath = useMotionTemplate`inset(${inset}% ${inset}% 0% ${inset}% round ${radius}px ${radius}px 0px 0px)`;
  return (
    <motion.section ref={ref} style={{ clipPath }} className="on-brand bg-brand text-white">
      <div className="grid lg:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:py-28 lg:pl-[max(2rem,calc((100vw-1280px)/2+2rem))]">
          <h2 className="h-section">Are you an agent? List with HomeTrace.</h2>
          <ul className="mt-6 mb-9 grid gap-3 text-lg text-white/95">
            {["Start free with 5 active listings", "Track views and viewing requests in one place", "Get verified and stand out"].map((t) => (
              <li key={t} className="flex gap-3"><Check className="mt-0.5 shrink-0 text-sun" /> {t}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Magnet><Link to="/signup" viewTransition className="btn btn-sun">Create an account</Link></Magnet>
            <Link to="/plans" viewTransition className="btn btn-ghost">Compare plans</Link>
          </div>
        </div>
        <img src="/homes/handshake.webp" alt="An agent greeting two clients outside a home" loading="lazy" className="h-full max-h-105 w-full object-cover object-[50%_35%] lg:max-h-none" />
      </div>
    </motion.section>
  );
}

export default function Home() {
  return (
    <>
      <title>HomeTrace: verified homes and land</title>
      <TraceHero />
      <Marquee />
      <Standard />
      <Featured />
      <Why />
      <Story />
      <Faqs />
      <AgentCall />
    </>
  );
}
