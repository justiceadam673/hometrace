import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Copy, ShieldCheck } from "lucide-react";
import { FormError } from "@/components/AuthShell";
import PageHead from "@/components/PageHead";
import { attempt, toast } from "@/components/toast";
import { Field, Modal, Photo } from "@/components/ui";
import { isTeam, resetLink, reviewAgent, reviewListing, useStore } from "@/lib/store";
import { ago, isEmail, priceLabel } from "@/lib/format";
import { useForm } from "@/lib/useForm";

function Decline({ listing, onDone }) {
  const f = useForm(
    { note: "" },
    (v) => ({ note: v.note.trim() ? "" : "Tell the agent what to change" }),
    async (v) => {
      await reviewListing(listing.id, false, v.note.trim());
      toast("Sent back to the agent");
      onDone();
    }
  );
  return (
    <form noValidate onSubmit={f.onSubmit} className="grid gap-4">
      <FormError>{f.failure}</FormError>
      <Field label="What should the agent change?" as="textarea" rows="3" maxLength={400} {...f.bind("note")} />
      <button className="btn btn-brand" disabled={f.busy}>Send back</button>
    </form>
  );
}

function ResetLink() {
  const [link, setLink] = useState("");
  const f = useForm(
    { email: "" },
    (v) => ({ email: isEmail(v.email.trim()) ? "" : "Enter a valid email address" }),
    async (v) => setLink(location.origin + (await resetLink(v.email)))
  );
  return (
    <section className="panel p-5 sm:p-7">
      <h2 className="text-xl">Password reset link</h2>
      <p className="mt-1 mb-4 max-w-2xl text-muted">Only make one when the agent wrote to you from the email on their account. The link works once, for 24 hours.</p>
      <form noValidate onSubmit={f.onSubmit} className="grid max-w-md gap-4">
        <FormError>{f.failure}</FormError>
        <Field label="Agent's email" type="email" autoComplete="off" {...f.bind("email")} />
        <button className="btn btn-line justify-self-start" disabled={f.busy}>Make a link</button>
      </form>
      {link && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-wash p-4">
          <code className="min-w-0 flex-1 text-sm break-all">{link}</code>
          <button className="btn btn-sm btn-brand" onClick={() => attempt(() => navigator.clipboard.writeText(link), "Link copied")}><Copy size={16} /> Copy</button>
        </div>
      )}
    </section>
  );
}

export default function Review() {
  const { user, listings, agents } = useStore();
  const [back, setBack] = useState(null);
  if (!isTeam(user)) return <Navigate to="/agent" replace />;
  const waiting = listings.filter((l) => l.review === "pending");
  return (
    <>
      <PageHead title="Review" text="Check listings and agents before buyers see them." />
      <div className="grid gap-5">
        <section className="panel p-5 sm:p-7">
          <h2 className="mb-2 text-xl">Listings to check</h2>
          {waiting.length === 0 && <p className="flex items-center gap-2 py-4 text-muted"><ShieldCheck size={20} /> Nothing is waiting.</p>}
          <ul>
            {waiting.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-4 border-t border-line py-4">
                <Photo src={l.images[0]} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1 basis-48">
                  <h3 className="text-lg"><Link className="text-brand underline underline-offset-4" to={`/property/${l.id}`}>{l.title}</Link></h3>
                  <p className="text-[15px] text-muted">{priceLabel(l)}, {l.location}. Listed by {l.agent}, {ago(l.createdAt).toLowerCase()}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-sm btn-brand" onClick={() => attempt(() => reviewListing(l.id, true), `${l.title} is now public`)}>Verify</button>
                  <button className="btn btn-sm btn-line" onClick={() => setBack(l)}>Send back</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel p-5 sm:p-7">
          <h2 className="mb-2 text-xl">Agents to verify</h2>
          {agents.length === 0 && <p className="flex items-center gap-2 py-4 text-muted"><ShieldCheck size={20} /> Nothing is waiting.</p>}
          <ul>
            {agents.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-4 border-t border-line py-4">
                <div className="min-w-0 flex-1 basis-60">
                  <h3 className="text-lg">{a.fullName}</h3>
                  <p className="text-[15px] break-words text-muted">{a.email}, {a.phone}. NIN ending {a.verification.nin}. Certificate: {a.verification.documentName}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-sm btn-brand" onClick={() => attempt(() => reviewAgent(a.id, true), `${a.fullName} is verified`)}>Verify</button>
                  <button className="btn btn-sm btn-line" onClick={() => attempt(() => reviewAgent(a.id, false), "Declined")}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <ResetLink />
      </div>
      <Modal open={!!back} onClose={() => setBack(null)} title="Send this listing back"><Decline listing={back} onDone={() => setBack(null)} /></Modal>
    </>
  );
}
