import { createPortal } from "react-dom";
import { useEffect, useRef, useId } from "react";

export default function ActionDialog({
  title,
  children,
  onDismiss,
  onConfirm,
  busy,
}) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(
    <dialog
      ref={ref}
      className="action-dialog"
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
      <footer>
        <button
          type="button"
          className="table-action"
          disabled={busy}
          onClick={onDismiss}
        >
          {onConfirm ? "Cancel" : "Close"}
        </button>
        {onConfirm && (
          <button
            type="button"
            className="table-action remove"
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Deactivating…" : "Deactivate client"}
          </button>
        )}
      </footer>
    </dialog>,
    document.body,
  );
}
