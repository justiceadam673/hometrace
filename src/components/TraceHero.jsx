import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useAnimationFrame, useInView, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { MapPin, Search } from "lucide-react";
import { Words } from "./ui";

// CSS resolves circle(%) against the box diagonal. For this 1472:1140 picture that is .8944 x its width.
const DIAGONAL = 0.8944;
const LENS = 17;

/** A line drawing of a home. The lens, taken from the logo, shows the real thing underneath. */
function Lens() {
  const ref = useRef(null);
  const seen = useInView(ref);
  const calm = useReducedMotion();
  const held = useRef(false);
  const [whole, setWhole] = useState(false);
  const soft = { stiffness: 130, damping: 20, mass: 0.6 };
  const x = useSpring(calm ? 48 : -10, soft);
  const y = useSpring(60, soft);
  const r = useSpring(LENS, { stiffness: 70, damping: 18 });
  const photo = useMotionTemplate`circle(${r}% at ${x}% ${y}%)`;
  const origin = useMotionTemplate`${x}% ${y}%`;
  const left = useMotionTemplate`${x}%`;
  const top = useMotionTemplate`${y}%`;
  const width = useTransform(r, (v) => `${v * DIAGONAL * 2}%`);
  const ring = useTransform(r, [LENS, LENS * 2.4], [1, 0]);
  const zoom = useTransform(r, [LENS, 120], [1.14, 1]);

  useEffect(() => {
    r.set(whole ? 135 : LENS);
  }, [whole, r]);

  useAnimationFrame((t) => {
    if (calm || held.current || !seen || whole) return;
    x.set(50 + Math.sin(t / 2100) * 33);
    y.set(57 + Math.sin(t / 1350) * 17);
  });

  const follow = (e) => {
    const b = ref.current.getBoundingClientRect();
    held.current = true;
    x.set(((e.clientX - b.left) / b.width) * 100);
    y.set(((e.clientY - b.top) / b.height) * 100);
  };

  return (
    <div
      ref={ref}
      className="relative aspect-[1472/1140] w-full cursor-none touch-pan-y"
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={() => (held.current = false)}
      onClick={() => setWhole((v) => !v)}
    >
      <motion.img
        src="/brand/dusk-trace.webp"
        alt="Line drawing of a modern two-storey home with two cars under the porch"
        className="absolute inset-0 size-full [mask-image:linear-gradient(to_right,transparent,#000_16%)]"
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 2, ease: [0.65, 0, 0.35, 1], delay: 0.1 }}
      />
      <motion.div className="absolute inset-0 overflow-hidden" style={{ clipPath: photo }}>
        <motion.img src="/brand/dusk-photo.webp" alt="" className={`size-full ${whole ? "lg:[mask-image:linear-gradient(to_right,transparent_4%,#000_34%)]" : ""}`} style={{ transformOrigin: origin, scale: zoom }} />
      </motion.div>
      <motion.div aria-hidden="true" className="pointer-events-none absolute aspect-square" style={{ left, top, width, x: "-50%", y: "-50%", opacity: ring }}>
        <svg viewBox="0 0 200 200" className="size-full overflow-visible">
          <circle cx="100" cy="100" r="101" fill="none" stroke="#fff" strokeWidth="7" />
          <path d="M24 176 L-22 222" stroke="#ffd012" strokeWidth="24" strokeLinecap="round" />
        </svg>
      </motion.div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setWhole((v) => !v);
        }}
        aria-pressed={whole}
        className="btn btn-sm btn-sun absolute right-5 bottom-[5%] z-10 lg:right-[9%]"
      >
        {whole ? "Back to the lens" : "See the whole home"}
      </button>
    </div>
  );
}

function SearchBar() {
  const go = useNavigate();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        if (q.trim()) p.set("q", q.trim());
        if (kind) p.set("kind", kind);
        go(`/explore?${p}`, { viewTransition: true });
      }}
      className="flex max-w-xl flex-wrap items-center gap-2 rounded-3xl bg-white p-2 text-ink sm:flex-nowrap sm:rounded-full"
    >
      <label className="flex min-h-12 min-w-0 basis-full items-center gap-2 px-4 sm:flex-1 sm:basis-0">
        <MapPin size={20} className="shrink-0 text-brand" />
        <span className="sr-only">Address or area</span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Address or area" className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted" />
      </label>
      <select aria-label="Property type" value={kind} onChange={(e) => setKind(e.target.value)} className="min-h-12 min-w-0 flex-1 rounded-full bg-wash px-4 text-[15px] sm:flex-none sm:bg-transparent">
        <option value="">Any type</option>
        <option value="house">House</option>
        <option value="apartment">Apartment</option>
        <option value="land">Land</option>
      </select>
      <button className="btn btn-brand"><Search size={19} /> Search</button>
    </form>
  );
}

export default function TraceHero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  return (
    <section ref={ref} className="on-brand relative flex flex-col overflow-hidden bg-brand pt-26 text-white lg:min-h-svh lg:justify-center lg:pt-18">
      <div className="wrap pointer-events-none relative z-20 lg:py-16">
        <div className="lg:max-w-[540px] xl:max-w-[620px]">
          <Words as="h1" onLoad delay={0.15} text="We verify the agents. You just find your perfect home." className="h-display" />
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.75 }}>
            <p className="mt-5 mb-8 max-w-md text-lg text-white/90">Every home is checked by us. That's the HomeTrace standard.</p>
            <div className="pointer-events-auto"><SearchBar /></div>
          </motion.div>
        </div>
      </div>
      <motion.div
        style={{ y }}
        className="relative z-10 mt-0 -mr-[8%] -ml-[10%] w-[118%] lg:absolute lg:right-[-3vw] lg:bottom-[-3vw] lg:m-0 lg:w-[min(64vw,125svh)]"
      >
        <Lens />
      </motion.div>
    </section>
  );
}
