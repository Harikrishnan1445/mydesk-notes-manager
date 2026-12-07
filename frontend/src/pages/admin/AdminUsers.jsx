import { Ban, Search } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import Avatar from "../../components/Avatar";
import ConfirmModal from "../../components/ConfirmModal";
import Pagination from "../../components/Pagination";
import { useDebounced, useToast } from "../../hooks";
import { formatDate } from "../../utils";

const PAGE_SIZE = 10;

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // {type: "block" | "delete", user}
  const [toast, flash] = useToast();
  const debounced = useDebounced(search.trim());
  const reqId = useRef(0);

  useEffect(() => { setPage(1); }, [debounced, status]);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    try {
      const qs = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
      if (debounced) qs.set("search", debounced);
      if (status !== "all") qs.set("status", status);
      const d = await api(`/api/admin/users?${qs}`);
      if (id !== reqId.current) return; // a newer request replaced this one
      setData(d);
      setError("");
    } catch (e) {
      if (id === reqId.current) setError(e.message);
    }
  }, [page, debounced, status]);

  useEffect(() => { load(); }, [load]);

  function reloadAfterRemoval() {
    if (data && data.items.length === 1 && page > 1) setPage(page - 1);
    else load();
  }

  async function setActive(user, isActive) {
    await api(`/api/admin/users/${user.id}/status`, { method: "PATCH", body: { is_active: isActive } });
    flash(isActive ? `${user.full_name} was unblocked` : `${user.full_name} was blocked`);
    load();
  }

  async function removeUser(user) {
    await api(`/api/admin/users/${user.id}`, { method: "DELETE" });
    setModal(null);
    flash(`${user.full_name} was deleted`);
    reloadAfterRemoval();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h2 className="page-title">Users</h2>
          <p className="muted">{data ? `${data.total} ${data.total === 1 ? "user" : "users"}` : "Loading…"}</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="search-box">
          <input className="input" placeholder="Search by name or email" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Search users" />
        </div>
        <select className="input select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All users</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="card table-card">
        <table className="data">
          <thead>
            <tr><th>User</th><th>Role</th><th>Status</th><th>Notes</th><th>Joined</th><th className="right">Actions</th></tr>
          </thead>
          <tbody>
            {data && data.items.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="cell-user">
                    <Avatar user={u} size={30} />
                    <div><strong>{u.full_name}</strong><span className="muted small">{u.email}</span></div>
                  </div>
                </td>
                <td><span className={"pill " + (u.role === "admin" ? "blue" : "gray")}>{u.role}</span></td>
                <td><span className={"pill " + (u.is_active ? "green" : "red")}>{u.is_active ? "Active" : "Blocked"}</span></td>
                <td>{u.notes_count}</td>
                <td className="nowrap">{formatDate(u.created_at)}</td>
                <td className="actions">
                  <Link className="btn btn-sm" to={`/admin/notes?user=${u.id}`}>View notes</Link>
                  {u.role !== "admin" && (
                    <>
                      <button className="btn btn-sm"
                        onClick={() => (u.is_active ? setModal({ type: "block", user: u }) : setActive(u, true).catch((e) => flash(e.message, "error")))}>
                        {u.is_active ? "Block" : "Unblock"}
                      </button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => setModal({ type: "delete", user: u })}>Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data && data.items.length === 0 && (
          <div className="empty">
            <span className="empty-icon"><Search size={18} /></span>
            <h4>No users found</h4>
            <p className="muted small">Try a different search or filter.</p>
          </div>
        )}
        {data && <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />}
      </div>

      {modal?.type === "block" && (
        <ConfirmModal
          icon={Ban}
          title={`Block ${modal.user.full_name}?`}
          message="They will be logged out and won't be able to log in until you unblock them. Their notes are kept."
          confirmLabel="Block user"
          onClose={() => setModal(null)}
          onConfirm={async () => { await setActive(modal.user, false); setModal(null); }}
        />
      )}
      {modal?.type === "delete" && (
        <ConfirmModal
          danger
          title={`Delete ${modal.user.full_name}?`}
          message={`This permanently deletes the account and all ${modal.user.notes_count} of their notes. This can't be undone.`}
          confirmLabel="Delete user"
          onClose={() => setModal(null)}
          onConfirm={() => removeUser(modal.user)}
        />
      )}

      {toast && <div className={`toast ${toast.type}`} role="status">{toast.text}</div>}
    </>
  );
}
