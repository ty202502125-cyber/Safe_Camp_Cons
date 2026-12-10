import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar02Icon,
  CancelCircleIcon as XCircle01Icon,
} from "@hugeicons/core-free-icons";
import "./DateRangePicker.css";

const DAY_MS = 86400000;
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const toISO = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

const parseISO = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
};

const shortLabel = (iso) => {
  const date = parseISO(iso);
  if (!date) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date, delta) => new Date(date.getFullYear(), date.getMonth() + delta, 1);

/* HeroUI-style animated range picker: segmented field, trigger,
   popover month grid with hover range preview and animated filters. */
export default function DateRangePicker({
  from = "",
  to = "",
  onChange,
  label = "Date range",
  min,
  max,
  // Quick range presets
  showPresets = true,
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => monthStart(parseISO(from) || parseISO(to) || new Date()));
  const [anchor, setAnchor] = useState(null);
  const [hover, setHover] = useState(null);
  const rootRef = useRef(null);
  const [todayISO] = useState(() => toISO(new Date()));
  const reduce = useReducedMotion();

  // Quick range state
  const [quickRange, setQuickRange] = useState(null);
  const [picking, setPicking] = useState(null); // { label, from, to }
  const presetRanges = [
    { label: "Last 7 days" },
    { label: "This month" },
    { label: "This year" },
  ];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openPicker = (mode = null) => {
    setView(monthStart(parseISO(from) || parseISO(to) || new Date()));
    setAnchor(null);
    setHover(null);
    setOpen(true);
    setPicking(mode);
    // Reset quick range when opening picker
    setQuickRange(null);
  };

  // Apply quick range
  const applyQuickRange = (range) => {
    if (!range) {
      openPicker();
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let fromDate = today;
    if (range.label === "Last 7 days") {
      fromDate = new Date(today);
      fromDate.setDate(fromDate.getDate() - 6);
    } else if (range.label === "This month") {
      fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (range.label === "This year") {
      fromDate = new Date(today.getFullYear(), 0, 1);
    }
    onChange?.({ from: toISO(fromDate), to: toISO(today) });
    setOpen(false);
    setPicking(null);
    setQuickRange(range.label);
  };

  const cells = useMemo(() => {
    const first = monthStart(view);
    const lead = first.getDay();
    const start = new Date(first.getTime() - lead * DAY_MS);
    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(start.getTime() + i * DAY_MS);
      const iso = toISO(date);
      return { iso, day: date.getDate(), inMonth: date.getMonth() === view.getMonth() };
    });
  }, [view]);

  const monthKey = `${view.getFullYear()}-${view.getMonth()}`;
  const monthLabel = view.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const disabled = (iso) => (min && iso < min) || (max && iso > max) || false;

  const pick = (iso) => {
    if (picking === "start") {
      setQuickRange("Custom");
      setAnchor(null);
      setHover(null);
      if (to && to >= iso) {
        onChange?.({ from: iso, to });
        setPicking(null);
        setOpen(false);
      } else {
        onChange?.({ from: iso, to: "" });
        setPicking("end");
      }
      return;
    }
    if (picking === "end") {
      setQuickRange("Custom");
      setAnchor(null);
      setHover(null);
      if (from && iso < from) {
        onChange?.({ from: iso, to: from });
      } else {
        onChange?.({ from, to: iso });
      }
      setPicking(null);
      setOpen(false);
      return;
    }
    if (!anchor) {
      setAnchor(iso);
      return;
    }
    const ordered = iso < anchor ? [iso, anchor] : [anchor, iso];
    onChange?.({ from: ordered[0], to: ordered[1] });
    setAnchor(null);
    setHover(null);
    setOpen(false);
    setQuickRange("Custom");
  };

  const rangeEnd = hover || null;
  const preview = anchor && rangeEnd && rangeEnd !== anchor
    ? anchor < rangeEnd ? [anchor, rangeEnd] : [rangeEnd, anchor]
    : null;

  const isStart = (iso) => iso === from || (anchor && !to && iso === anchor);
  const isEnd = (iso) => Boolean(to) && iso === to;
  const inCommitted = (iso) => Boolean(from && to) && iso > from && iso < to;
  const inPreview = (iso) => Boolean(preview) && iso > preview[0] && iso < preview[1];

  const clear = () => {
    onChange?.({ from: "", to: "" });
    setAnchor(null);
    setHover(null);
    setPicking(null);
    setQuickRange(null);
  };

  // Determine quick range label to show

  return (
    <div className={`drp${open ? " is-open" : ""}`} ref={rootRef}>
      <div className="drp-header">
        <span className="drp-label" id="drp-label">
          {label}
        </span>
        {/* Quick presets */}
        {showPresets && (
          <div className="drp-presets">
            {presetRanges.map((range) => (
              <motion.button
                key={range.label}
                type="button"
                className={`drp-preset${quickRange === range.label ? " is-active" : ""}`}
                onClick={() => applyQuickRange(range)}
                aria-label={`Select ${range.label}`}
                whileHover={reduce ? undefined : { y: -1 }}
                whileTap={reduce ? undefined : { scale: 0.96 }}
              >
                {quickRange === range.label && (
                  <motion.span
                    layoutId="drp-preset-pill"
                    className="drp-preset-pill"
                    aria-hidden="true"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 480, damping: 36 }
                    }
                  />
                )}
                <span className="drp-preset-label">{range.label}</span>
              </motion.button>
            ))}
          </div>
        )}
        {/* Toggle button */}
        <button
          type="button"
          className="drp-field"
          aria-labelledby="drp-label"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(event) => {
            const seg =
              event.target.closest?.("[data-seg]")?.dataset.seg || null;
            if (open) {
              if (seg) setPicking(seg);
              else {
                setOpen(false);
                setPicking(null);
              }
            } else openPicker(seg);
          }}
        >
          <span
            data-seg="start"
            className={`drp-seg${from ? " is-set" : ""}${picking === "start" ? " is-picking" : ""}`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={from || "start"}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {from ? shortLabel(from) : "Start"}
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.span
            className={`drp-sep${from && to ? " is-ready" : ""}`}
            aria-hidden="true"
            animate={reduce ? undefined : { x: picking === "end" ? 2 : 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            →
          </motion.span>
          <span
            data-seg="end"
            className={`drp-seg${to ? " is-set" : ""}${picking === "end" ? " is-picking" : ""}`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={to || "end"}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
              >
                {to ? shortLabel(to) : "End"}
              </motion.span>
            </AnimatePresence>
          </span>
          <motion.span
            className="drp-cal"
            aria-hidden="true"
            animate={reduce ? undefined : { rotate: open ? [0, -10, 10, 0] : 0 }}
            transition={{ duration: 0.45 }}
          >
            <HugeiconsIcon icon={Calendar02Icon} size={17} strokeWidth={1.9} />
          </motion.span>
        </button>
      </div>

      {open && (
        <div className="drp-pop" role="dialog" aria-label={`${label} calendar`}>
          <div className="drp-head">
            <button
              type="button"
              className="drp-nav"
              aria-label="Previous month"
              onClick={() => setView((viewDate) => addMonths(viewDate, -1))}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2.2} />
            </button>
            <strong>{monthLabel}</strong>
            <button
              type="button"
              className="drp-nav"
              aria-label="Next month"
              onClick={() => setView((viewDate) => addMonths(viewDate, 1))}
            >
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2.2} />
            </button>
          </div>

          {picking && (
            <p className="drp-hint">
              {picking === "start"
                ? "Choose the start date"
                : "Choose the end date"}
            </p>
          )}

          <div className="drp-week" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <motion.div
            className="drp-grid"
            key={monthKey}
            initial={reduce ? false : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {cells.map((cell) => {
              const start = isStart(cell.iso);
              const end = isEnd(cell.iso);
              const dis = disabled(cell.iso);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={dis}
                  tabIndex={dis ? -1 : 0}
                  aria-label={cell.iso}
                  aria-pressed={start || end}
                  className={`drp-day${cell.inMonth ? "" : " is-out"}${start ? " is-start" : ""}${end ? " is-end" : ""}${inCommitted(cell.iso) || inPreview(cell.iso) ? " in-range" : ""}${cell.iso === todayISO ? " is-today" : ""}`}
                  onClick={() => pick(cell.iso)}
                  onMouseEnter={() => anchor && setHover(cell.iso)}
                  onFocus={() => anchor && setHover(cell.iso)}
                >
                  <span>{cell.day}</span>
                </button>
              );
            })}
          </motion.div>
          <div className="drp-foot">
            <button
              type="button"
              className="drp-link"
              onClick={() => setView(monthStart(new Date()))}
            >
              Today
            </button>
            <button
              type="button"
              className="drp-link"
              onClick={clear}
              aria-label="Clear date range"
            >
              Clear
              <HugeiconsIcon icon={XCircle01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
