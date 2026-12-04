import { X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { formatDate } from "../utils";
import Modal from "./Modal";

const MAX = 1000;

// Used for both "Create new note" (note = null) and "Edit note".
export default function NoteModal({ note, onClose, onSaved }) {
  const editing = !!note;
  const [title, setTitle] = useState(note?.title || "");
  const [description, setDescription] = useState(note?.description || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Please enter a title.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body = { title: title.trim(), description };
      const saved = editing
        ? await api(`/api/notes/${note.id}`, { method: "PUT", body })
        : await api("/api/notes", { method: "POST", body });
      onSaved(saved, !editing);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="note-modal-title">
      <form onSubmit={submit} noValidate>
        <div className="modal-head">
          <div>
            <h3 id="note-modal-title">{editing ? "Edit note" : "Create new note"}</h3>
            <p className="muted small">
              {editing
                ? `Created ${formatDate(note.created_at)}`
                : "Capture an idea, task or reminder. You can edit it anytime."}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {error && <div className="alert-error" role="alert">{error}</div>}

          <label className="label" htmlFor="note-title">Title</label>
          <input
            id="note-title"
            className="input"
            maxLength={200}
            autoFocus
            placeholder="e.g. Sprint planning takeaways"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="label-row">
            <label className="label" htmlFor="note-desc">Description</label>
            <span className="muted small">{description.length}/{MAX}</span>
          </div>
          <textarea
            id="note-desc"
            className="input textarea"
            rows={6}
            maxLength={MAX}
            placeholder="Write the details you want to remember…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save note"}</button>
        </div>
      </form>
    </Modal>
  );
}
