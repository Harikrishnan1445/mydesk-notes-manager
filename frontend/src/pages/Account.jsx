import { Calendar, Camera, FileText, KeyRound, Pencil, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import AvatarCropper from "../components/AvatarCropper";
import Avatar from "../components/Avatar";
import PasswordInput from "../components/PasswordInput";
import { formatDate, parseDate } from "../utils";

const MAX_PICK_BYTES = 8 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function Account() {
  const { user, setUser } = useAuth();
  const [acc, setAcc] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("profile"); // "profile" | "password"
  const [editing, setEditing] = useState(false);
  const [cropFile, setCropFile] = useState(null);
  const [toast, setToast] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    api("/api/account").then(setAcc).catch((e) => setError(e.message));
  }, []);

  function flash(text, type = "success") {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  // keep the sidebar / top bar in sync with the saved profile
  function applyAccount(data) {
    setAcc(data);
    setUser((u) => ({ ...u, full_name: data.full_name, email: data.email, avatar_url: data.avatar_url }));
  }

  function pickFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allows choosing the same file again
    if (!file) return;
    if (!ALLOWED.includes(file.type)) return flash("Please choose a JPG, PNG or WEBP image.", "error");
    if (file.size > MAX_PICK_BYTES) return flash("Please choose an image under 8 MB.", "error");
    setCropFile(file);
  }

  async function saveAvatar(blob) {
    const formData = new FormData();
    formData.append("file", blob, "avatar.jpg");
    const data = await api("/api/account/avatar", { method: "POST", formData });
    applyAccount(data);
    setCropFile(null);
    flash("Profile photo updated");
  }

  if (error) return <div className="alert-error">{error}</div>;
  if (!acc) return <p className="muted">Loading…</p>;

  const memberSince = parseDate(acc.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-title">My Account</h2>
          <p className="muted">Manage your profile details and password.</p>
        </div>
      </div>

      <div className="account-grid">
        <div className="stack">
          <section className="card profile-card">
            <div className="avatar-wrap">
              <Avatar user={acc} size={64} />
              <button className="camera-btn" onClick={() => fileRef.current?.click()} aria-label="Change profile photo">
                <Camera size={12} />
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickFile} />
            </div>
            <h3>{acc.full_name}</h3>
            <p className="muted small">{acc.email}</p>
            <div className="profile-meta">
              <p><Calendar size={13} /> Member since {memberSince}</p>
              {user.role !== "admin" && (
                <p><FileText size={13} /> {acc.notes_count} {acc.notes_count === 1 ? "note" : "notes"} saved</p>
              )}
            </div>
          </section>

          <section className="card tabs-card">
            <button className={"tab-btn" + (tab === "profile" ? " active" : "")}
              onClick={() => { setTab("profile"); setEditing(false); }}>
              <User size={14} /> Profile
            </button>
            <button className={"tab-btn" + (tab === "password" ? " active" : "")}
              onClick={() => { setTab("password"); setEditing(false); }}>
              <KeyRound size={14} /> Change password
            </button>
          </section>
        </div>

        <div>
          {tab === "profile" && !editing && (
            <section className="card">
              <div className="card-head">
                <div>
                  <h3>Profile information</h3>
                  <p className="muted small">Your name and email are used across your workspace.</p>
                </div>
                <button className="btn btn-sm" onClick={() => setEditing(true)}><Pencil size={12} /> Edit profile</button>
              </div>
              <dl className="info-list">
                <div className="info-row"><dt>Full name</dt><dd>{acc.full_name}</dd></div>
                <div className="info-row"><dt>Email address</dt><dd>{acc.email}</dd></div>
                <div className="info-row"><dt>Account created</dt><dd>{formatDate(acc.created_at)}</dd></div>
              </dl>
            </section>
          )}

          {tab === "profile" && editing && (
            <ProfileForm
              acc={acc}
              onCancel={() => setEditing(false)}
              onSaved={(data) => { applyAccount(data); setEditing(false); flash("Profile updated"); }}
            />
          )}

          {tab === "password" && <PasswordForm onDone={() => flash("Password updated")} />}
        </div>
      </div>

      {cropFile && <AvatarCropper file={cropFile} onClose={() => setCropFile(null)} onSave={saveAvatar} />}
      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </>
  );
}

function ProfileForm({ acc, onCancel, onSaved }) {
  const [name, setName] = useState(acc.full_name);
  const [email, setEmail] = useState(acc.email);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Please enter a valid email address.");
    setBusy(true);
    setError("");
    try {
      const data = await api("/api/account", {
        method: "PUT",
        body: { full_name: name.trim(), email: email.trim() },
      });
      onSaved(data);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="card-head">
        <div>
          <h3>Profile information</h3>
          <p className="muted small">Your name and email are used across your workspace.</p>
        </div>
      </div>
      <div className="card-body">
        {error && <div className="alert-error" role="alert">{error}</div>}
        <div className="form-two">
          <div>
            <label className="label" htmlFor="acc-name">Full name</label>
            <input id="acc-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="acc-email">Email address</label>
            <input id="acc-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <div className="form-two">
          <div>
            <label className="label" htmlFor="acc-created">Account created</label>
            <input id="acc-created" className="input" value={formatDate(acc.created_at)} disabled readOnly />
            <p className="hint">This can't be changed.</p>
          </div>
        </div>
      </div>
      <div className="card-foot">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}

function PasswordForm({ onDone }) {
  const empty = { current_password: "", new_password: "", confirm_new_password: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  function validate() {
    if (!form.current_password) return "Enter your current password.";
    if (form.new_password.length < 8) return "New password must be at least 8 characters.";
    if (!/\d/.test(form.new_password)) return "New password must include at least one number.";
    if (form.new_password !== form.confirm_new_password) return "Passwords do not match.";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      await api("/api/account/password", { method: "POST", body: form });
      setForm(empty);
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <div className="card-head">
        <div>
          <h3>Change password</h3>
          <p className="muted small">Use at least 8 characters, including a number. You'll stay logged in on this device.</p>
        </div>
      </div>
      <div className="card-body">
        {error && <div className="alert-error" role="alert">{error}</div>}
        <label className="label" htmlFor="cur-pw">Current password</label>
        <PasswordInput id="cur-pw" value={form.current_password} onChange={set("current_password")} autoComplete="current-password" />
        <label className="label" htmlFor="new-pw">New password</label>
        <PasswordInput id="new-pw" value={form.new_password} onChange={set("new_password")} autoComplete="new-password" />
        <label className="label" htmlFor="conf-pw">Confirm new password</label>
        <PasswordInput id="conf-pw" value={form.confirm_new_password} onChange={set("confirm_new_password")} autoComplete="new-password" />
      </div>
      <div className="card-foot">
        <button className="btn btn-primary" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
      </div>
    </form>
  );
}
