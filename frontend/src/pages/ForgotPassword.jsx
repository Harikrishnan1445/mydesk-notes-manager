import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";

// The Figma has no screen for this, so it is a simple placeholder.
export default function ForgotPassword() {
  return (
    <AuthShell>
      <h1 className="auth-title">Forgot your password?</h1>
      <p className="muted">
        Password reset by email isn't available yet. Please contact support to reset your password.
      </p>
      <p className="auth-switch"><Link to="/login" className="link">Back to log in</Link></p>
    </AuthShell>
  );
}
