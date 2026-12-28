import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, House, ImagePlus, X } from "lucide-react";
import { FormError } from "@/components/AuthShell";
import PageHead from "@/components/PageHead";
import { Empty, Field, Photo } from "@/components/ui";
import { toast } from "@/components/toast";
import { atLimit, isTeam, saveListing, useAgent } from "@/lib/store";
import { uploadImage } from "@/lib/media";
import { naira, youtubeId } from "@/lib/format";
import { useForm } from "@/lib/useForm";
import { KINDS, PLANS } from "@/data/site";

const MAX_PHOTOS = 6;
const BLANK = { kind: "house", purpose: "sale", title: "", price: "", buildingCost: "", location: "", bedrooms: "", bathrooms: "", size: "", lots: "", amenities: "", institutions: "", description: "", images: [], video: "" };

function Editor({ listing }) {
  const go = useNavigate();
  const [loading, setLoading] = useState(false);

  const num = (v) => Number(String(v).replace(/[^\d.]/g, ""));
  const whole = (v) => /^\d{1,3}$/.test(String(v)) && +v > 0;
  const f = useForm(
    { ...BLANK, ...listing },
    (v) => ({
      title: v.title.trim() ? "" : "Give the property a name",
      price: num(v.price) > 0 ? "" : "Enter the price in naira",
      location: v.location.trim() ? "" : "Enter the location",
      bedrooms: v.kind === "land" || whole(v.bedrooms) ? "" : "Enter a number",
      bathrooms: v.kind === "land" || v.bathrooms === "" || whole(v.bathrooms) ? "" : "Enter a number",
      lots: v.kind !== "land" || whole(v.lots) ? "" : "Enter a number",
      description: v.description.trim() ? "" : "Describe the property",
      video: !v.video.trim() || youtubeId(v.video) ? "" : "Paste a YouTube link",
      images: v.images.length ? "" : "Add at least one photo",
    }),
    async (v) => {
      const land = v.kind === "land";
      const saved = await saveListing(
        {
          kind: v.kind,
          purpose: v.purpose,
          title: v.title.trim(),
          price: num(v.price),
          buildingCost: land || !v.buildingCost ? "" : num(v.buildingCost),
          location: v.location.trim(),
          bedrooms: land ? "" : +v.bedrooms,
          bathrooms: land || !v.bathrooms ? "" : +v.bathrooms,
          lots: land ? +v.lots : "",
          size: v.size.trim(),
          amenities: v.amenities.trim(),
          institutions: v.institutions.trim(),
          description: v.description.trim(),
          images: v.images,
          video: youtubeId(v.video) ? `https://youtu.be/${youtubeId(v.video)}` : "",
        },
        listing?.id
      );
      toast(saved.verified ? "Saved and public" : "Saved. Our team will check it before it goes public.");
      go(`/property/${saved.id}`, { viewTransition: true });
    }
  );
  const v = f.values;

  const addPhotos = async (files) => {
    const pick = [...files].filter((x) => x.type.startsWith("image/")).slice(0, MAX_PHOTOS - v.images.length);
    if (!pick.length) return;
    setLoading(true);
    try {
      const refs = [];
      for (const file of pick) {
        refs.push(await uploadImage(file));
        f.setValue("images", [...v.images, ...refs]);
      }
    } catch (e) {
      toast(e.message, "bad");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form noValidate onSubmit={f.onSubmit} className="grid items-start gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="panel grid gap-5 p-5 sm:p-7">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          {[["kind", "Type", KINDS], ["purpose", "Listed for", { sale: "Sale", rent: "Rent" }]].map(([k, label, opts]) => (
            <fieldset key={k}>
              <legend className="mb-1.5 text-sm font-medium">{label}</legend>
              <div className="flex flex-wrap gap-2">{Object.entries(opts).map(([o, t]) => <button key={o} type="button" className="chip" aria-pressed={v[k] === o} onClick={() => f.setValue(k, o)}>{t}</button>)}</div>
            </fieldset>
          ))}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field className="sm:col-span-2" label="Name of property" placeholder={v.kind === "land" ? "3 Plots of Land" : "4-Bedroom Duplex"} {...f.bind("title")} />
          <Field className="sm:col-span-2" label="Location" placeholder="Street or landmark, state" {...f.bind("location")} />
          <Field label={v.purpose === "rent" ? "Rent per year (₦)" : "Price (₦)"} inputMode="numeric" hint={num(v.price) ? naira(num(v.price)) : ""} {...f.bind("price")} />
          {v.kind === "land" ? (
            <Field label="Number of plots" inputMode="numeric" {...f.bind("lots")} />
          ) : (
            <>
              <Field label="Building cost (₦, optional)" inputMode="numeric" {...f.bind("buildingCost")} />
              <Field label="Bedrooms" inputMode="numeric" {...f.bind("bedrooms")} />
              <Field label="Bathrooms (optional)" inputMode="numeric" {...f.bind("bathrooms")} />
            </>
          )}
          <Field label="Size (optional)" placeholder="1,200 sqft" {...f.bind("size")} />
          <Field label="Amenities (optional)" placeholder="Water, security, parking" {...f.bind("amenities")} />
          <Field className="sm:col-span-2" label="Institutions nearby (optional)" placeholder="Schools, hospitals, markets" {...f.bind("institutions")} />
          <Field className="sm:col-span-2" as="textarea" rows="5" label="Description" {...f.bind("description")} />
        </div>
      </div>
      <div className="grid gap-5">
        <section className="panel p-5 sm:p-7">
          <h2 className="text-xl">Photos</h2>
          <p className="mt-1 mb-4 text-[15px] text-muted">Up to {MAX_PHOTOS}. The first is the cover.</p>
          <div className="grid grid-cols-2 gap-3" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addPhotos(e.dataTransfer.files); }}>
            <AnimatePresence mode="popLayout">
              {v.images.map((r, i) => (
                <motion.div key={r} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="relative aspect-square overflow-hidden rounded-xl">
                  <Photo src={r} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                  <button type="button" onClick={() => f.setValue("images", v.images.filter((x) => x !== r))} aria-label={`Remove photo ${i + 1}`} className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-white hover:bg-sun"><X size={18} /></button>
                  {i > 0 && <button type="button" onClick={() => f.setValue("images", [r, ...v.images.filter((x) => x !== r)])} className="absolute inset-x-1.5 bottom-1.5 min-h-9 rounded-full bg-white text-[13px] font-medium hover:bg-sun">Make cover</button>}
                </motion.div>
              ))}
            </AnimatePresence>
            {v.images.length < MAX_PHOTOS && (
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-muted p-2 text-center text-[15px] font-medium transition-colors focus-within:ring-3 focus-within:ring-brand/30 hover:border-brand hover:bg-wash">
                <ImagePlus className="text-brand" /> {loading ? "Adding…" : "Add photos"}
                <input name="images" type="file" accept="image/*" multiple className="sr-only" disabled={loading} onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
              </label>
            )}
          </div>
          {f.errors.images && <p className="mt-2 text-[13px] text-bad">{f.errors.images}</p>}
        </section>
        <section className="panel p-5 sm:p-7">
          <h2 className="mb-4 text-xl">Video</h2>
          <Field label="YouTube link (optional)" type="url" placeholder="https://youtu.be/…" {...f.bind("video")} />
        </section>
        <FormError>{f.failure}</FormError>
        <button className="btn btn-brand" disabled={f.busy || loading}>{f.busy ? "Saving…" : listing ? "Save changes" : "Send for checking"}</button>
      </div>
    </form>
  );
}

