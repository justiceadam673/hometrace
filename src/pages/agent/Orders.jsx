import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, CircleCheck, CircleX, ClipboardList, Clock3, Mail, Phone, Search } from "lucide-react";
import PageHead from "@/components/PageHead";
import { attempt } from "@/components/toast";
import { Empty, Photo } from "@/components/ui";
import { setOrderStatus, useAgent } from "@/lib/store";
import { ago, priceLabel } from "@/lib/format";

const STATUS = {
  Process: ["In process", Clock3, "bg-[#fff3df] text-wait"],
  Completed: ["Completed", CircleCheck, "bg-[#e5f5ec] text-ok"],
  Failed: ["Failed", CircleX, "bg-[#fdecea] text-bad"],
};

export default function Orders() {
  const { orders } = useAgent();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("");
  const [open, setOpen] = useState(null);
  const shown = orders.filter((o) => (!tab || o.status === tab) && `${o.name} ${o.email} ${o.phone} ${o.listing?.title} ${o.listing?.location}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <PageHead title="Orders" text="People who asked to view your properties." />
      {orders.length === 0 ? (
        <div className="panel">
          <Empty icon={ClipboardList} title="No requests yet" text="When someone asks to view one of your listings, you'll find their details here.">
            <Link to="/agent/listings" className="btn btn-brand">Go to my listings</Link>
          </Empty>
        </div>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <label className="field flex items-center gap-2 focus-within:border-brand sm:max-w-xs">
              <Search size={18} className="shrink-0 text-muted" />
              <span className="sr-only">Search orders</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or property" className="w-full min-w-0 bg-transparent outline-none" />
            </label>
            {["", ...Object.keys(STATUS)].map((k) => <button key={k} className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{k ? STATUS[k][0] : "All"}</button>)}
          </div>
          <ul className="panel overflow-hidden">
            {shown.length === 0 && <li className="p-10 text-center text-muted">No orders match that search.</li>}
            {shown.map((o) => {
              const [label, Icon, tone] = STATUS[o.status];
              const on = open === o.id;
              return (
                <li key={o.id} className="border-t border-line first:border-0">
                  <button onClick={() => setOpen(on ? null : o.id)} aria-expanded={on} className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-wash sm:px-6">
                    <Photo src={o.listing?.images[0]} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{o.name}</span>
                      <span className="block truncate text-[15px] text-muted">{o.listing?.title || "Deleted listing"}</span>
                      <span className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium ${tone}`}><Icon size={15} /> {label}</span>
                    </span>
                    <span className="hidden text-sm text-muted sm:block">{ago(o.createdAt)}</span>
                    <ChevronDown size={20} className={`shrink-0 transition-transform duration-300 ${on ? "rotate-180" : ""}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35 }} className="overflow-hidden">
                        <div className="grid gap-6 px-4 pt-2 pb-6 sm:px-6 md:grid-cols-2">
                          <div>
                            {o.message && <p className="mb-4 text-lg">“{o.message}”</p>}
                            <p className="text-muted">Preferred date: {o.date ? new Date(o.date + "T12:00").toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }) : "any day"}</p>
                            {o.listing && <p className="mt-1 text-muted">{o.listing.location}, {priceLabel(o.listing)}. <Link to={`/property/${o.listing.id}`} className="text-brand underline underline-offset-4">View listing</Link></p>}
                          </div>
                          <div className="grid content-start gap-2">
                            <a href={`mailto:${o.email}`} className="flex min-h-11 items-center gap-2 break-all text-brand"><Mail size={18} className="shrink-0" /> {o.email}</a>
                            <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="flex min-h-11 items-center gap-2 text-brand"><Phone size={18} className="shrink-0" /> {o.phone}</a>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {o.status !== "Completed" && <button className="btn btn-sm btn-brand" onClick={() => attempt(() => setOrderStatus(o.id, "Completed"), "Marked as completed")}>Mark completed</button>}
                              {o.status !== "Failed" && <button className="btn btn-sm btn-line" onClick={() => attempt(() => setOrderStatus(o.id, "Failed"), "Marked as failed")}>Mark failed</button>}
                              {o.status !== "Process" && <button className="btn btn-sm btn-line" onClick={() => attempt(() => setOrderStatus(o.id, "Process"), "Reopened")}>Reopen</button>}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
