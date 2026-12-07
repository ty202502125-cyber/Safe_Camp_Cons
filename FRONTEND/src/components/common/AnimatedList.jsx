import { Children } from "react";

/* AnimatedList — sequential reveal for pop-up notifications.
   Adapted from the Magic UI animated-list pattern (each item pops in
   with a small stagger) using CSS keyframes instead of framer-motion,
   since this stack has no animation dependency. Items animate only on
   mount (animation-fill-mode: backwards), so later state changes such
   as the leaving/dismiss transition on the card itself still work. */
export function AnimatedList({ children, className = "", delay = 90 }) {
  return (
    <div className={`animated-list${className ? ` ${className}` : ""}`}>
      {Children.map(children, (child, idx) => (
        <div
          className="animated-list-item"
          // Cap the stagger so a toast arriving into a full stack still
          // pops in promptly instead of waiting idx * delay.
          style={{ animationDelay: `${Math.min(idx, 2) * delay}ms` }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}

const TONE_COLORS = {
  success: "#00C9A7",
  error: "#FF3D71",
};

function NoticeIcon({ tone }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2.5",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };
  return tone === "error" ? (
    <svg {...common}>
      <path d="M12 6v8" />
      <path d="M12 17.5h.01" />
    </svg>
  ) : (
    <svg {...common}>
      <path d="M4 12.5l5.5 5.5L20 6.5" />
    </svg>
  );
}

/* Notification — one pop-up card (icon · message · time), dismissible.
   `message` is the headline (wraps for long toast text), `description`
   and `time` are optional, mirroring the Magic UI Notification shape. */
export function NotificationItem({
  message,
  description,
  time = "now",
  isError = false,
  tone,
  color,
  leaving = false,
  onClose,
}) {
  const resolvedTone = tone || (isError ? "error" : "success");
  return (
    <figure
      className={`notify-card${isError ? " bad" : ""}${leaving ? " leaving" : ""}`}
    >
      <div
        className="notify-icon"
        style={{ backgroundColor: color || TONE_COLORS[resolvedTone] }}
      >
        <NoticeIcon tone={resolvedTone} />
      </div>
      <div className="notify-body">
        <figcaption className="notify-head">
          <span className="notify-message">{message}</span>
          <span className="notify-time">{time}</span>
        </figcaption>
        {description && <p className="notify-desc">{description}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          className="notify-close"
          aria-label="Dismiss notification"
          onClick={onClose}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </figure>
  );
}
