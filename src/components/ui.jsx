import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { BadgeCheck, Clock3, Eye, EyeOff, ImageOff, X } from "lucide-react";
import { useMedia } from "@/lib/media";

export function Photo({ src, alt = "", className = "", ...rest }) {
  const url = useMedia(src);
  const [broken, setBroken] = useState("");
  if (!url || broken === url)
    return (
      <div className={`grid place-items-center bg-wash text-muted ${className}`} role={alt ? "img" : undefined} aria-label={alt || undefined}>
        <ImageOff size={24} />
      </div>
    );
  return <img src={url} alt={alt} className={className} onError={() => setBroken(url)} {...rest} />;
}

export function Reveal({ children, delay = 0, y = 36, className = "", as = "div" }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Tag>
  );
}

/** Headline whose words rise into place one after another. */
export function Words({ text, className = "", as = "h2", delay = 0, onLoad = false }) {
  const Tag = motion[as];
  const play = onLoad ? { animate: "on" } : { whileInView: "on", viewport: { once: true, amount: 0.5 } };
  return (
    <Tag className={className} aria-label={text} initial="off" {...play} transition={{ staggerChildren: 0.055, delayChildren: delay }}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden="true" className="-mb-[.18em] inline-block overflow-hidden pb-[.18em] align-bottom">
          <motion.span
            className="inline-block origin-bottom-left"
            variants={{ off: { y: "115%", rotate: 7 }, on: { y: 0, rotate: 0, transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] } } }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/** Pulls its child gently toward the pointer. */
export function Magnet({ children, className = "" }) {
  const calm = useReducedMotion();
  const x = useSpring(0, { stiffness: 260, damping: 16 });
  const y = useSpring(0, { stiffness: 260, damping: 16 });
  return (
    <motion.div
      className={`inline-block ${className}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (calm || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.28);
        y.set((e.clientY - r.top - r.height / 2) * 0.35);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

export function Count({ value, format = (n) => Math.round(n).toLocaleString("en-NG") }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const calm = useReducedMotion();
  const mv = useMotionValue(0);
  const fmt = useRef(format);
  useEffect(() => {
    if (!seen) return;
    const stop = mv.on("change", (n) => ref.current && (ref.current.textContent = fmt.current(n)));
    const run = animate(mv, value, { duration: calm ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] });
    return () => {
      stop();
      run.stop();
    };
  }, [seen, value, mv, calm]);
  return <span ref={ref}>{format(0)}</span>;
}

export function Badge({ verified }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[13px] font-medium text-brand">
      <BadgeCheck size={16} className="fill-brand text-white" /> Verified
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[13px] font-medium text-wait">
      <Clock3 size={15} /> Check pending
    </span>
  );
}

export function Field({ label, error, hint, as: Tag = "input", className = "", children, ...props }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const secret = props.type === "password";
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Tag
          id={id}
          className={`field ${secret ? "pr-13" : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? id + "-note" : undefined}
          {...props}
          type={secret && show ? "text" : props.type}
        >
          {children}
        </Tag>
        {secret && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0.5 grid w-11 place-items-center text-muted hover:text-ink"
          >
            {show ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={id + "-note"} className={`mt-1.5 text-[13px] ${error ? "text-bad" : "text-muted"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function Toggle({ on, onChange, label }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors ${on ? "justify-end bg-brand" : "justify-start bg-[#8986a3]"}`}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="size-6 rounded-full bg-white" />
    </button>
  );
}

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const focusable = () => [...(ref.current?.querySelectorAll("a[href],button:not(:disabled),input,select,textarea") || [])];
    (ref.current?.querySelector("input,textarea") || focusable()[0])?.focus();
    const key = (e) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const f = focusable();
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
        e.preventDefault();
        f[0].focus();
      }
    };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-ink/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl sm:p-8"
            initial={{ y: 120, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <h2 className="text-2xl">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-wash">
                <X size={22} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Empty({ icon, title, text, children }) {
  const Icon = icon;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center px-6 py-16 text-center">
      <Icon size={40} strokeWidth={1.5} className="mb-4 text-brand" />
      <h3 className="text-xl">{title}</h3>
      <p className="mt-2 mb-6 max-w-sm text-muted">{text}</p>
      {children}
    </motion.div>
  );
}
