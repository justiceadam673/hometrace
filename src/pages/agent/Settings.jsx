import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Camera } from "lucide-react";
import { FormError } from "@/components/AuthShell";
import Avatar from "@/components/Avatar";
import PageHead from "@/components/PageHead";
import PlanCards from "@/components/PlanCards";
import { attempt, toast } from "@/components/toast";
import { Field, Modal, Toggle } from "@/components/ui";
import { changePassword, choosePlan, deleteAccount, updateUser, useUser } from "@/lib/store";
import { uploadImage } from "@/lib/media";
import { isEmail, isPhone, passwordIssue } from "@/lib/format";
import { useForm } from "@/lib/useForm";
import { PLANS } from "@/data/site";

const TABS = { personal: "Personal info", notifications: "Notifications", security: "Security", subscription: "Subscription" };

function Personal({ user }) {
  const f = useForm(
    { fullName: user.fullName, email: user.email, phone: user.phone, gender: user.gender },
    (v) => ({
      fullName: v.fullName.trim() ? "" : "Enter your full name",
      email: isEmail(v.email.trim()) ? "" : "Enter a valid email address",
      phone: !v.phone || isPhone(v.phone) ? "" : "Enter a valid phone number",
    }),
    async (v) => {
      await updateUser({ ...v, fullName: v.fullName.trim(), phone: v.phone.trim() });
      toast("Profile saved");
    }
  );
  const photo = async (file) => {
    if (!file) return;
    try {
      await updateUser({ avatar: await uploadImage(file, 320, 40_000) });
      toast("Photo updated");
    } catch (e) {
      toast(e.message, "bad");
    }
  };
  return (
    <div className="panel p-5 sm:p-8">
      <div className="mb-8 flex items-center gap-5">
        <Avatar user={user} className="size-22" />
        <label className="btn btn-sm btn-line cursor-pointer focus-within:ring-3 focus-within:ring-brand/30"><Camera size={17} /> Change photo<input type="file" accept="image/*" className="sr-only" onChange={(e) => photo(e.target.files[0])} /></label>
      </div>
      <form noValidate onSubmit={f.onSubmit} className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" autoComplete="name" {...f.bind("fullName")} />
        <Field label="Email" type="email" autoComplete="email" disabled={user.demo} {...f.bind("email")} />
        <Field label="Phone number" type="tel" autoComplete="tel" {...f.bind("phone")} />
        <Field label="Gender" as="select" {...f.bind("gender")}>
          <option value="">Prefer not to say</option><option>Female</option><option>Male</option>
        </Field>
        <div className="sm:col-span-2"><FormError>{f.failure}</FormError><button className="btn btn-brand mt-2" disabled={f.busy}>Save changes</button></div>
      </form>
    </div>
  );
}

function Notifications({ user }) {
  const rows = [
    ["newListing", "New listing alert", "See new properties from other agents in your activity as soon as they are added."],
    ["priceDrop", "Price drop alert", "Know when a home you saved gets cheaper, so you can act before it's gone."],
  ];
  return (
    <div className="panel px-5 sm:px-8">
      {rows.map(([k, t, d]) => (
        <div key={k} className="flex items-center justify-between gap-6 border-t border-line py-6 first:border-0">
          <div><h2 className="text-lg">{t}</h2><p className="mt-1 max-w-xl text-muted">{d}</p></div>
          <Toggle on={user.prefs[k]} label={t} onChange={(v) => attempt(() => updateUser({ prefs: { ...user.prefs, [k]: v } }))} />
        </div>
      ))}
    </div>
  );
}

