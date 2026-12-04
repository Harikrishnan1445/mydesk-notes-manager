import { Calendar, FileText, LayoutGrid, List, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { api } from "../api";
import DeleteModal from "../components/DeleteModal";
import NoteModal from "../components/NoteModal";
import { formatDate, relativeTime } from "../utils";

const PAGE_SIZE = 24;

export default function Notes() {
  const { stats, refreshStats } = useOutletContext();
  const [params, setParams] = useSearchParams();

  // The URL (?search=...) is the single source of truth for the search term,
  // so the top bar search and this page's search box always agree.
  const urlSearch = params.get("search") || "";
  const [q, setQ] = useState(urlSearch);
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState(() => localStorage.getItem("mydesk_view") || "grid");

  const [items, setItems] = useState(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // {type: "create"} | {type: "edit", note} | {type: "delete", note}
  const [toast, setToast] = useState(null);

  function flash(text, type = "success") {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  }

  function setUrlSearch(value) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set("search", value); else next.delete("search");
      return next;
    }, { replace: true });
  }

  // URL -> input box (when the top bar search changes the URL)
  useEffect(() => {
    setQ((prev) => (prev.trim() === urlSearch ? prev : urlSearch));
  }, [urlSearch]);

  // input box -> URL, after the user stops typing for 300 ms
  useEffect(() => {
    const t = setTimeout(() => {
      const v = q.trim();
      if (v !== urlSearch) setUrlSearch(v);
    }, 300);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async (pg = 1, append = false) => {
    try {
      const qs = new URLSearchParams({ sort, page: String(pg), page_size: String(PAGE_SIZE) });
      if (urlSearch) qs.set("search", urlSearch);
      const data = await api(`/api/notes?${qs}`);
      setItems((prev) => (append && prev ? [...prev, ...data.items] : data.items));
      setTotal(data.total);
      setPage(pg);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  }, [sort, urlSearch]);

  useEffect(() => { load(1); }, [load]);

  // Actions requested from other screens: /notes?new=1, ?edit=ID, ?delete=ID
  const newFlag = params.get("new");
  const editId = params.get("edit");
  const deleteId = params.get("delete");
  useEffect(() => {
    if (!newFlag && !editId && !deleteId) return;
    const clear = () =>
      setParams((prev) => {
        const next = new URLSearchParams(prev);
        ["new", "edit", "delete"].forEach((k) => next.delete(k));
        return next;
      }, { replace: true });

    if (newFlag) {
      setModal({ type: "create" });
      clear();
      return;
    }
    api(`/api/notes/${editId || deleteId}`)
      .then((note) => setModal({ type: editId ? "edit" : "delete", note }))
      .catch((e) => flash(e.message, "error"))
      .finally(clear);
  }, [newFlag, editId, deleteId]); // eslint-disable-line react-hooks/exhaustive-deps

  function changeView(v) {
    setView(v);
    localStorage.setItem("mydesk_view", v);
  }

  function afterChange(message) {
    setModal(null);
    flash(message);
    load(1);
    refreshStats();
  }

  const totalNotes = stats ? stats.total : 0;
  const workspaceEmpty = stats && stats.total === 0 && !urlSearch;
  const noResults = items && items.length === 0 && !!urlSearch;

  const actions = (n) => (
    <div className="note-actions">
      <button className="icon-btn" aria-label="Edit note" onClick={() => setModal({ type: "edit", note: n })}>
        <Pencil size={14} />
      </button>
      <button className="icon-btn" aria-label="Delete note" onClick={() => setModal({ type: "delete", note: n })}>
        <Trash2 size={14} />
      </button>
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-title">My Notes</h2>
          <p className="muted">{totalNotes} {totalNotes === 1 ? "note" : "notes"} in your workspace</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal({ type: "create" })}>
          <Plus size={14} /> Create new note
        </button>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <input
            className="input"
            placeholder="Search by title or description"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search notes"
          />
          {q && (
            <button className="clear-x" aria-label="Clear search" onClick={() => { setQ(""); setUrlSearch(""); }}>×</button>
          )}
        </div>
        <select className="input select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort notes">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title">Title A–Z</option>
        </select>
        <div className="view-toggle">
          <button className={view === "grid" ? "on" : ""} onClick={() => changeView("grid")} aria-label="Grid view">
            <LayoutGrid size={14} />
          </button>
          <button className={view === "list" ? "on" : ""} onClick={() => changeView("list")} aria-label="List view">
            <List size={14} />
          </button>
        </div>
      </div>

      {urlSearch && items && (
        <p className="muted small results-line">
          {total} {total === 1 ? "result" : "results"} for “{urlSearch}”
        </p>
      )}

      {error && <div className="alert-error">{error}</div>}

      {items === null && !error && <p className="muted">Loading…</p>}

      {workspaceEmpty && items && (
        <div className="card empty big">
          <span className="empty-icon"><FileText size={18} /></span>
          <h4>Your workspace is empty</h4>
          <p className="muted small">
            Notes you create will live here. Jot down a meeting takeaway, a reading list or tomorrow's to-dos.
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setModal({ type: "create" })}>
            <Plus size={13} /> Create new note
          </button>
        </div>
      )}

      {noResults && (
        <div className="card empty big">
          <span className="empty-icon"><Search size={18} /></span>
          <h4>No matching notes</h4>
          <p className="muted small">Nothing matches “{urlSearch}”. Try a different keyword or clear the search.</p>
          <button className="btn btn-sm" onClick={() => { setQ(""); setUrlSearch(""); }}>Clear search</button>
        </div>
      )}

      {items && items.length > 0 && view === "grid" && (
        <div className="notes-grid">
          {items.map((n) => (
            <article key={n.id} className="card note-card">
              <h3>{n.title}</h3>
              <p className="note-body clamp-3">{n.description}</p>
              <div className="note-card-foot">
                <span className="muted small date"><Calendar size={12} /> {formatDate(n.created_at)}</span>
                {actions(n)}
              </div>
            </article>
          ))}
        </div>
      )}

      {items && items.length > 0 && view === "list" && (
        <div className="card notes-list">
          {items.map((n) => (
            <div key={n.id} className="note-item">
              <div className="note-item-top">
                <strong>{n.title}</strong>
                <span className="muted small">{relativeTime(n.created_at)}</span>
                {actions(n)}
              </div>
              <p className="note-body clamp-2">{n.description}</p>
            </div>
          ))}
        </div>
      )}

      {items && items.length < total && (
        <div className="load-more">
          <button className="btn" onClick={() => load(page + 1, true)}>Load more</button>
        </div>
      )}

      {modal?.type === "create" && (
        <NoteModal onClose={() => setModal(null)} onSaved={() => afterChange("Note created")} />
      )}
      {modal?.type === "edit" && (
        <NoteModal note={modal.note} onClose={() => setModal(null)} onSaved={() => afterChange("Note updated")} />
      )}
      {modal?.type === "delete" && (
        <DeleteModal note={modal.note} onClose={() => setModal(null)} onDeleted={() => afterChange("Note deleted")} />
      )}

      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </>
  );
}
