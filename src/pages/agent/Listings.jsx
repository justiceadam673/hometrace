import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Eye, House, Pencil, Trash2 } from "lucide-react";
import PageHead from "@/components/PageHead";
import { attempt } from "@/components/toast";
import { Empty, Modal, Photo } from "@/components/ui";
import { deleteListing, setListingStatus, useAgent, useStore, viewsOf } from "@/lib/store";
import { priceLabel } from "@/lib/format";
import { PLANS } from "@/data/site";

export default function Listings() {
  const s = useStore();
  const { user, listings } = useAgent();
  const [tab, setTab] = useState("active");
  const [bin, setBin] = useState(null);
  const active = listings.filter((l) => l.status === "active").length;
  const { limit } = PLANS[user.plan];
  const shown = listings.filter((l) => l.status === tab);
  return (
    <>
      <PageHead title="My listings" text={`${active} active${limit === Infinity ? "" : ` of ${limit} on the ${PLANS[user.plan].name} plan`}`} add />
      <div className="mb-5 flex gap-2">
        {[["active", "Active"], ["sold", "Sold or rented"]].map(([k, t]) => <button key={k} className="chip" aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}
      </div>
      {shown.length ? (
        <ul className="grid gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((l) => (
              <motion.li key={l.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -80 }} transition={{ duration: 0.35 }} className="panel flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <Photo src={l.images[0]} alt="" className="aspect-[16/10] w-full shrink-0 rounded-xl object-cover sm:aspect-square sm:w-32" />
                <div className="min-w-0 flex-1">
                  <p className="text-xl font-semibold tracking-tight text-brand">{priceLabel(l)}</p>
                  <h2 className="text-lg"><Link to={`/property/${l.id}`} className="hover:underline">{l.title}</Link></h2>
                  <p className="text-[15px] text-muted">{l.location}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span className={l.verified ? "text-ok" : l.review === "declined" ? "text-bad" : "text-wait"}>{l.verified ? "Verified and public" : l.review === "declined" ? "Needs changes" : "Waiting for our team to check"}</span>
                    <span className="flex items-center gap-1.5"><Eye size={16} /> {viewsOf(s, l.id)} views</span>
                  </p>
                  {l.review === "declined" && <p className="mt-2 text-[15px]">Our team said: {l.reviewNote}</p>}
                </div>
                <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch lg:flex-row">
                  <button className="btn btn-sm btn-line flex-1" onClick={() => attempt(() => setListingStatus(l.id, tab === "active" ? "sold" : "active"), tab === "active" ? `${l.title} marked as ${l.purpose === "rent" ? "rented" : "sold"}` : `${l.title} is active again`)}>
                    {tab === "active" ? `Mark ${l.purpose === "rent" ? "rented" : "sold"}` : "List again"}
                  </button>
                  <Link className="btn btn-sm btn-line flex-1" to={`/agent/listings/${l.id}/edit`}><Pencil size={16} /> Edit</Link>
                  <button className="btn btn-sm btn-line text-bad" aria-label={`Delete ${l.title}`} onClick={() => setBin(l)}><Trash2 size={17} /></button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="panel">
          <Empty icon={House} title={tab === "active" ? "No active listings" : "Nothing sold or rented yet"} text={tab === "active" ? "Add your first property. Photos and a clear location get the most interest." : "When you close a deal, mark the listing and it moves here."}>
            {tab === "active" && <Link to="/agent/listings/new" className="btn btn-brand">Add property</Link>}
          </Empty>
        </div>
      )}
      <Modal open={!!bin} onClose={() => setBin(null)} title="Delete this listing?">
        <p className="mb-6 text-muted">{bin?.title} and its photos will be removed for good.</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-bad flex-1" onClick={async () => (await attempt(() => deleteListing(bin.id), "Listing deleted")) && setBin(null)}>Delete listing</button>
          <button className="btn btn-line flex-1" onClick={() => setBin(null)}>Keep it</button>
        </div>
      </Modal>
    </>
  );
}
