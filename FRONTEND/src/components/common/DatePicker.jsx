import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import "./DateTimePicker.css";

const EASE = [0.22, 1, 0.36, 1];

function parseDate(value) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toISODate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const triggerFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export default function DatePicker({
  value = "",
  onChange,
  placeholder = "Pick a date",
  disabled = false,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const reduce = useReducedMotion();
  const selected = parseDate(value);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const pick = (iso) => {
    onChange?.(iso);
    setOpen(false);
  };

  return (
    <div className="dtp" ref={wrapRef}>
      <button
        type="button"
        className="dtp-trigger"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <span className={`dtp-trigger-label${selected ? "" : " is-placeholder"}`}>
          {selected ? triggerFormat.format(selected) : placeholder}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="dtp-pop dtp-pop--date"
            role="dialog"
            aria-label={ariaLabel || "Choose a date"}
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : { opacity: 0, y: -4, scale: 0.99, transition: { duration: 0.14, ease: EASE } }
            }
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            <DayPicker
              mode="single"
              selected={selected ?? undefined}
              defaultMonth={selected ?? new Date()}
              onSelect={(day) => {
                if (day) pick(toISODate(day));
              }}
              className="dtp-daypicker"
            />
            <div className="dtp-pop-foot">
              <button
                type="button"
                className="dtp-foot-btn"
                onClick={() => pick(toISODate(new Date()))}
              >
                Today
              </button>
              {value && (
                <button
                  type="button"
                  className="dtp-foot-btn"
                  onClick={() => pick("")}
                >
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
