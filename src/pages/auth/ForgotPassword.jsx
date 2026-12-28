import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell, { FormError } from "@/components/AuthShell";
import { Field } from "@/components/ui";
import { toast } from "@/components/toast";
import { hasAccount, resetPassword } from "@/lib/store";
import { isEmail, passwordIssue } from "@/lib/format";
import { useForm } from "@/lib/useForm";

export default function ForgotPassword() {
  const go = useNavigate();
  const [email, setEmail] = useState("");
  const find = useForm(
    { email: "" },
    (v) => ({ email: isEmail(v.email.trim()) ? "" : "Enter a valid email address" }),
    async (v) => {
      if (!hasAccount(v.email)) throw new Error("There is no account with that email on this device.");
      setEmail(v.email);
    }
  );
  const change = useForm(
    { password: "", confirm: "" },
    (v) => ({ password: passwordIssue(v.password), confirm: v.confirm === v.password ? "" : "The passwords don't match" }),
    async (v) => {
      await resetPassword(email, v.password);
      toast("Password changed. Sign in with your new one.");
      go("/signin", { replace: true, viewTransition: true });
    }
  );
  return (
    <AuthShell title="Reset your password" intro={email ? `Choose a new password for ${email.trim()}.` : "Your account is stored on this device, so you can reset it right here."}>
      {email ? (
        <form key="change" noValidate onSubmit={change.onSubmit} className="grid gap-4">
          <FormError>{change.failure}</FormError>
          <Field label="New password" type="password" autoComplete="new-password" hint="8 characters or more, with an uppercase letter and a number" {...change.bind("password")} />
          <Field label="Confirm new password" type="password" autoComplete="new-password" {...change.bind("confirm")} />
          <button className="btn btn-brand" disabled={change.busy}>Change password</button>
        </form>
      ) : (
        <form key="find" noValidate onSubmit={find.onSubmit} className="grid gap-4">
          <FormError>{find.failure}</FormError>
          <Field label="Email" type="email" autoComplete="email" {...find.bind("email")} />
          <button className="btn btn-brand" disabled={find.busy}>Continue</button>
        </form>
      )}
      <Link to="/signin" className="mt-7 block text-center text-brand underline underline-offset-4">Back to sign in</Link>
    </AuthShell>
  );
}
