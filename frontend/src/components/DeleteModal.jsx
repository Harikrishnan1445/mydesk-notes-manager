import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import Modal from "./Modal";

export default function DeleteModal({ note, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/notes/${note.id}`, { method: "DELETE" });
      onDeleted(note);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="delete-modal-title" width={420}>
      <div className="modal-body delete-body">
        <span className="delete-icon"><Trash2 size={16} /></span>
        <div style={{ flex: 1 }}>
          <h3 id="delete-modal-title">Delete this note?</h3>
          <p className="muted">
            "{note.title}" will be permanently removed from your workspace. This can't be undone.
          </p>
          {error && <div className="alert-error" role="alert">{error}</div>}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>
          {busy ? "Deleting…" : "Delete note"}
        </button>
      </div>
    </Modal>
  );
}