function Security({ user }) {
  const go = useNavigate();
  const [sure, setSure] = useState(false);
  const blank = { current: "", password: "", confirm: "" };
  const f = useForm(
    blank,
    (v) => ({ current: v.current ? "" : "Enter your current password", password: passwordIssue(v.password), confirm: v.confirm === v.password ? "" : "The passwords don't match" }),
    async (v) => {
      await changePassword(v.current, v.password);
      f.setValues(blank);
      toast("Password changed");
    }
  );
  const gone = useForm(
    { password: "" },
    (v) => ({ password: v.password ? "" : "Enter your password" }),
    async (v) => {
      await deleteAccount(v.password);
      toast("Your account was deleted");
      go("/");
    }
  );
  return (
    <div className="grid gap-5">
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-8">
        <div>
          <h2 className="text-xl">Agent verification</h2>
          <p className="mt-1 text-muted">{{ none: "Not started.", pending: `Waiting for review. NIN ending ${user.verification.nin}.`, approved: "Your account is verified." }[user.verification.status]}</p>
        </div>
        {user.verification.status !== "approved" && <Link to="/verification" className="btn btn-sm btn-line">{user.verification.status === "none" ? "Start" : "Update details"}</Link>}
      </div>
      <div className="panel p-5 sm:p-8">
        <h2 className="text-xl">Change password</h2>
        {user.demo ? (
          <p className="mt-1 text-muted">The demo account's password can't be changed.</p>
        ) : (
          <form noValidate onSubmit={f.onSubmit} className="mt-5 grid max-w-md gap-4">
            <input type="text" autoComplete="username" value={user.email} readOnly hidden />
            <FormError>{f.failure}</FormError>
            <Field label="Current password" type="password" autoComplete="current-password" {...f.bind("current")} />
            <Field label="New password" type="password" autoComplete="new-password" hint="8 characters or more, with an uppercase letter and a number" {...f.bind("password")} />
            <Field label="Confirm new password" type="password" autoComplete="new-password" {...f.bind("confirm")} />
            <button className="btn btn-brand justify-self-start" disabled={f.busy}>Change password</button>
          </form>
        )}
      </div>
      {!user.demo && (
        <div className="panel p-5 sm:p-8">
          <h2 className="text-xl">Delete account</h2>
          <p className="mt-1 mb-5 text-muted">Removes your profile, listings, photos and orders.</p>
          <button className="btn btn-line text-bad" onClick={() => setSure(true)}>Delete my account</button>
        </div>
      )}
      <Modal open={sure} onClose={() => setSure(false)} title="Delete your account?">
        <form noValidate onSubmit={gone.onSubmit} className="grid gap-4">
          <p className="text-muted">Everything you added is removed for good.</p>
          <FormError>{gone.failure}</FormError>
          <Field label="Your password" type="password" autoComplete="current-password" {...gone.bind("password")} />
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-bad flex-1" disabled={gone.busy}>Yes, delete</button>
            <button type="button" className="btn btn-line flex-1" onClick={() => setSure(false)}>Cancel</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function Settings() {
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const tab = TABS[params.get("tab")] ? params.get("tab") : "personal";
  return (
    <>
      <PageHead title="Settings" />
      <div role="tablist" aria-label="Settings" className="mb-6 flex gap-1 overflow-x-auto border-b border-line [scrollbar-width:none]">
        {Object.entries(TABS).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setParams({ tab: k }, { replace: true, preventScrollReset: true })} className={`relative min-h-12 shrink-0 px-4 font-medium ${tab === k ? "text-brand" : "text-muted hover:text-ink"}`}>
            {t}
            {tab === k && <motion.span layoutId="settings-tab" className="absolute inset-x-0 bottom-0 h-0.5 bg-brand" />}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={tab} role="tabpanel" aria-label={TABS[tab]} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
          {tab === "personal" && <Personal key={user.id} user={user} />}
          {tab === "notifications" && <Notifications user={user} />}
          {tab === "security" && <Security user={user} />}
          {tab === "subscription" && (
            <>
              <p className="mb-5 text-muted">Online payment isn't open yet, so paid plans are free to try for now.</p>
              <PlanCards current={user.plan} onPick={(p) => attempt(() => choosePlan(p), `You're on the ${PLANS[p].name} plan`)} />
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
