import { Search, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api";
import ConfirmModal from "../../components/ConfirmModal";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import { useDebounced, useToast } from "../../hooks";
import { formatDate } from "../../utils";

const PAGE_SIZE = 10;

export default function AdminNotes() {
  const [params, setParams] = useSearchParams();
  const userId = params.get("user");
  const [filterUser, setFilterUser] = useState(null);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // {type: "view" | "delete", note}
  const [toast, flash] = useToast();
  const debounced = useDebounced(search.trim());
  const reqId = useRef(0);

  // name shown in the "notes by ..." chip
  useEffect(() => {
    if (!userId) { setFilterUser(null); return; }
    api(`/api/admin/users/${userId}`).then(setFilterUser).catch(() => setFilterUser(null));
  }, [userId]);

  useEffect(() => { setPage(1); }, [debounced, sort, userId]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    try {
      const qs = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE), sort });
      if (debounced) qs.set("search", debounced);
      if (userId) qs.set("user_id", userId);
      const d = await api(`/api/admin/notes?${qs}`);
      if (id !== reqId.current) return;
      setData(d);
      setError("");
    } catch (e) {
      if (id === reqId.current) setError(e.message);
    }
  }, [page, debounced, sort, userId]);

  useEffect(() => { load(); }, [load]);

  async function removeNote(note) {
    await api(`/api/admin/notes/${note.id}`, { method: "DELETE" });
    setModal(null);
    flash("Note deleted");
    if (data && data.items.length === 1 && page > 1) setPage(page - 1);
    else load();
  }

  function clearUser() {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("user");
      return next;
    });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-title">Notes</h2>
          <p className="muted">{data ? `${data.total} ${data.total === 1 ? "note" : "notes"}` : "Loading…"}</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <input className="input" placeholder="Search title, description or author" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Search notes" />
        </div>
        {userId && (
          <span className="chip">
            Notes by {filterUser ? filterUser.full_name : `user #${userId}`}
            <button aria-label="Remove user filter" onClick={clearUser}><X size={12} /></button>
          </span>
        )}
        <select className="input select" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort notes">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card table-card">
        <table className="data">
          <thead>
            <tr><th>Note</th><th>Author</th><th>Created</th><th>Updated</th><th className="right">Actions</th></tr>
          </thead>
          <tbody>
            {data && data.items.map((n) => (
              <tr key={n.id}>
                <td className="note-cell">
                  <strong className="ellipsis">{n.title}</strong>
                  <span className="muted small ellipsis">{n.description || "—"}</span>
                </td>
                <td>
                  <div className="cell-user"><div><strong>{n.user_name}</strong><span className="muted small">{n.user_email}</span></div></div>
                </td>
                <td className="nowrap">{formatDate(n.created_at)}</td>
                <td className="nowrap">{formatDate(n.updated_at)}</td>
                <td className="actions">
                  <button className="btn btn-sm" onClick={() => setModal({ type: "view", note: n })}>View</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => setModal({ type: "delete", note: n })}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data && data.items.length === 0 && (
          <div className="empty">
            <span className="empty-icon"><Search size={18} /></span>
            <h4>No notes found</h4>
            <p className="muted small">Try a different search, or remove the user filter.</p>
          </div>
        )}
        {data && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />}
      </div>

      {modal?.type === "view" && (
        <Modal onClose={() => setModal(null)} labelledBy="view-note-title" width={560}>
          <div className="modal-head">
            <div>
              <h3 id="view-note-title">{modal.note.title}</h3>
              <p className="muted small">
                By {modal.note.user_name} ({modal.note.user_email}) · Created {formatDate(modal.note.created_at)} · Updated {formatDate(modal.note.updated_at)}
              </p>
            </div>
            <button type="button" className="icon-btn" onClick={() => setModal(null)} aria-label="Close"><X size={16} /></button>
          </div>
          <div className="modal-body">
            <p className="note-full">{modal.note.description || "No description."}</p>
          </div>
          <div className="modal-foot">
            <button className="btn" onClick={() => setModal(null)}>Close</button>
            <button className="btn btn-danger" onClick={() => setModal({ type: "delete", note: modal.note })}>Delete note</button>
          </div>
        </Modal>
      )}
      {modal?.type === "delete" && (
        <ConfirmModal
          danger
          title="Delete this note?"
          message={`"${modal.note.title}" by ${modal.note.user_name} will be permanently removed. This can't be undone.`}
          confirmLabel="Delete note"
          onClose={() => setModal(null)}
          onConfirm={() => removeNote(modal.note)}
        />
      )}

      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </>
  );
}
