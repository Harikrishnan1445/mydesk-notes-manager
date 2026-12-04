import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../auth";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setBusy(true);
    try {
      const user = await login(email.trim(), password, remember);
      navigate(user.role === "admin" ? "/admin" : "/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <h1 className="auth-title">Welcome back</h1>
      <p className="muted">Log in to pick up where you left off.</p>

      <form onSubmit={submit} noValidate>
        {error && <div className="alert-error" role="alert">{error}</div>}

        <label className="label" htmlFor="email">Email address</label>
        <input id="email" className="input" type="email" placeholder="you@company.com"
          value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />

        <div className="label-row">
          <label className="label" htmlFor="password">Password</label>
          <Link to="/forgot-password" className="link small">Forgot password?</Link>
        </div>
        <PasswordInput id="password" value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password" autoComplete="current-password" />

        <label className="check">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me for 30 days
        </label>

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>

      <p className="auth-switch">Don't have an account? <Link to="/register" className="link">Create an account</Link></p>
    </AuthShell>
  );
}
