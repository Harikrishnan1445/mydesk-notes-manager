import { ArrowRight, Clock, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../auth";
import { greeting, relativeTime, todayLine } from "../utils";

export default function Dashboard() {
  const { user } = useAuth();
  const { stats } = useOutletContext();
  const navigate = useNavigate();
  const [recent, setRecent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/api/notes?sort=newest&page_size=5")
      .then((d) => setRecent(d.items))
      .catch((e) => setError(e.message));
  }, []);

  const firstName = user.full_name.split(" ")[0];
  const isEmpty = stats && stats.total === 0;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{todayLine()}</p>
          <h2 className="page-title">{greeting()}, {firstName}</h2>
          <p className="muted">Here's what you've been working on lately.</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/notes?new=1")}>
          <Plus size={14} /> Create new note
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h3>Recent notes</h3>
              <p className="muted small">Your latest 5 notes, newest first</p>
            </div>
            {!isEmpty && <Link to="/notes" className="link small">View all</Link>}
          </div>

          {recent === null || stats === null ? (
            <div className="empty"><p className="muted">Loading…</p></div>
          ) : recent.length === 0 ? (
            <div className="empty">
              <span className="empty-icon"><FileText size={18} /></span>
              <h4>No notes yet</h4>
              <p className="muted small">
                Your recent notes will show up here. Start with a quick idea, a to-do or something you want to remember.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => navigate("/notes?new=1")}>
                <Plus size={13} /> Create your first note
              </button>
            </div>
          ) : (
            <ul className="note-rows">
              {recent.map((n) => (
                <li key={n.id} className="note-row">
                  <div className="note-row-top">
                    <strong>{n.title}</strong>
                    <span className="muted small">{relativeTime(n.created_at)}</span>
                    <button className="icon-btn" aria-label="Edit note" onClick={() => navigate(`/notes?edit=${n.id}`)}>
                      <Pencil size={14} />
                    </button>
                    <button className="icon-btn" aria-label="Delete note" onClick={() => navigate(`/notes?delete=${n.id}`)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="note-snippet">{n.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="stack">
          <section className="card stat">
            <div className="stat-top">
              <span className="muted small">Total notes</span>
              <span className="stat-icon"><FileText size={15} /></span>
            </div>
            <div className="stat-value">{stats ? stats.total : "–"}</div>
            <p className="muted small">Saved in your workspace</p>
            <Link to="/notes" className="link small">View all notes <ArrowRight size={12} /></Link>
          </section>

          <section className="card stat">
            <div className="stat-top">
              <span className="muted small">Recently created</span>
              <span className="stat-icon green"><Clock size={15} /></span>
            </div>
            <div className="stat-value">{stats ? stats.last_7_days : "–"}</div>
            <p className="muted small">In the last 7 days</p>
            <p className="muted small latest">
              {stats && stats.latest_title
                ? <>Latest: {stats.latest_title} · {relativeTime(stats.latest_created_at)}</>
                : "No notes yet"}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
