import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./SpendingRing.css";

const SIZE = 240;
const C = SIZE / 2;
const R = 90;
const STROKE = 22;
const GAP = 2.4;
const RATE = 11;
const DAMPING = 0.78;
const PROJECT = 0.2;
const TAP_SLOP = 5;

const DEFAULT_CATEGORIES = [
  { name: "Housing", amount: 1250, change: 0, color: "#0ea5e9" },
  { name: "Groceries", amount: 486.2, change: -6.1, color: "#10b981" },
  { name: "Shopping", amount: 398.1, change: 22.4, color: "#f43f5e" },
  { name: "Dining out", amount: 312.75, change: 12.8, color: "#fbbf24" },
  { name: "Transport", amount: 214.4, change: -3.5, color: "#8b5cf6" },
  { name: "Subscriptions", amount: 86.97, change: 0, color: "#a1a1aa" },
];

const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
function polar(deg, r = R) { const rad = (deg * Math.PI) / 180; return [C + r * Math.sin(rad), C - r * Math.cos(rad)]; }
function arc(from, to) { const [x0, y0] = polar(from); const [x1, y1] = polar(to); const large = to - from > 180 ? 1 : 0; return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }
function sliceAt(spans, deg) { const a = ((deg % 360) + 360) % 360; const index = spans.findIndex((s) => a >= s.from && a < s.to); return index === -1 ? 0 : index; }
function springStep(state, target, dt) {
  const slices = Math.ceil(dt / (1 / 240));
  const h = dt / slices;
  for (let i = 0; i < slices; i++) { const accel = -RATE * RATE * (state.a - target) - 2 * DAMPING * RATE * state.v; state.v += accel * h; state.a += state.v * h; }
  return Math.abs(state.a - target) < 0.05 && Math.abs(state.v) < 2;
}

