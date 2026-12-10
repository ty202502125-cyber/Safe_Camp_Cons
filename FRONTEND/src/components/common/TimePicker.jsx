import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import "./DateTimePicker.css";

const EASE = [0.22, 1, 0.36, 1];
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MERIDIEMS = ["AM", "PM"];

function parseTime(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(value || "");
  if (!match) return null;
  return { hour24: Number(match[1]), minute: Number(match[2]) };
}

function toDraft(value) {
  const parsed = parseTime(value);
  if (!parsed) return { hour: 8, minute: 0, meridiem: "AM" };
  const hour12 = parsed.hour24 % 12 === 0 ? 12 : parsed.hour24 % 12;
  return {
    hour: hour12,
    minute: parsed.minute,
    meridiem: parsed.hour24 >= 12 ? "PM" : "AM",
  };
}

function formatTrigger(value) {
  const parsed = parseTime(value);
  if (!parsed) return null;
  const hour12 = parsed.hour24 % 12 === 0 ? 12 : parsed.hour24 % 12;
  const meridiem = parsed.hour24 >= 12 ? "PM" : "AM";
  return `${hour12}:${String(parsed.minute).padStart(2, "0")} ${meridiem}`;
}

export default function TimePicker({
  value = "",
  onChange,
  placeholder = "Pick a time",
  disabled = false,
  ariaLabel,
  stepMinutes = 5,
  variant = "list",
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => toDraft(value));
  const [mode, setMode] = useState("hour");
  const wrapRef = useRef(null);
  const colRefs = useRef({});
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");

  const minutes = [];
  for (let m = 0; m < 60; m += stepMinutes) minutes.push(m);

  useEffect(() => {
    if (!open) return undefined;
    setDraft(toDraft(value));
    setMode("hour");
    const frame = requestAnimationFrame(() => {
      Object.values(colRefs.current).forEach((col) => {
        if (!col) return;
        const selectedEl = col.querySelector("[data-selected='true']");
        if (selectedEl) {
          col.scrollTop =
            selectedEl.offsetTop - col.clientHeight / 2 + selectedEl.clientHeight / 2;
        }
      });
    });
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
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
    // draft initializes from value each time the popover opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const confirm = () => {
    let hour24 = draft.hour % 12;
    if (draft.meridiem === "PM") hour24 += 12;
    const pad = (n) => String(n).padStart(2, "0");
    onChange?.(`${pad(hour24)}:${pad(draft.minute)}`);
    setOpen(false);
  };

  const setNow = () => {
    const now = new Date();
    const rounded = Math.round(now.getMinutes() / stepMinutes) * stepMinutes;
    setDraft(toDraft(`${now.getHours()}:${rounded % 60}`));
  };

  const column = (key, label, items, selectedValue, renderLabel) => (
    <div
      className="dtp-col"
      ref={(el) => {
        colRefs.current[key] = el;
      }}
    >
      <span className="dtp-col-label">{label}</span>
      {items.map((item) => {
        const isSelected = item === selectedValue;
        return (
          <button
            key={item}
            type="button"
            className={`dtp-opt${isSelected ? " is-selected" : ""}`}
            data-selected={isSelected || undefined}
            aria-pressed={isSelected}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                [key === "hour" ? "hour" : key === "minute" ? "minute" : "meridiem"]:
                  item,
              }))
            }
          >
            {isSelected && (
              <motion.span
                layoutId={`dtp-highlight-${uid}-${key}`}
                className="dtp-col-highlight"
                aria-hidden="true"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 520, damping: 38 }
                }
              />
            )}
            <span className="dtp-opt-label">{renderLabel(item)}</span>
          </button>
        );
      })}
    </div>
  );

  const triggerLabel = formatTrigger(value);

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
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
        <span className={`dtp-trigger-label${triggerLabel ? "" : " is-placeholder"}`}>
          {triggerLabel ?? placeholder}
        </span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className={`dtp-pop dtp-pop--time${variant === "clock" ? " dtp-pop--clock" : ""}`}
            role="dialog"
            aria-label={ariaLabel || "Choose a time"}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0.1 } }
                : {
                    opacity: 0,
                    y: -4,
                    scale: 0.99,
                    transition: { duration: 0.14, ease: EASE },
                  }
            }
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          >
            {variant === "clock" ? (
              <div className="dtp-clock">
                <div className="dtp-clock-display">
                  <button
                    type="button"
                    className={`dtp-clock-num${mode === "hour" ? " is-active" : ""}`}
                    onClick={() => setMode("hour")}
                    aria-label="Edit hour"
                  >
                    {String(draft.hour).padStart(2, "0")}
                  </button>
                  <span className="dtp-clock-colon" aria-hidden="true">
                    :
                  </span>
                  <button
                    type="button"
                    className={`dtp-clock-num${mode === "minute" ? " is-active" : ""}`}
                    onClick={() => setMode("minute")}
                    aria-label="Edit minutes"
                  >
                    {String(draft.minute).padStart(2, "0")}
                  </button>
                  <div className="dtp-clock-meridiem">
                    {MERIDIEMS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`dtp-clock-ampm${draft.meridiem === m ? " is-selected" : ""}`}
                        onClick={() => setDraft((d) => ({ ...d, meridiem: m }))}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="dtp-clock-face">
                  <svg viewBox="0 0 100 100" className="dtp-clock-svg" aria-hidden="true">
                    <circle cx="50" cy="50" r="48" className="dtp-clock-ring" />
                    <motion.g
                      className="dtp-clock-hand-group"
                      animate={{
                        rotate:
                          mode === "hour"
                            ? (draft.hour % 12) * 30
                            : draft.minute * 6,
                      }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 260, damping: 22 }
                      }
                    >
                      <line
                        x1="50"
                        y1="50"
                        x2="50"
                        y2="16"
                        className="dtp-clock-hand"
                      />
                    </motion.g>
                    <circle cx="50" cy="50" r="3.2" className="dtp-clock-hub" />
                  </svg>
                  {(mode === "hour" ? HOURS : minutes).map((n) => {
                    const angle =
                      (((mode === "hour" ? n % 12 : n / 5) * 30) - 90) *
                      (Math.PI / 180);
                    const x = 50 + Math.cos(angle) * 38;
                    const y = 50 + Math.sin(angle) * 38;
                    const selected =
                      mode === "hour" ? draft.hour === n : draft.minute === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        className={`dtp-clock-tick${selected ? " is-selected" : ""}`}
                        style={{ left: `${x}%`, top: `${y}%` }}
                        aria-label={
                          mode === "hour" ? `${n} o'clock` : `${n} minutes`
                        }
                        aria-pressed={selected}
                        onClick={() => {
                          if (mode === "hour") {
                            setDraft((d) => ({ ...d, hour: n }));
                            setMode("minute");
                          } else {
                            setDraft((d) => ({ ...d, minute: n }));
                          }
                        }}
                      >
                        {mode === "hour" ? n : String(n).padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="dtp-cols">
                {column("hour", "Hour", HOURS, draft.hour, (h) => h)}
                {column("minute", "Minute", minutes, draft.minute, (m) =>
                  String(m).padStart(2, "0"),
                )}
                {column("meridiem", "", MERIDIEMS, draft.meridiem, (m) => m)}
              </div>
            )}
            <div className="dtp-pop-foot">
              <button type="button" className="dtp-foot-btn" onClick={setNow}>
                Now
              </button>
              <button
                type="button"
                className="dtp-foot-btn is-primary"
                onClick={confirm}
              >
                Set time
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
