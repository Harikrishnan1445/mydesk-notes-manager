import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Modal from "./Modal";

const VIEW = 220; // size of the circular preview (px)
const OUT = 400;  // size of the exported square image (px)

// "Adjust your image": drag to move, slider / +/- to zoom, then export the visible circle.
export default function AvatarCropper({ file, onClose, onSave }) {
  const [src, setSrc] = useState(null);
  const [img, setImg] = useState(null); // natural size {w, h}
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const imgRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // scale at zoom 1 so the picture just covers the circle
  const base = img ? Math.max(VIEW / img.w, VIEW / img.h) : 1;
  const scale = base * zoom;

  // keep the picture covering the whole circle
  function clampPos(p, z) {
    if (!img) return p;
    const limitX = Math.max(0, (img.w * base * z - VIEW) / 2);
    const limitY = Math.max(0, (img.h * base * z - VIEW) / 2);
    return {
      x: Math.min(limitX, Math.max(-limitX, p.x)),
      y: Math.min(limitY, Math.max(-limitY, p.y)),
    };
  }

  function changeZoom(z) {
    const next = Math.min(3, Math.max(1, z));
    setZoom(next);
    setPos((p) => clampPos(p, next));
  }

  function onDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y };
  }
  function onMove(e) {
    if (!drag.current || !img) return;
    setPos(clampPos({
      x: drag.current.ox + e.clientX - drag.current.sx,
      y: drag.current.oy + e.clientY - drag.current.sy,
    }, zoom));
  }
  function onUp() {
    drag.current = null;
  }

  async function save() {
    if (!img || !imgRef.current) return;
    setBusy(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUT;
      canvas.height = OUT;
      const ctx = canvas.getContext("2d");
      // visible circle area, converted back to the original image's pixels
      const sx = (img.w * scale / 2 - VIEW / 2 - pos.x) / scale;
      const sy = (img.h * scale / 2 - VIEW / 2 - pos.y) / scale;
      const size = VIEW / scale;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, OUT, OUT);
      ctx.drawImage(imgRef.current, sx, sy, size, size, 0, 0, OUT, OUT);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!blob) throw new Error("Could not process the image.");
      await onSave(blob);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} labelledBy="crop-title" width={440}>
      <div className="modal-head">
        <h3 id="crop-title">Adjust your image</h3>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
      </div>

      <div className="modal-body crop-body">
        <div
          className="crop-view"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {src && (
            <img
              ref={imgRef}
              src={src}
              alt="Preview"
              draggable={false}
              onLoad={(e) => setImg({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
              style={img ? {
                position: "absolute",
                maxWidth: "none",
                width: img.w * scale,
                height: img.h * scale,
                left: VIEW / 2 - (img.w * scale) / 2 + pos.x,
                top: VIEW / 2 - (img.h * scale) / 2 + pos.y,
              } : { display: "none" }}
            />
          )}
        </div>
        <p className="muted small">Drag to reposition. Use the slider to zoom.</p>

        <div className="zoom-row">
          <button type="button" className="icon-btn" aria-label="Zoom out" onClick={() => changeZoom(zoom - 0.2)}><Minus size={16} /></button>
          <input
            type="range" min="1" max="3" step="0.01" value={zoom}
            onChange={(e) => changeZoom(parseFloat(e.target.value))}
            aria-label="Zoom"
          />
          <button type="button" className="icon-btn" aria-label="Zoom in" onClick={() => changeZoom(zoom + 0.2)}><Plus size={16} /></button>
        </div>
        {error && <div className="alert-error" role="alert">{error}</div>}
      </div>

      <div className="modal-foot">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={busy || !img}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </Modal>
  );
}