export default function SpendingRing({ title = "October spending", categories = DEFAULT_CATEGORIES, currency = "USD", format = "currency", className = "" }) {
  const [selected, setSelected] = useState(0);
  const [dragging, setDragging] = useState(false);
  const ringRef = useRef(null);
  const selectedRef = useRef(0);
  const total = categories.reduce((sum, c) => sum + c.amount, 0);
  const spans = useMemo(() => { let at = 0; return categories.map((c) => { const sweep = total ? (c.amount / total) * 360 : 360 / categories.length; const span = { from: at, to: at + sweep, mid: at + sweep / 2 }; at += sweep; return span; }); }, [categories, total]);
  const sim = useRef({ a: -(spans[0]?.mid ?? 0), v: 0, target: -(spans[0]?.mid ?? 0), raf: 0, last: 0, coast: false, drag: null });

  const money = useMemo(() => new Intl.NumberFormat("en-US", { style: format === "currency" ? "currency" : "decimal", currency, maximumFractionDigits: format === "currency" ? 2 : 0, minimumFractionDigits: format === "currency" ? 2 : 0 }), [currency, format]);
  const wholeMoney = useMemo(() => new Intl.NumberFormat("en-US", { style: format === "currency" ? "currency" : "decimal", currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }), [currency, format]);

  const paint = useCallback(() => { ringRef.current?.setAttribute("transform", `rotate(${sim.current.a.toFixed(3)} ${C} ${C})`); }, []);
  const track = useCallback(() => { const index = sliceAt(spans, -sim.current.a); if (index !== selectedRef.current) { selectedRef.current = index; setSelected(index); } }, [spans]);
  const tick = useCallback((now) => {
    const s = sim.current; s.raf = 0; if (s.drag) return; const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60; s.last = now;
    const state = { a: s.a, v: s.v }; const settled = springStep(state, s.target, dt); s.a = settled ? s.target : state.a; s.v = settled ? 0 : state.v; paint(); if (s.coast) track();
    if (settled) { s.last = 0; s.coast = false; } else s.raf = requestAnimationFrame(tick);
  }, [paint, track]);
  const turnTo = useCallback((index, rest = sim.current.a, coast = false) => {
    const s = sim.current; const goal = -(spans[index]?.mid ?? 0); s.target = rest + wrap(goal - rest); s.coast = coast;
    if (!coast) { selectedRef.current = index; setSelected(index); }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { s.a = s.target; s.v = 0; s.coast = false; paint(); track(); return; }
    if (!s.raf) { s.last = 0; s.raf = requestAnimationFrame(tick); }
  }, [paint, spans, tick, track]);

  useEffect(() => { const s = sim.current; const index = Math.max(0, Math.min(selectedRef.current, spans.length - 1)); const goal = -(spans[index]?.mid ?? 0); if (Math.abs(wrap(goal - s.target)) < 0.001) return; s.a = goal; s.target = goal; s.v = 0; selectedRef.current = index; setSelected(index); paint(); }, [spans, paint]);
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  const pointerAngle = (event) => { const rect = event.currentTarget.getBoundingClientRect(); const x = event.clientX - rect.left - rect.width / 2; const y = event.clientY - rect.top - rect.height / 2; return (Math.atan2(x, -y) * 180) / Math.PI; };
  const handlePointerDown = (event) => { const s = sim.current; if (s.drag || (event.pointerType === "mouse" && event.button !== 0)) return; event.currentTarget.setPointerCapture(event.pointerId); cancelAnimationFrame(s.raf); s.raf = 0; s.v = 0; s.drag = { id: event.pointerId, angle: pointerAngle(event), time: event.timeStamp, moved: 0, x: event.clientX, y: event.clientY }; };
  const handlePointerMove = (event) => { const s = sim.current; const drag = s.drag; if (!drag || drag.id !== event.pointerId) return; drag.moved = Math.max(drag.moved, Math.hypot(event.clientX - drag.x, event.clientY - drag.y)); if (drag.moved < TAP_SLOP) return; const angle = pointerAngle(event); const delta = wrap(angle - drag.angle); const dt = Math.max((event.timeStamp - drag.time) / 1000, 1 / 240); s.a += delta; s.v = s.v * 0.6 + (delta / dt) * 0.4; drag.angle = angle; drag.time = event.timeStamp; setDragging(true); paint(); track(); };
  const release = (event) => { const s = sim.current; const drag = s.drag; if (!drag || drag.id !== event.pointerId) return; s.drag = null; setDragging(false); if (drag.moved < TAP_SLOP) { const rect = event.currentTarget.getBoundingClientRect(); const r = Math.hypot(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2); if (r > ((R - STROKE) / SIZE) * rect.width) turnTo(sliceAt(spans, pointerAngle(event) - s.a)); return; } if (event.timeStamp - drag.time > 80) s.v = 0; s.v = Math.max(-1440, Math.min(1440, s.v)); const rest = s.a + s.v * PROJECT; turnTo(sliceAt(spans, -rest), rest, true); };
  const handleKeyDown = (event) => { if (categories.length === 0) return; const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }; let next = null; if (event.key in step) next = (selected + step[event.key] + categories.length) % categories.length; else if (event.key === "Home") next = 0; else if (event.key === "End") next = categories.length - 1; if (next !== null) { event.preventDefault(); turnTo(next); } };

  const current = categories[selected];
  const share = total && current ? (current.amount / total) * 100 : 0;
  const change = current?.change ?? 0;

  return (
    <div className={`sr ${className}`.trim()}>
      <div className="sr-head">
        <p className="sr-title">{title}</p>
        <p className="sr-total">{wholeMoney.format(total)}</p>
      </div>
      <div aria-label="Spending by category. Use the arrow keys to turn the ring." aria-valuemax={categories.length} aria-valuemin={1} aria-valuenow={selected + 1} aria-valuetext={current ? `${current.name}, ${money.format(current.amount)}` : ""}
        className={`sr-dial${dragging ? " is-dragging" : ""}`} onKeyDown={handleKeyDown} onLostPointerCapture={release} onPointerCancel={release} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={release} role="slider" tabIndex={0}>
        <svg aria-hidden="true" className="sr-svg" viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <g ref={ringRef} transform={`rotate(${sim.current.a} ${C} ${C})`}>
            {spans.map((span, i) => {
              const category = categories[i]; const on = i === selected;
              return <path key={category.name} className={`sr-seg${on ? " is-on" : ""}`} d={arc(span.from + GAP / 2, span.to - GAP / 2)} fill="none" stroke={category.color} strokeWidth={on ? STROKE + 8 : STROKE} />;
            })}
          </g>
          <path className="sr-marker" d={`M${C - 5} 2 L${C + 5} 2 L${C} 8 Z`} />
        </svg>
        <div className="sr-center">
          <div key={current?.name} className="sr-center-inner">
            <p className="sr-center-name"><span className="sr-center-dot" style={{ background: current?.color }} />{current?.name}</p>
            <p className="sr-center-amount">{current ? money.format(current.amount) : ""}</p>
            <p className="sr-center-share">{share.toFixed(0)}% of total</p>
            <p className={`sr-center-change ${change > 0 ? "is-up" : change < 0 ? "is-down" : "is-flat"}`}>{change === 0 ? "Same as last month" : `${change > 0 ? "▲" : "▼"} ${Math.abs(change).toFixed(1)}% vs last month`}</p>
          </div>
        </div>
      </div>
      <ul className="sr-legend">
        {categories.map((category, i) => (
          <li key={category.name}>
            <button type="button" aria-pressed={i === selected} className={`sr-legend-btn${i === selected ? " is-on" : ""}`} onClick={() => turnTo(i)}>
              <span aria-hidden="true" className="sr-legend-dot" style={{ background: category.color }} />
              <span className="sr-legend-name">{category.name}</span>
              <span className="sr-legend-val">{wholeMoney.format(category.amount)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
