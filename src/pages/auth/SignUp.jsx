import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import AuthShell, { FormError } from "@/components/AuthShell";
import { Field } from "@/components/ui";
import { signUp } from "@/lib/store";
import { isEmail, passwordIssue } from "@/lib/format";
import { useForm } from "@/lib/useForm";

export default function SignUp() {
  const go = useNavigate();
  const plan = useSearchParams()[0].get("plan");
  const f = useForm(
    { fullName: "", email: "", password: "", confirm: "" },
    (v) => ({
      fullName: v.fullName.trim() ? "" : "Enter your full name",
      email: isEmail(v.email.trim()) ? "" : "Enter a valid email address",
      password: passwordIssue(v.password),
      confirm: v.confirm === v.password ? "" : "The passwords don't match",
    }),
    async (v) => {
      await signUp(v);
      go(`/verification${plan ? `?plan=${plan}` : ""}`, { replace: true, viewTransition: true });
    }
  );
  const p = f.values.password;
  const score = [p.length >= 8, /[A-Z]/.test(p), /\d/.test(p), /[^\w\s]/.test(p) || p.length >= 14].filter(Boolean).length;
  return (
    <AuthShell title="Create your agent account" intro="It takes about a minute. Start free with 5 listings.">
      <form noValidate onSubmit={f.onSubmit} className="grid gap-4">
        <FormError>{f.failure}</FormError>
        <Field label="Full name" autoComplete="name" {...f.bind("fullName")} />
        <Field label="Email" type="email" autoComplete="email" {...f.bind("email")} />
        <div>
          <Field label="Password" type="password" autoComplete="new-password" hint="8 characters or more, with an uppercase letter and a number" {...f.bind("password")} />
          <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-wash">
            <motion.div className="h-full origin-left rounded-full" animate={{ scaleX: score / 4, backgroundColor: ["#b3261e", "#b3261e", "#935000", "#0a78e8", "#0b7a43"][score] }} initial={false} />
          </div>
        </div>
        <Field label="Confirm password" type="password" autoComplete="new-password" {...f.bind("confirm")} />
        <button className="btn btn-brand" disabled={f.busy}>{f.busy ? "Creating your account…" : "Create account"}</button>
      </form>
      <p className="mt-7 text-center text-muted">Already have an account? <Link to="/signin" className="font-medium text-brand underline underline-offset-4">Sign in</Link></p>
    </AuthShell>
  );
}
