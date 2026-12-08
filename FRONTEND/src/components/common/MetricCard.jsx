import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import "./MetricCard.css";

const W = 400;
const H = 120;
const PAD_Y = 10;
const SAMPLES = 90;
const MORPH_MS = 420;
const DAY = 86400000;
const DIGIT = /\d/;
const SNAP_PX = 6;
const DIGITS = ["0","1","2","3","4","5","6","7","8","9"];
const SWATCHES = ["mc-swatch-0","mc-swatch-1","mc-swatch-2","mc-swatch-3"];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const sum = (values) => values.reduce((s, v) => s + v, 0);

function demoData(days, end) {
  let seed = 42;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const last = Date.parse(`${end}T00:00:00Z`);
  const out = [];
  let plans = 820; let usage = 380;
  for (let i = 0; i < days; i++) {
    const t = last - (days - 1 - i) * DAY;
    const weekday = new Date(t).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    plans += 1.6 + (random() - 0.5) * 9;
    if (i === days - 12) plans *= 1.09;
    usage += 0.9 + (random() - 0.5) * 14;
    const promo = i >= days - 27 && i <= days - 22;
    const services = 150 * (promo ? 2.1 : 1) * (0.7 + random() * 0.6);
    out.push({ date: new Date(t).toISOString().slice(0, 10), parts: [Math.round(plans * (0.97 + random() * 0.06)), Math.round(usage * (weekend ? 0.72 : 1) * (0.9 + random() * 0.2)), Math.round(services * (weekend ? 0.5 : 1))] });
  }
  return out;
}
const DEFAULT_DATA = demoData(180, "2026-10-14");
const DEFAULT_EVENTS = [{ date: DEFAULT_DATA[180 - 27].date, label: "Fall promo" }, { date: DEFAULT_DATA[180 - 12].date, label: "New pricing" }];

const formatDay = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const formatShort = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
function resample(values, count) {
  if (values.length === 0) return new Array(count).fill(0);
  const out = new Array(count);
  for (let i = 0; i < count; i++) { const at = (i / (count - 1)) * (values.length - 1); const lo = Math.floor(at); const hi = Math.min(values.length - 1, lo + 1); out[i] = values[lo] + (values[hi] - values[lo]) * (at - lo); }
  return out;
}
const yOf = (height) => PAD_Y + (1 - height) * (H - PAD_Y * 2);
function toPath(heights) {
  if (heights.length === 0) return "";
  const pts = heights.map((h, i) => [(i / Math.max(1, heights.length - 1)) * W, yOf(h)]);
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] ?? pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] ?? p2; const c1x=p1[0]+(p2[0]-p0[0])/6; const c1y=p1[1]+(p2[1]-p0[1])/6; const c2x=p2[0]-(p3[0]-p1[0])/6; const c2y=p2[1]-(p3[1]-p1[1])/6; d += `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`; }
  return d;
}
const toArea = (line) => `${line}L${W} ${H}L0 ${H}Z`;
function buildPeriod(data, days, focus) {
  const current = data.slice(-days);
  const previous = data.slice(-days * 2, -days);
  const pick = (p) => focus === null ? sum(p.parts) : (p.parts[focus] ?? 0);
  const now = current.map(pick); const before = previous.map(pick);
  const all = [...now, ...before]; const lo = Math.min(...all) * 0.85; const hi = Math.max(...all) * 1.04;
  const norm = (v) => (v - lo) / (hi - lo || 1);
  return { current, previous, now, before, shape: { current: resample(now.map(norm), SAMPLES), previous: resample(before.map(norm), SAMPLES) }, paths: { current: toPath(now.map(norm)), previous: toPath(before.map(norm)) }, norm };
}
const total = (values, span) => sum(span ? values.slice(span.lo, span.hi + 1) : values);
function breakdown(points, span, count) {
  const parts = new Array(count).fill(0);
  const days = span ? points.slice(span.lo, span.hi + 1) : points;
  for (const point of days) for (let i = 0; i < count; i++) parts[i] += point.parts[i] ?? 0;
  return parts;
}
const easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

