import { useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Calendar02Icon,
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
   popover month grid with hover range preview and animated fills. */
export default function DateRangePicker({
  from = "",
  to = "",
  onChange,
  label = "Date range",
  min,
  max,
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => monthStart(parseISO(from) || parseISO(to) || new Date()));
  const [anchor, setAnchor] = useState(null);
  const [hover, setHover] = useState(null);
  const rootRef = useRef(null);
  const [todayISO] = useState(() => toISO(new Date()));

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
  }, [open ]);

  const openPicker = () => {
    setView(monthStart(parseISO(from) || parseISO(to) || new Date()));
    setAnchor(null);
    setHover(null);
    setOpen(true);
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
    if (!anchor) {
      setAnchor(iso);
      return;
    }
    const ordered = iso < anchor ? [iso, anchor] : [anchor, iso];
    onChange?.({ from: ordered[0], to: ordered[1] });
    setAnchor(null);
    setHover(null);
    setOpen(false);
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
  };

  return (
    <div className={`drp${open ? " is-open" : ""}`} ref={rootRef}>
      <span className="drp-label" id="drp-label">
        {label}
      </span>
      <button
        type="button"
        className="drp-field"
        aria-labelledby="drp-label"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPicker())}
      >
        <span className={`drp-seg${from ? " is-set" : ""}`}>{from ? shortLabel(from) : "Start"}</span>
        <span className="drp-sep" aria-hidden="true">
          →
        </span>
        <span className={`drp-seg${to ? " is-set" : ""}`}>{to ? shortLabel(to) : "End"}</span>
        <span className="drp-cal" aria-hidden="true">
          <HugeiconsIcon icon={Calendar02Icon} size={17} strokeWidth={1.9} />
        </span>
      </button>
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
          <div className="drp-week" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div className="drp-grid" key={monthKey}>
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
                  className={[
                    "drp-day",
                    cell.inMonth ? "" : "is-out",
                    start ? "is-start" : "",
                    end ? "is-end" : "",
                    inCommitted(cell.iso) || inPreview(cell.iso) ? "in-range" : "",
                    cell.iso === todayISO ? "is-today" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => pick(cell.iso)}
                  onMouseEnter={() => anchor && setHover(cell.iso)}
                  onFocus={() => anchor && setHover(cell.iso)}
                >
                  <span>{cell.day}</span>
                </button>
              );
            })}
          </div>
          <div className="drp-foot">
            <button type="button" className="drp-link" onClick={() => setView(monthStart(new Date()))}>
              Today
            </button>
            <button type="button" className="drp-link" onClick={clear}>
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
