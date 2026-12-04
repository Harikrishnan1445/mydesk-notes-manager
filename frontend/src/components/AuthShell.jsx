import { SquarePen } from "lucide-react";

// Shared two-column layout used by Login and Register (matches the Figma).
export default function AuthShell({ children }) {
  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="brand">
          <span className="brand-logo"><SquarePen size={14} /></span>
          MyDesk
        </div>
        <div className="auth-form-wrap">{children}</div>
        <p className="auth-foot">© 2026 MyDesk. A personal workspace for your notes.</p>
      </div>

      <div className="auth-right">
        <div className="auth-right-inner">
          <h2>A quiet place for your notes and your account.</h2>
          <p className="muted">
            Capture ideas, keep track of tasks and manage your profile — all from one simple workspace.
          </p>
          <div className="showcase showcase-1">
            <strong>Q4 product roadmap review</strong>
            <p>Prioritize the onboarding revamp and usage-based billing. Confirm owners with Priya before Monday's planning sync and move the analytics export to Q1.</p>
          </div>
          <div className="showcase showcase-2">
            <strong>Interview prep — Frontend role</strong>
            <p>Revise React reconciliation, useEffect cleanup and controlled vs. uncontrolled inputs. Practice the system design question on rate limiting out loud.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