export default function ListingEditor() {
  const { id } = useParams();
  const { user, listings } = useAgent();
  const listing = id && listings.find((l) => l.id === id);
  // Checked once on arrival, so publishing the last allowed listing doesn't flash the limit notice.
  const [full] = useState(() => !id && atLimit(user));
  if (id && !listing) return <Empty icon={House} title="Listing not found" text="It may have been deleted."><Link to="/agent/listings" className="btn btn-brand">Back to listings</Link></Empty>;
  return (
    <>
      <Link to="/agent/listings" className="mb-3 inline-flex min-h-11 items-center gap-2 font-medium text-muted hover:text-ink"><ArrowLeft size={18} /> My listings</Link>
      <PageHead title={listing ? "Edit property" : "Add a property"} text={listing?.verified && !isTeam(user) ? "You can change the price freely. Other changes take the listing offline until our team has checked it again." : ""} />
      {full ? (
        <div className="panel">
          <Empty icon={House} title={`You've used all ${PLANS[user.plan].limit} listings`} text="Move to a bigger plan, or mark a listing as sold to free up a place.">
            <Link to="/plans" className="btn btn-brand">See plans</Link>
          </Empty>
        </div>
      ) : (
        <Editor key={id || "new"} listing={listing} />
      )}
    </>
  );
}
