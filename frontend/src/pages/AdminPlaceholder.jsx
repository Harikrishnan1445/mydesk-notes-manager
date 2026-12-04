import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

// STEP 4 (coming next): the real admin panel.
export default function AdminPlaceholder() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="center-screen" style={{ flexDirection: "column", gap: 12 }}>
      <h2>Admin panel</h2>
      <p className="muted">Built in a later step. Admin login works.</p>
      <button className="btn" onClick={() => { logout(); navigate("/login"); }}>Logout</button>
    </div>
  );
}
