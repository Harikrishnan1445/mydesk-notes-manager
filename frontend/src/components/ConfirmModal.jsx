import { Trash2, X } from "lucide-react";
import { useState } from "react";
import Modal from "./Modal";

// Generic "are you sure?" dialog. The parent closes it after onConfirm succeeds.
export default function ConfirmModal({ title, message, confirmLabel = "Confirm", danger = false, icon: Icon = Trash2, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="confirm-title" width={440}>
      <div className="modal-body delete-body">
        <span className={"delete-icon" + (danger ? "" : " warn")}><Icon size={16} /></span>
        <div style={{ flex: 1 }}>
          <h3 id="confirm-title">{title}</h3>
          <p className="muted">{message}</p>
          {error && <div className="alert-error" role="alert">{error}</div>}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
      </div>
      <div className="modal-foot">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className={"btn " + (danger ? "btn-danger" : "btn-primary")} onClick={go} disabled={busy}>
          {busy ? "Please wait…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
