import { useEffect } from "react";

/* ConfirmDialog — animated replacement for window.confirm warnings.
   Uses the shared modal backdrop/sheet animation and the notification
   icon-tile style, so destructive/confirmation warnings pop up exactly
   like the animated notifications in every role (Super Admin, Admin,
   Student). Resolves via onConfirm/onCancel; Escape or a backdrop
   click cancels. Cancel is auto-focused as the safe default. */
export function ConfirmDialog({ message, onConfirm, onCancel }) {
  const destructive =
    /permanent|delete|removed|cannot be undone/i.test(message);
  const confirmLabel = destructive
    ? "Delete"
    : /archive/i.test(message)
      ? "Archive"
      : /assign/i.test(message)
        ? "Assign"
        : "Confirm";

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) =>
        event.target === event.currentTarget && onCancel()
      }
    >
      <div
        className="confirm-card"
        role="alertdialog"
        aria-modal="true"
        aria-label="Please confirm"
      >
        <div
          className="confirm-icon"
          style={{ backgroundColor: destructive ? "#FF3D71" : "#FFB800" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
          </svg>
        </div>
        <p className="confirm-msg">{message}</p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn out"
            autoFocus
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`btn${destructive ? " danger" : ""}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
