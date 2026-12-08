import { useEffect, useRef, useState } from "react";
import "./SwipeRow.css";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function SwipeRow({
  actions = [],
  onAction,
  onCommit,
  actionColor = "#e5484d",
  drawerColor = "#3f3f46",
  rowColor = "#27272a",
  textColor = "#f5f5f5",
  height = 64,
  radius = 16,
  actionWidth = 80,
  direction = "left",
  drawer = "all",
  disabled = false,
  dismiss = true,
  snapBounce = 0.2,
  resistance = 0.55,
  collapseMs = 200,
  commitAt = 0.6,
  fullSwipe = true,
  className = "",
  style,
  children,
}) {
  const [offset, setOffset] = useState(0);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState("idle");
  const [dragging, setDragging] = useState(false);
  const [reduced, setReduced] = useState(false);
  const dragRef = useRef(null);
  const commitTimer = useRef(undefined);
  const suppressClick = useRef(false);
  const latest = useRef({ onAction, onCommit, reduce: false });

  useEffect(() => {
    latest.current.onAction = onAction;
    latest.current.onCommit = onCommit;
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      latest.current.reduce = mq.matches;
      setReduced(mq.matches);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => () => clearTimeout(commitTimer.current), []);

  const slots = drawer === "one" ? 1 : drawer === "two" ? 2 : actions.length;
  const visible = actions.slice(0, Math.max(1, Math.min(actions.length, slots || actions.length)));
  const commitAction = visible[0];
  const reveal = visible.length * actionWidth;
  const sign = direction === "left" ? -1 : 1;
  const commitThreshold = reveal + actionWidth * commitAt;

  const settle = (target, isOpen) => {
    setDragging(false);
    setOffset(target);
    setOpen(isOpen);
    dragRef.current = null;
  };

  const commit = () => {
    if (!commitAction) {
      settle(0, false);
      return;
    }
    setPhase("collapsing");
    clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => {
      latest.current.onCommit?.(commitAction);
    }, collapseMs);
  };

  const down = (event) => {
    if (disabled || phase !== "idle" || actions.length === 0) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      base: open ? sign * reveal : 0,
      moved: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  };

  const move = (event) => {
    const d = dragRef.current;
    if (!d || d.id !== event.pointerId) return;
    const raw = d.base + (event.clientX - d.startX);
    // Clamp with resistance past the limits.
    let next;
    if (sign === -1) {
      const min = -(reveal + actionWidth * 1.5);
      if (raw < -reveal) next = -reveal + (raw + reveal) * resistance;
      else if (raw > 48) next = 48 + (raw - 48) * resistance;
      else next = raw;
      next = Math.max(min, next);
    } else {
      const max = reveal + actionWidth * 1.5;
      if (raw > reveal) next = reveal + (raw - reveal) * resistance;
      else if (raw < -48) next = -48 + (raw + 48) * resistance;
      else next = raw;
      next = Math.min(max, next);
    }
    if (!d.moved && Math.abs(event.clientX - d.startX) >= 6) {
      d.moved = true;
      setDragging(true);
      suppressClick.current = true;
      setTimeout(() => {
        suppressClick.current = false;
      }, 0);
    }
    if (d.moved) setOffset(next);
  };

  const up = (event) => {
    const d = dragRef.current;
    if (!d || d.id !== event.pointerId) return;
    const travelled = Math.abs(offset);
    if (!d.moved) {
      dragRef.current = null;
      return;
    }
    if (fullSwipe && commitAction && travelled >= commitThreshold) {
      setDragging(false);
      setOffset(sign * (reveal + actionWidth));
      setOpen(true);
      dragRef.current = null;
      commit();
      return;
    }
    if (travelled > 24) settle(sign * reveal, true);
    else settle(0, false);
  };

  const tap = (action) => {
    latest.current.onAction?.(action);
    if (dismiss) {
      clearTimeout(commitTimer.current);
      settle(0, false);
    }
  };

  const overshoot = Math.max(0, Math.abs(offset) - reveal);
  const bounceEase = `cubic-bezier(0.34, ${(1 + snapBounce * 1.9).toFixed(2)}, 0.64, 1)`;

  return (
    <div
      className={`swipe-row${className ? ` ${className}` : ""}`}
      data-direction={direction}
      data-phase={phase !== "idle" ? phase : undefined}
      data-dragging={dragging || undefined}
      data-disabled={disabled || undefined}
      style={{
        "--sr-h": `${height}px`,
        "--sr-r": `${radius}px`,
        "--sr-a": `${actionWidth}px`,
        "--sr-row": rowColor,
        "--sr-text": textColor,
        "--sr-drawer": drawerColor,
        "--sr-action": actionColor,
        "--sr-collapse": `${collapseMs}ms`,
        ...style,
      }}
    >
      <div className="swipe-row__clip">
        <div className="swipe-row__rail" aria-hidden="true">
          {visible.map((action, i) => {
            const edge = sign === -1
              ? { right: `${(visible.length - 1 - i) * actionWidth}px` }
              : { left: `${(visible.length - 1 - i) * actionWidth}px` };
            const isCommit = i === 0;
            return (
              <button
                key={action.id ?? i}
                type="button"
                tabIndex={-1}
                className={`swipe-row__action${isCommit ? " swipe-row__action--commit" : ""}`}
                style={{
                  ...edge,
                  ...(isCommit
                    ? { background: "var(--sr-action)", color: "var(--sr-on-action)" }
                    : null),
                }}
                onClick={() => tap(action)}
              >
                <span className="swipe-row__glyph">
                  {action.icon ? (
                    <span className="swipe-row__icon">{action.icon}</span>
                  ) : null}
                  <span>{action.label}</span>
                </span>
              </button>
            );
          })}
          {commitAction && overshoot > 16 && (
            <span
              className="swipe-row__block"
              style={
                sign === -1
                  ? { left: "auto", right: 0, width: `${actionWidth + overshoot}px`, opacity: clamp(overshoot / 48, 0, 1) }
                  : { right: "auto", left: 0, width: `${actionWidth + overshoot}px`, opacity: clamp(overshoot / 48, 0, 1) }
              }
            >
              <span className="swipe-row__action swipe-row__action--commit" style={sign === -1 ? { left: 0, right: "auto" } : { right: 0, left: "auto" }}>
                <span className="swipe-row__glyph">
                  {commitAction.icon ? (
                    <span className="swipe-row__icon">{commitAction.icon}</span>
                  ) : null}
                  <span>{commitAction.label}</span>
                </span>
              </span>
            </span>
          )}
        </div>
        <div
          className="swipe-row__surface"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onClickCapture={(event) => {
            if (suppressClick.current) {
              event.stopPropagation();
              event.preventDefault();
              suppressClick.current = false;
            }
          }}
          style={{
            transform: `translateX(${offset}px)`,
            transition: dragging || reduced
              ? "none"
              : `transform 240ms ${bounceEase}`,
          }}
        >
          {children}
        </div>
        <button
          type="button"
          className="swipe-row__toggle"
          aria-expanded={open}
          aria-label={open ? "Close row actions" : "Open row actions"}
          onClick={() => {
            if (open) settle(0, false);
            else settle(sign * reveal, true);
          }}
        >
          {open ? "Close actions" : "Open actions"}
        </button>
        <span className="swipe-row__sr" role="status">
          {open ? "Row actions open" : ""}
        </span>
      </div>
    </div>
  );
}
