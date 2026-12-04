import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../auth";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm_password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function validate() {
    if (form.full_name.trim().length < 2) return "Please enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Please enter a valid email address.";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    if (!/\d/.test(form.password)) return "Password must include at least one number.";
    if (form.password !== form.confirm_password) return "Passwords do not match.";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); return; }
    setError("");
    setBusy(true);
    try {
      await register({ ...form, full_name: form.full_name.trim(), email: form.email.trim() });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-title">Create your account</h1>
      <p className="muted">Set up your personal workspace in under a minute.</p>

      <form onSubmit={submit} noValidate>
        {error && <div className="alert-error" role="alert">{error}</div>}

        <label className="label" htmlFor="name">Full name</label>
        <input id="name" className="input" placeholder="Jordan Lee" value={form.full_name}
          onChange={set("full_name")} autoComplete="name" />

        <label className="label" htmlFor="email">Email address</label>
        <input id="email" className="input" type="email" placeholder="you@company.com" value={form.email}
          onChange={set("email")} autoComplete="email" />

        <label className="label" htmlFor="password">Password</label>
        <PasswordInput id="password" value={form.password} onChange={set("password")}
          placeholder="At least 8 characters" autoComplete="new-password" />
        <p className="hint">Use 8 or more characters, including a number.</p>

        <label className="label" htmlFor="confirm">Confirm password</label>
        <PasswordInput id="confirm" value={form.confirm_password} onChange={set("confirm_password")}
          placeholder="Re-enter your password" autoComplete="new-password" />

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="auth-switch">Already have an account? <Link to="/login" className="link">Log in</Link></p>
    </AuthShell>
  );
}
