import { Clock, FileText, UserCheck, UserPlus, Users, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import Avatar from "../../components/Avatar";
import { formatDate } from "../../utils";

function dayLabel(iso) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short" }) + " " + d.getDate();
}

function BarChart({ data }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.notes, d.users]));
  const h = (v) => (v ? `${Math.max(4, (v / max) * 100)}%` : "2px");
  return (
    <div className="chart">
      {data.map((d) => (
        <div key={d.date} className="chart-col">
          <div className="chart-bars">
            <div className="bar bar-notes" style={{ height: h(d.notes) }} title={`${d.notes} notes`} />
            <div className="bar bar-users" style={{ height: h(d.users) }} title={`${d.users} new users`} />
          </div>
          <span className="chart-label">{dayLabel(d.date)}</span>
          <span className="chart-vals"><b className="c-blue">{d.notes}</b> · <b className="c-green">{d.users}</b></span>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/admin/stats").then(setS).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert-error">{error}</div>;
  if (!s) return <p className="muted">Loading…</p>;

  const cards = [
    { label: "Total users", value: s.total_users, icon: Users },
    { label: "Active users", value: s.active_users, icon: UserCheck, tone: "green" },
    { label: "Blocked users", value: s.blocked_users, icon: UserX, tone: "red" },
    { label: "Total notes", value: s.total_notes, icon: FileText },
    { label: "Notes created (7 days)", value: s.notes_last_7_days, icon: Clock, tone: "green" },
    { label: "New users (7 days)", value: s.users_last_7_days, icon: UserPlus },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-title">Overview</h2>
          <p className="muted">A summary of everything happening in MyDesk.</p>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <section key={label} className="card stat">
            <div className="stat-top">
              <span className="muted small">{label}</span>
              <span className={"stat-icon " + (tone || "")}><Icon size={15} /></span>
            </div>
            <div className="stat-value">{value}</div>
          </section>
        ))}
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <div className="card-head">
          <div>
            <h3>Last 7 days</h3>
            <p className="muted small">Notes created and new signups per day</p>
          </div>
          <div className="legend small muted">
            <span><i className="dot bar-notes" /> Notes</span>
            <span><i className="dot bar-users" /> New users</span>
          </div>
        </div>
        <div className="card-body"><BarChart data={s.daily} /></div>
      </section>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h3>Newest users</h3>
            <Link to="/admin/users" className="link small">View all</Link>
          </div>
          <ul className="simple-list">
            {s.recent_users.map((u) => (
              <li key={u.id}>
                <Avatar user={u} size={28} />
                <div className="grow">
                  <strong>{u.full_name}</strong>
                  <span className="muted small">{u.email}</span>
                </div>
                <span className="muted small">{formatDate(u.created_at)}</span>
              </li>
            ))}
            {s.recent_users.length === 0 && <li className="muted">No users yet.</li>}
          </ul>
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Latest notes</h3>
            <Link to="/admin/notes" className="link small">View all</Link>
          </div>
          <ul className="simple-list">
            {s.recent_notes.map((n) => (
              <li key={n.id}>
                <div className="grow">
                  <strong className="ellipsis">{n.title}</strong>
                  <span className="muted small">by {n.user_name}</span>
                </div>
                <span className="muted small">{formatDate(n.created_at)}</span>
              </li>
            ))}
            {s.recent_notes.length === 0 && <li className="muted">No notes yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
