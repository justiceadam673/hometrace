import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { FileUp } from "lucide-react";
import AuthShell, { FormError } from "@/components/AuthShell";
import { Field } from "@/components/ui";
import { attempt, toast } from "@/components/toast";
import ServerGate from "@/components/ServerGate";
import Splash from "@/components/Splash";
import { choosePlan, submitVerification, useUser } from "@/lib/store";
import { isPhone } from "@/lib/format";
import { useForm } from "@/lib/useForm";
import { CONTACT, PLANS } from "@/data/site";

function Form() {
  const user = useUser();
  const go = useNavigate();
  const plan = useSearchParams()[0].get("plan");
  const next = async () => {
    if (PLANS[plan]) {
      await attempt(() => choosePlan(plan));
      go("/agent", { replace: true, viewTransition: true });
    } else go(user.verification.sentAt ? "/agent" : "/plans", { replace: true, viewTransition: true });
  };
  const f = useForm(
    { phone: user?.phone || "", nin: "", file: null },
    (v) => ({
      phone: isPhone(v.phone) ? "" : "Enter a valid phone number",
      nin: /^\d{11}$/.test(v.nin.trim()) ? "" : "A NIN has 11 digits",
      file: !v.file ? "Choose your certificate" : v.file.size > 10e6 ? "Choose a file under 10 MB" : "",
    }),
    async (v) => {
      await submitVerification({ phone: v.phone.trim(), nin: v.nin.trim(), documentName: v.file.name });
      toast("Details saved. Email your certificate to finish.");
      await next();
    }
  );
  if (!user) return <Navigate to="/signin" replace state={{ from: "/verification" }} />;
  return (
    <AuthShell title="Get verified" intro="Verified agents earn trust faster. Our team checks these details against your certificate.">
      <form noValidate onSubmit={f.onSubmit} className="grid gap-4">
        <FormError>{f.failure}</FormError>
        <Field label="Phone number" type="tel" autoComplete="tel" placeholder="+234" {...f.bind("phone")} />
        <Field label="NIN" inputMode="numeric" maxLength={11} autoComplete="off" hint="We store only the last four digits" {...f.bind("nin")} />
        <div>
          <span className="mb-1.5 block text-sm font-medium">NIESV membership certificate</span>
          <label className="flex min-h-20 cursor-pointer items-center gap-4 rounded-xl border border-dashed border-muted px-5 transition-colors focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/15 hover:border-brand hover:bg-wash">
            <FileUp className="shrink-0 text-brand" />
            <span className="min-w-0 truncate text-[15px]">{f.values.file?.name || "Choose a PDF, Word file or photo"}</span>
            <input name="file" type="file" className="sr-only" accept=".pdf,.doc,.docx,image/*" onChange={(e) => f.setValue("file", e.target.files[0] || null)} />
          </label>
          {f.errors.file && <p className="mt-1.5 text-[13px] text-bad">{f.errors.file}</p>}
          <p className="mt-2 text-[13px] text-muted">After this step, email the certificate to {CONTACT.email} so our team can review it.</p>
        </div>
        <button className="btn btn-brand" disabled={f.busy}>Save and continue</button>
      </form>
      <button onClick={next} className="mt-4 min-h-11 w-full text-brand underline underline-offset-4">Do this later</button>
    </AuthShell>
  );
}

export default function Verification() {
  return (
    <ServerGate wait={<Splash />}>
      <Form />
    </ServerGate>
  );
}
