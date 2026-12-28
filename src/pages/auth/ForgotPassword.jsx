import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail } from "lucide-react";
import AuthShell, { FormError } from "@/components/AuthShell";
import { Field } from "@/components/ui";
import { toast } from "@/components/toast";
import { resetPassword } from "@/lib/store";
import { passwordIssue } from "@/lib/format";
import { useForm } from "@/lib/useForm";
import { CONTACT } from "@/data/site";

export default function ForgotPassword() {
  const go = useNavigate();
  const token = useSearchParams()[0].get("token");
  const f = useForm(
    { password: "", confirm: "" },
    (v) => ({ password: passwordIssue(v.password), confirm: v.confirm === v.password ? "" : "The passwords don't match" }),
    async (v) => {
      await resetPassword(token, v.password);
      toast("Password changed. Sign in with your new one.");
      go("/signin", { replace: true, viewTransition: true });
    }
  );
  return (
    <AuthShell
      title={token ? "Choose a new password" : "Reset your password"}
      intro={token ? "" : "Email our team from the address on your account. We'll reply with a private link that works for 24 hours."}
    >
      {token ? (
        <form noValidate onSubmit={f.onSubmit} className="grid gap-4">
          <FormError>{f.failure}</FormError>
          <Field label="New password" type="password" autoComplete="new-password" hint="8 characters or more, with an uppercase letter and a number" {...f.bind("password")} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" {...f.bind("confirm")} />
          <button className="btn btn-brand" disabled={f.busy}>Change password</button>
        </form>
      ) : (
        <a className="btn btn-brand w-full" href={`mailto:${CONTACT.email}?subject=${encodeURIComponent("Reset my HomeTrace password")}&body=${encodeURIComponent("Please send me a link to reset the password for this email address.")}`}>
          <Mail size={18} /> Email our team
        </a>
      )}
      <Link to="/signin" className="mt-7 block text-center text-brand underline underline-offset-4">Back to sign in</Link>
    </AuthShell>
  );
}
