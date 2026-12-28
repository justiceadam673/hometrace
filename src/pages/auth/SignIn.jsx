import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthShell, { FormError } from "@/components/AuthShell";
import { Field } from "@/components/ui";
import { attempt } from "@/components/toast";
import { signIn, signInDemo } from "@/lib/store";
import { isEmail } from "@/lib/format";
import { useForm } from "@/lib/useForm";

export default function SignIn() {
  const go = useNavigate();
  const { state } = useLocation();
  const enter = () => go(state?.from || "/agent", { replace: true, viewTransition: true });
  const f = useForm(
    { email: "", password: "" },
    (v) => ({ email: isEmail(v.email.trim()) ? "" : "Enter a valid email address", password: v.password ? "" : "Enter your password" }),
    async (v) => {
      await signIn(v.email, v.password);
      enter();
    }
  );
  return (
    <AuthShell title="Agent sign in" intro="Manage your listings and viewing requests.">
      <form noValidate onSubmit={f.onSubmit} className="grid gap-4">
        <FormError>{f.failure}</FormError>
        <Field label="Email" type="email" autoComplete="email" {...f.bind("email")} />
        <Field label="Password" type="password" autoComplete="current-password" {...f.bind("password")} />
        <Link to="/forgot-password" className="justify-self-end py-1 text-[15px] text-brand underline underline-offset-4">Forgot password?</Link>
        <button className="btn btn-brand" disabled={f.busy}>{f.busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <button onClick={async () => (await attempt(signInDemo)) && enter()} className="btn btn-line mt-3 w-full">Try the demo account</button>
      <p className="mt-7 text-center text-muted">New to HomeTrace? <Link to="/signup" className="font-medium text-brand underline underline-offset-4">Create an account</Link></p>
    </AuthShell>
  );
}
