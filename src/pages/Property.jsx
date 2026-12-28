import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, House, Mail, MapPin, Phone, Share2 } from "lucide-react";
import PropertyCard, { Facts, SaveButton } from "@/components/PropertyCard";
import { Badge, Empty, Field, Modal, Photo, Reveal } from "@/components/ui";
import { toast } from "@/components/toast";
import ServerGate from "@/components/ServerGate";
import { addOrder, addView, isPublic, useStore } from "@/lib/store";
import { dayKey, isEmail, isPhone, naira, priceLabel, youtubeId } from "@/lib/format";
import { CONTACT, KINDS } from "@/data/site";

function Gallery({ l }) {
  const [[i, dir], setI] = useState([0, 0]);
  const video = youtubeId(l.video);
  const n = l.images.length;
  const go = (d) => setI(([c]) => [(c + d + n) % n, d]);
  return (
    <div>
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-wash sm:aspect-[16/10]"
        style={{ viewTransitionName: "home-photo" }}
        tabIndex={n > 1 ? 0 : undefined}
        role={n > 1 ? "group" : undefined}
        aria-label={n > 1 ? "Photos, use the arrow keys" : undefined}
        onKeyDown={(e) => n > 1 && (e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" && go(-1))}
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            variants={{ in: (d) => ({ x: d > 0 ? "100%" : "-100%" }), on: { x: 0 }, out: (d) => ({ x: d > 0 ? "-30%" : "30%", opacity: 0.4 }) }}
            initial="in"
            animate="on"
            exit="out"
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            drag={n > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, p) => Math.abs(p.offset.x) > 60 && go(p.offset.x < 0 ? 1 : -1)}
            className="absolute inset-0"
          >
            <Photo src={l.images[i]} alt={n > 1 ? `${l.title}, photo ${i + 1} of ${n}` : l.title} draggable="false" className="size-full object-cover" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute top-4 left-4"><Badge verified={l.verified} /></div>
        {n > 1 && (
          <div className="absolute right-4 bottom-4 flex items-center gap-1 rounded-full bg-white p-1 text-sm">
            <button onClick={() => go(-1)} aria-label="Previous photo" className="grid size-11 place-items-center rounded-full hover:bg-wash"><ChevronLeft size={20} /></button>
            {i + 1} / {n}
            <button onClick={() => go(1)} aria-label="Next photo" className="grid size-11 place-items-center rounded-full hover:bg-wash"><ChevronRight size={20} /></button>
          </div>
        )}
      </div>
      {video && <iframe src={`https://www.youtube-nocookie.com/embed/${video}`} title={`Video of ${l.title}`} loading="lazy" allowFullScreen allow="encrypted-media; picture-in-picture" className="mt-4 aspect-video w-full rounded-3xl bg-ink" />}
    </div>
  );
}

function RequestForm({ l, onClose }) {
  const [f, setF] = useState({ name: "", email: "", phone: "", date: "", message: "" });
  const [err, setErr] = useState({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const bind = (k) => ({ value: f[k], error: err[k], onChange: (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: "" }); } });
  const body = `Property: ${l.title}, ${l.location} (${naira(l.price)})\nName: ${f.name}\nEmail: ${f.email}\nPhone: ${f.phone}\nPreferred date: ${f.date || "Any"}\n\n${f.message}`;
  const mail = `mailto:${CONTACT.email}?subject=${encodeURIComponent(`Viewing request: ${l.title}`)}&body=${encodeURIComponent(body)}`;

  if (sent)
    return (
      <div className="text-center">
        <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-sun">
          <CircleCheck size={40} />
        </motion.div>
        <h3 className="text-xl">Request sent, {f.name.split(" ")[0]}</h3>
        <p className="mt-2 mb-6 text-muted">{l.agent} has your details and will contact you to arrange the viewing.</p>
        <a href={mail} className="btn btn-line w-full"><Mail size={18} /> Email us a copy</a>
        <a href={`tel:${CONTACT.tel}`} className="btn btn-line mt-3 w-full"><Phone size={18} /> Call us</a>
        <button onClick={onClose} className="mt-3 min-h-11 text-brand underline underline-offset-4">Done</button>
      </div>
    );

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const bad = {
          name: f.name.trim() ? "" : "Enter your name",
          email: isEmail(f.email.trim()) ? "" : "Enter a valid email address",
          phone: isPhone(f.phone) ? "" : "Enter a valid phone number",
          date: f.date && f.date < dayKey() ? "Choose today or a later date" : "",
        };
        setErr(bad);
        if (Object.values(bad).some(Boolean)) return;
        try {
          setBusy(true);
          await addOrder(l, { ...f, name: f.name.trim(), email: f.email.trim() });
          setSent(true);
        } catch (x) {
          toast(x.message, "bad");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label="Full name" autoComplete="name" {...bind("name")} />
      <Field label="Email" type="email" autoComplete="email" {...bind("email")} />
      <Field label="Phone number" type="tel" autoComplete="tel" placeholder="+234" {...bind("phone")} />
      <Field label="Preferred date (optional)" type="date" min={dayKey()} {...bind("date")} />
      <Field label="Message (optional)" as="textarea" rows="3" {...bind("message")} />
      <button className="btn btn-brand" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
    </form>
  );
}

function Details() {
  const { id } = useParams();
  const { listings } = useStore();
  const l = listings.find((x) => x.id === id);
  const [open, setOpen] = useState(false);
  const counts = Boolean(l && isPublic(l));
  useEffect(() => {
    if (counts) addView(id);
  }, [id, counts]);

  if (!l)
    return (
      <Empty icon={House} title="This home is no longer listed" text="It may have been sold, rented or removed by its agent.">
        <Link to="/explore" className="btn btn-brand">Explore other homes</Link>
      </Empty>
    );

  const more = listings.filter((x) => x.id !== l.id && isPublic(x)).sort((a, b) => (b.kind === l.kind) - (a.kind === l.kind) || Math.abs(a.price - l.price) - Math.abs(b.price - l.price)).slice(0, 3);
  const list = (t) => t.split(",").map((s) => s.trim()).filter(Boolean);
  const rows = [["Type", KINDS[l.kind]], ["Listed for", l.purpose === "rent" ? "Rent" : "Sale"], ["Full price", naira(l.price) + (l.purpose === "rent" ? " per year" : "")], l.buildingCost && ["Building cost", naira(l.buildingCost)], ["Listed by", l.agent]].filter(Boolean);

  const share = async () => {
    const data = { title: `${l.title} on HomeTrace`, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        toast("Link copied");
      }
    } catch (e) {
      if (e.name !== "AbortError") toast("Couldn't share the link. Copy it from the address bar.", "bad");
    }
  };

  return (
    <div className="wrap pt-6 pb-24">
      <title>{`${l.title} | HomeTrace`}</title>
      <Link to="/explore" viewTransition className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium hover:text-brand"><ArrowLeft size={19} /> All homes</Link>
      <div className="grid gap-10 lg:grid-cols-[1.7fr_1fr]">
        <div className="min-w-0"><Gallery key={l.id} l={l} /></div>
        <aside className="lg:row-span-2 lg:sticky lg:top-24 lg:self-start">
          <motion.div initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }} className="panel p-6 sm:p-7">
            <p className="text-4xl font-semibold tracking-tight text-brand">{priceLabel(l)}</p>
            <h1 className="mt-2 text-2xl">{l.title}</h1>
            <p className="mt-2 flex gap-2 text-muted"><MapPin size={19} className="mt-0.5 shrink-0" /> {l.location}</p>
            <Facts l={l} className="mt-4 text-base" />
            {!l.verified ? (
              <p className="mt-6 rounded-xl bg-wash p-4">Only you and our team can see this. It goes public once our team has checked it.</p>
            ) : l.status === "sold" ? (
              <p className="mt-6 rounded-xl bg-wash p-4 font-medium">This home is no longer available.</p>
            ) : (
              <>
                <button onClick={() => setOpen(true)} className="btn btn-brand mt-6 w-full"><CalendarDays size={19} /> Request a viewing</button>
                <a href={`tel:${CONTACT.tel}`} className="btn btn-line mt-3 w-full"><Phone size={18} /> Call {CONTACT.phone}</a>
              </>
            )}
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
              <button onClick={share} className="flex min-h-11 items-center gap-2 font-medium hover:text-brand"><Share2 size={18} /> Share</button>
              <SaveButton id={l.id} className="border border-line" />
            </div>
          </motion.div>
        </aside>
        <div className="min-w-0">
          <Reveal>
            <h2 className="text-2xl">About this {l.kind === "land" ? "land" : "home"}</h2>
            <p className="mt-3 max-w-2xl text-lg whitespace-pre-line text-muted">{l.description}</p>
          </Reveal>
          <Reveal className="mt-8">
            <dl className="max-w-2xl">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-t border-line py-3.5"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
          </Reveal>
          {[["Amenities", l.amenities], ["Nearby institutions", l.institutions]].map(([t, v]) =>
            v ? (
              <Reveal key={t} className="mt-8">
                <h2 className="mb-3 text-xl">{t}</h2>
                <ul className="flex flex-wrap gap-2">{list(v).map((a) => <li key={a} className="rounded-full bg-wash px-4 py-2 text-[15px]">{a}</li>)}</ul>
              </Reveal>
            ) : null
          )}
        </div>
      </div>
      {more.length > 0 && (
        <section className="mt-20">
          <h2 className="h-section mb-8">More like this</h2>
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((m, i) => <Reveal key={m.id} delay={i * 0.1}><PropertyCard l={m} morph={false} /></Reveal>)}
          </div>
        </section>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Request a viewing"><RequestForm l={l} onClose={() => setOpen(false)} /></Modal>
    </div>
  );
}

export default function Property() {
  return (
    <ServerGate wait={<div role="status" aria-label="Loading" className="wrap pt-20 pb-24"><div className="aspect-[16/10] animate-pulse rounded-3xl bg-line lg:max-w-3xl" /></div>}>
      <Details />
    </ServerGate>
  );
}