function RollingNumber({ value }) {
  const chars = value.split("");
  return (
    <span aria-hidden className="mc-rolling">
      {chars.map((char, i) => {
        const key = chars.length - i;
        if (!DIGIT.test(char)) return <span key={`s${key}`}>{char}</span>;
        return (
          <span className="mc-digit" key={`d${key}`}>
            <span className="mc-digit-space">0</span>
            <span className="mc-digit-col" style={{ transform: `translateY(-${Number(char) * 10}%)` }}>
              {DIGITS.map((d) => <span className="mc-digit-cell" key={d}>{d}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

function spanOf(range, cursor, last) {
  if (range && range.a !== range.b) return { span: { lo: Math.min(range.a, range.b), hi: Math.max(range.a, range.b) }, ranged: true };
  if (cursor !== null && cursor <= last) return { span: { lo: cursor, hi: cursor }, ranged: false };
  return { span: null, ranged: false };
}
function readOf(info, span, ranged, period, events) {
  const day = span && !ranged ? info.current[span.lo] : undefined;
  const twin = span && !ranged ? info.previous[span.lo] : undefined;
  const value = total(info.now, span);
  const compare = total(info.before, span);
  const event = day ? events.find((e) => e.date === day.date) : undefined;
  let caption = `vs previous ${period} days`;
  if (ranged && span) { const days = span.hi - span.lo + 1; caption = `${formatShort(info.current[span.lo].date)} – ${formatShort(info.current[span.hi].date)} vs prior ${days} days`; }
  else if (day) caption = `${formatDay(day.date)} vs ${formatShort(twin?.date ?? day.date)}`;
  return { day, twin, value, delta: compare ? (value - compare) / compare : 0, event, caption };
}

function Breakdown({ segments, parts, focus, label, format, onChoose }) {
  const partsTotal = sum(parts);
  return (
    <div className="mc-breakdown">
      <div aria-hidden className="mc-bar">
        {segments.map((name, i) => (
          <span key={name} className={`mc-bar-seg ${SWATCHES[focus === i ? 0 : i % SWATCHES.length]}${focus !== null && focus !== i ? " is-dim" : ""}`} style={{ flexGrow: parts[i] ?? 0 }} />
        ))}
      </div>
      <ul className="mc-list">
        {segments.map((name, i) => {
          const share = partsTotal ? (parts[i] / partsTotal) * 100 : 0;
          return (
            <li key={name}>
              <button type="button" aria-label={focus === i ? `Show all of ${label}` : `Show only ${name}`} aria-pressed={focus === i} className={`mc-row${focus === i ? " is-on" : ""}${focus !== null && focus !== i ? " is-dim" : ""}`} onClick={() => onChoose(i)}>
                <span className={`mc-dot ${SWATCHES[focus === i ? 0 : i % SWATCHES.length]}`} />
                <span className="mc-row-name">{name}</span>
                <span className="mc-row-val">{format(parts[i] ?? 0)}</span>
                <span className="mc-row-pct">{share.toFixed(0)}%</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function keyStep(key, last) { const moves = { ArrowLeft:-1, ArrowRight:1, Home:-last, End:last }; return moves[key]; }

export default function MetricCard({ label = "Revenue", segments = ["Plans", "Usage", "Services"], data = DEFAULT_DATA, events = DEFAULT_EVENTS, periods = [7, 30, 90], defaultPeriod = 30, format = "currency", currency = "USD", className = "" }) {
  const clipId = `${useId().replace(/:/g, "")}-lit`;
  const [period, setPeriod] = useState(defaultPeriod);
  const [focus, setFocus] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [range, setRange] = useState(null);
  const drag = useRef(null);
  const info = useMemo(() => buildPeriod(data, period, focus), [data, period, focus]);
  const currentRef = useRef(null); const currentDimRef = useRef(null); const areaRef = useRef(null); const previousRef = useRef(null); const chartRef = useRef(null);
  const shown = useRef(info.shape); const morph = useRef({ raf: 0 });
  const money = useMemo(() => new Intl.NumberFormat("en-US", { style: format === "currency" ? "currency" : "decimal", currency, maximumFractionDigits: 0 }), [format, currency]);

  useEffect(() => {
    const from = shown.current; const to = info.shape; const m = morph.current; cancelAnimationFrame(m.raf);
    const paint = (paths) => { currentRef.current?.setAttribute("d", paths.current); currentDimRef.current?.setAttribute("d", paths.current); areaRef.current?.setAttribute("d", toArea(paths.current)); previousRef.current?.setAttribute("d", paths.previous); };
    const land = () => { shown.current = to; paint(info.paths); };
    if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { land(); return; }
    const start = performance.now();
    const frame = (now) => {
      const t = easeInOut(Math.min(1, (now - start) / MORPH_MS));
      const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * t);
      shown.current = { current: mix(from.current, to.current), previous: mix(from.previous, to.previous) };
      if (t < 1) { paint({ current: toPath(shown.current.current), previous: toPath(shown.current.previous) }); m.raf = requestAnimationFrame(frame); } else land();
    };
    m.raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(m.raf);
  }, [info.shape, info.paths]);

  const last = info.current.length - 1;
  const pinned = useMemo(() => events.map((e) => ({ ...e, at: info.current.findIndex((p) => p.date === e.date) })).filter((e) => e.at >= 0), [events, info.current]);
  const indexAt = useCallback((clientX) => { const rect = chartRef.current?.getBoundingClientRect(); if (!rect) return 0; const t = clamp((clientX - rect.left) / rect.width, 0, 1); const near = pinned.find((e) => Math.abs((e.at / (last || 1) - t) * rect.width) < SNAP_PX); return near ? near.at : Math.round(t * last); }, [last, pinned]);
  const handlePointerDown = (event) => { if (event.pointerType === "mouse" && event.button !== 0) return; event.currentTarget.setPointerCapture(event.pointerId); const at = indexAt(event.clientX); drag.current = at; setRange(null); setCursor(at); };
  const handlePointerMove = (event) => { const at = indexAt(event.clientX); if (drag.current !== null) { const anchor = drag.current; setRange((r) => (r || at !== anchor ? { a: anchor, b: at } : null)); setCursor(at); } else if (event.pointerType === "mouse" && !range) { setCursor(at); } };
  const release = (event) => { drag.current = null; if (event.pointerType !== "mouse") setCursor(null); };
  const clearRead = () => { setRange(null); setCursor(null); };
  const handleKeyDown = (event) => { if (event.key === "Escape") { clearRead(); return; } const move = keyStep(event.key, last); if (move === undefined) return; event.preventDefault(); const from = range ? range.b : (cursor ?? last); const to = clamp(from + move, 0, last); if (event.shiftKey) setRange({ a: range ? range.a : from, b: to }); else setRange(null); setCursor(to); };
  const choosePeriod = (days) => { clearRead(); setPeriod(days); };
  const chooseSegment = (index) => { setFocus((f) => (f === index ? null : index)); };

  const { span, ranged } = spanOf(range, cursor, last);
  const { day, twin, value, delta, event, caption } = readOf(info, span, ranged, period, events);
  const up = delta >= 0;
  const parts = breakdown(info.current, span, segments.length);
  const formatted = money.format(value);
  let valueText = `${formatted} in total`;
  if (ranged) valueText = `${caption}: ${formatted}`;
  else if (day) valueText = `${formatDay(day.date)}: ${formatted}${event ? `, ${event.label}` : ""}`;
  const xOf = (i) => (last ? (i / last) * W : W);
  const pct = (i) => (xOf(i) / W) * 100;
  const litFrom = ranged && span ? xOf(span.lo) : 0;
  const litTo = span ? xOf(span.hi) : W;
  const endY = info.now.length ? yOf(info.norm(info.now[last])) : 0;
  const firstDay = info.current[0]; const lastDay = info.current.at(-1);
  const periodIndex = Math.max(0, periods.indexOf(period));

  return (
    <div className={`mc ${className}`.trim()}>
      <div className="mc-top">
        <p className="mc-label">{label}{focus !== null && <span className="mc-label-focus"> · {segments[focus]}</span>}</p>
        <div className="mc-periods">
          <span aria-hidden className="mc-period-pill" style={{ transform: `translateX(${periodIndex * 100}%)` }} />
          {periods.map((days) => (
            <button key={days} aria-pressed={days === period} className={`mc-period-btn${days === period ? " is-on" : ""}`} onClick={() => choosePeriod(days)} type="button">{days}D</button>
          ))}
        </div>
      </div>
      <p className="mc-value"><span className="mc-sr">{formatted}</span><RollingNumber value={formatted} /></p>
      <div className="mc-delta-row">
        <span className={`mc-delta ${up ? "is-up" : "is-down"}`}>{up ? "▲" : "▼"} {Math.abs(delta * 100).toFixed(1)}%</span>
        <span aria-live="polite" className="mc-caption">{caption}{event && <span className="mc-event"> · {event.label}</span>}</span>
        {ranged && <button className="mc-clear" onClick={clearRead} type="button">Clear</button>}
      </div>

      <div aria-label={`${label} over the last ${period} days`} aria-valuemax={info.current.length} aria-valuemin={1} aria-valuenow={span ? span.hi + 1 : info.current.length} aria-valuetext={valueText}
        className="mc-chart" onBlur={() => setCursor(null)} onKeyDown={handleKeyDown} onLostPointerCapture={release} onPointerCancel={release} onPointerDown={handlePointerDown}
        onPointerLeave={() => { if (drag.current === null && !range) setCursor(null); }} onPointerMove={handlePointerMove} onPointerUp={release} ref={chartRef} role="slider" tabIndex={0}>
        <svg aria-hidden="true" className="mc-svg" preserveAspectRatio="none" viewBox={`0 0 ${W} ${H}`}>
          <defs><clipPath id={clipId}><rect height={H + 20} width={Math.max(0, litTo - litFrom)} x={litFrom} y={-10} /></clipPath></defs>
          <line className="mc-baseline" vectorEffect="non-scaling-stroke" x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} />
          <path className="mc-prev" d={info.paths.previous} ref={previousRef} strokeDasharray="3 4" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
          <path className="mc-area" clipPath={`url(#${clipId})`} d={toArea(info.paths.current)} ref={areaRef} />
          <path className="mc-line-dim" d={info.paths.current} ref={currentDimRef} strokeLinecap="round" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <path className="mc-line" clipPath={`url(#${clipId})`} d={info.paths.current} ref={currentRef} strokeLinecap="round" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        {pinned.map((e) => (
          <div aria-hidden className="mc-pin" key={e.date} style={{ left: `${pct(e.at)}%` }}>
            <div className="mc-pin-line" />
            <div className="mc-pin-dot" />
          </div>
        ))}
        {ranged && span && [span.lo, span.hi].map((i) => <div aria-hidden className="mc-range-edge" key={i} style={{ left: `${pct(i)}%` }} />)}
        {day && span && (
          <>
            <div aria-hidden className="mc-cursor-line" style={{ left: `${pct(span.lo)}%` }} />
            {twin && <div aria-hidden className="mc-dot-prev" style={{ left: `${pct(span.lo)}%`, top: `${(yOf(info.norm(info.before[span.lo])) / H) * 100}%` }} />}
            <div aria-hidden className="mc-dot-now" style={{ left: `${pct(span.lo)}%`, top: `${(yOf(info.norm(info.now[span.lo])) / H) * 100}%` }} />
          </>
        )}
        <div aria-hidden className={`mc-end-dot${span ? " is-hide" : ""}`} style={{ top: `${(endY / H) * 100}%` }} />
      </div>

      <div className="mc-xlabels">
        <span>{firstDay ? formatShort(firstDay.date) : ""}</span>
        <span className="mc-xmid"><span className="mc-xdash" />Previous period</span>
        <span>{lastDay ? formatShort(lastDay.date) : ""}</span>
      </div>

      <Breakdown focus={focus} format={(v) => money.format(v)} label={label} onChoose={chooseSegment} parts={parts} segments={segments} />
    </div>
  );
}
