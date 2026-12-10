import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import "./CardStack.css";

// Physics
const TILTS = [0, -2, 1.5, -1];
const SLOT_Y = 9;
const SLOT_SCALE = 0.035;
const MAX_SLOT = TILTS.length - 1;
const MAX_DRAG_ROTATION = 18;
const THROW_VELOCITY = 0.5;
const THROW_DISTANCE = 0.35;
const TAP_SLOP = 5;
const VELOCITY_WINDOW = 90;
const HOME = { k: 420, c: 30 };
const FLIGHT = { k: 150, c: 15 };
const RETURN = { k: 240, c: 26 };
const TOP_Z = 1000;

const STATUS_TONES = {
  open: "#177b4b",
  ongoing: "#2563eb",
  pending: "#b45309",
  completed: "#64748b",
  rejected: "#b5122b",
};
const TAG_TONES = {
  "community service": "#b45309",
  environment: "#177b4b",
  education: "#2563eb",
  "health and wellness": "#b5122b",
};
function toneOf(map, value) {
  return map[String(value || "").trim().toLowerCase()] || null;
}

function slotPose(depth) {
  const d = Math.min(depth, MAX_SLOT);
  return { x: 0, y: d * SLOT_Y, r: TILTS[d] ?? 0, s: 1 - d * SLOT_SCALE };
}
function lerpPose(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, r: a.r + (b.r - a.r) * t, s: a.s + (b.s - a.s) * t };
}
function poseTransform({ x, y, r, s }) {
  return `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;
}
function makeBody(depth) {
  const pose = slotPose(depth);
  return { ...pose, vx: 0, vy: 0, vr: 0, vs: 0, phase: "rest", out: pose, dx: 1, dy: 0, z: null, apexZ: null };
}
function springAxis(value, velocity, target, spring, dt) {
  const accel = -spring.k * (value - target) - spring.c * velocity;
  const v = velocity + accel * dt;
  return [value + v * dt, v];
}
function stepBody(body, target, dt) {
  let spring = HOME;
  if (body.phase === "out") spring = FLIGHT;
  else if (body.phase === "return") spring = RETURN;
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    [body.x, body.vx] = springAxis(body.x, body.vx, target.x, spring, h);
    [body.y, body.vy] = springAxis(body.y, body.vy, target.y, spring, h);
    [body.r, body.vr] = springAxis(body.r, body.vr, target.r, spring, h);
    [body.s, body.vs] = springAxis(body.s, body.vs, target.s, spring, h);
  }
}
function isSettled(body, target) {
  return (
    Math.abs(body.x - target.x) < 0.1 &&
    Math.abs(body.y - target.y) < 0.1 &&
    Math.abs(body.r - target.r) < 0.02 &&
    Math.abs(body.s - target.s) < 0.0005 &&
    Math.abs(body.vx) + Math.abs(body.vy) < 2 &&
    Math.abs(body.vr) < 1 &&
    Math.abs(body.vs) < 0.01
  );
}
function clearance(w, h, ux, uy) {
  const along = Math.min(ux === 0 ? Number.POSITIVE_INFINITY : w / Math.abs(ux), uy === 0 ? Number.POSITIVE_INFINITY : h / Math.abs(uy));
  return along + 24;
}
function releaseVelocity(samples) {
  const last = samples.at(-1);
  const first = samples.find((sample) => last && last.t - sample.t <= VELOCITY_WINDOW);
  if (!(first && last) || last.t - first.t < 8) return { vx: 0, vy: 0 };
  const dt = last.t - first.t;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}
function cardState(phase) {
  if (phase === "drag") return "drag";
  return phase === "rest" ? "rest" : "fly";
}

const EASE_OUT = [0.23, 1, 0.32, 1];
const LAYOUT_SPRING = { type: "spring", duration: 0.45, bounce: 0 };

function ArtContent({ art }) {
  if (typeof art === "string") return <img src={art} alt="" draggable={false} />;
  return art;
}

const ArrowLeft = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);
const ArrowRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);
const XIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

export default function CardStack({
  cards = [],
  accent = "#8b1a1a",
  actionLabel = "View details",
  onAction,
  onChange,
  onOpen,
  details = true,
  className = "",
}) {
  const count = cards.length;
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [openId, setOpenId] = useState(null);
  const reduceMotion = useReducedMotion();

  const orderRef = useRef(order);
  const bodies = useRef(cards.map((_, i) => makeBody(i)));
  const nodes = useRef([]);
  const drag = useRef(null);
  const progress = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const reduced = useRef(false);
  const suppressClick = useRef(false);
  const focusTop = useRef(false);
  const closeRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  reduced.current = reduceMotion === true;

  const write = useCallback((index, depth) => {
    const node = nodes.current[index];
    const body = bodies.current[index];
    if (!(node && body)) return;
    node.style.transform = poseTransform(body);
    node.style.zIndex = String(body.z ?? orderRef.current.length - depth);
    const state = cardState(body.phase);
    if (node.dataset.state !== state) node.dataset.state = state;
  }, []);

  const targetFor = useCallback((body, depth) => {
    if (body.phase === "out") return body.out;
    const pose = slotPose(depth);
    if (depth > 0 && progress.current > 0) return lerpPose(pose, slotPose(depth - 1), progress.current * 0.6);
    return pose;
  }, []);

  const advance = useCallback((index, depth, dt) => {
    const body = bodies.current[index];
    if (!body) return false;
    if (body.phase === "drag") { write(index, depth); return true; }
    if (reduced.current && body.phase === "out") { body.phase = "rest"; body.z = null; }
    const target = targetFor(body, depth);
    if (reduced.current) Object.assign(body, target, { vx: 0, vy: 0, vr: 0, vs: 0 });
    else stepBody(body, target, dt);
    if (body.phase === "out" && body.vx * body.dx + body.vy * body.dy <= 0) { body.phase = "return"; body.z = body.apexZ; }
    const settled = isSettled(body, target);
    if (settled && body.phase !== "out") { body.phase = "rest"; body.z = null; }
    write(index, depth);
    return !settled;
  }, [targetFor, write]);

  const tick = useCallback((now) => {
    const dt = Math.min((now - last.current) / 1000, 1 / 30);
    last.current = now;
    let active = false;
    orderRef.current.forEach((index, depth) => { if (advance(index, depth, dt)) active = true; });
    raf.current = active ? requestAnimationFrame(tick) : 0;
  }, [advance]);

  const kick = useCallback(() => {
    if (raf.current) return;
    last.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    if (orderRef.current.length === count) return;
    const next = Array.from({ length: count }, (_, i) => i);
    bodies.current = next.map((i) => makeBody(i));
    orderRef.current = next;
    setOrder(next);
    setOpenId(null);
    kick();
  }, [count, kick]);

  const commitOrder = useCallback((next) => {
    orderRef.current = next;
    setOrder(next);
    const top = cards[next[0] ?? 0];
    if (top) onChangeRef.current?.(top);
    kick();
  }, [cards, kick]);

  const throwTop = useCallback((vx, vy, fx, fy) => {
    const current = orderRef.current;
    const index = current[0];
    if (index === undefined || current.length < 2) return;
    const body = bodies.current[index];
    const node = nodes.current[index];
    if (!body) return;
    const speed = Math.hypot(vx, vy);
    const rawX = speed > 0.05 ? vx : fx;
    const rawY = speed > 0.05 ? vy : fy;
    const norm = Math.hypot(rawX, rawY) || 1;
    const ux = rawX / norm;
    const uy = rawY / norm;
    const w = node?.offsetWidth ?? 256;
    const h = node?.offsetHeight ?? 320;
    const distance = clearance(w, h, ux, uy) + Math.min(speed * 50, 90);
    const launch = Math.max(speed, 0.9) * 1000;
    body.phase = "out";
    body.dx = ux; body.dy = uy;
    body.out = { x: ux * distance, y: uy * distance, r: Math.max(-40, Math.min(40, body.r + ux * 26)), s: 1 };
    body.vx = ux * launch; body.vy = uy * launch; body.vr += ux * launch * 0.05;
    body.z = TOP_Z; body.apexZ = null;
    commitOrder([...current.slice(1), index]);
  }, [commitOrder]);

  const bringBack = useCallback(() => {
    const current = orderRef.current;
    const index = current.at(-1);
    if (index === undefined || current.length < 2) return;
    const body = bodies.current[index];
    const node = nodes.current[index];
    if (!body) return;
    const ux = -0.97; const uy = -0.24;
    const w = node?.offsetWidth ?? 256;
    const h = node?.offsetHeight ?? 320;
    const distance = clearance(w, h, ux, uy) + 20;
    body.phase = "out"; body.dx = ux; body.dy = uy;
    body.out = { x: ux * distance, y: uy * distance, r: -16, s: 1 };
    body.vx = ux * 1100; body.vy = uy * 1100; body.z = 0; body.apexZ = TOP_Z - 1;
    commitOrder([index, ...current.slice(0, -1)]);
  }, [commitOrder]);

  const cycle = useCallback((direction) => {
    if (direction === 1) throwTop(1.3, -0.35, 1, 0);
    else bringBack();
  }, [throwTop, bringBack]);

  useEffect(() => {
    if (!focusTop.current || openId) return;
    focusTop.current = false;
    const topCard = order[0];
    if (topCard !== undefined) nodes.current[topCard]?.focus({ preventScroll: true });
  }, [order, openId]);

  const closeDetails = useCallback(() => { focusTop.current = true; setOpenId(null); }, []);

  useEffect(() => {
    if (!openId) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => { if (event.key === "Escape") { event.preventDefault(); closeDetails(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId, closeDetails]);

  const handlePointerDown = (event, index) => {
    suppressClick.current = false;
    if (drag.current || orderRef.current[0] !== index) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const body = bodies.current[index];
    if (!body) return;
    const node = event.currentTarget;
    const rect = node.getBoundingClientRect();
    node.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId, index, startX: event.clientX, startY: event.clientY,
      baseX: body.x, baseY: body.y, width: node.offsetWidth,
      lever: event.clientY - rect.top < rect.height / 2 ? 1 : -1, moved: false,
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
    };
  };

  const handlePointerMove = (event) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < TAP_SLOP) return;
      if (event.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        return;
      }
    }
    const body = bodies.current[current.index];
    if (!body) return;
    current.moved = true;
    current.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    if (current.samples.length > 24) current.samples.shift();
    body.phase = "drag";
    body.x = current.baseX + dx; body.y = current.baseY + dy; body.s = 1;
    body.r = Math.max(-1, Math.min(1, body.x / current.width)) * MAX_DRAG_ROTATION * current.lever;
    body.vx = 0; body.vy = 0; body.vr = 0; body.vs = 0;
    progress.current = Math.min(Math.hypot(body.x, body.y) / (current.width * THROW_DISTANCE), 1);
    kick();
  };

  const handlePointerUp = (event, cancelled = false) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    progress.current = 0;
    const body = bodies.current[current.index];
    if (!(body && current.moved)) { kick(); return; }
    if (cancelled) { body.phase = "rest"; kick(); return; }
    suppressClick.current = true;
    const { vx, vy } = releaseVelocity(current.samples);
    const speed = Math.hypot(vx, vy);
    const distance = Math.hypot(body.x, body.y);
    const heading = distance > 0 ? (vx * body.x + vy * body.y) / distance : 0;
    const fast = speed > THROW_VELOCITY && heading > -0.2;
    const far = distance > current.width * THROW_DISTANCE && heading > -0.3;
    if (fast || far) { throwTop(vx, vy, body.x / (distance || 1), body.y / (distance || 1)); return; }
    body.phase = "rest";
    body.vx = vx * 1000; body.vy = vy * 1000;
    body.vr = ((vx * 1000) / current.width) * MAX_DRAG_ROTATION * current.lever;
    kick();
  };

  const handleKeyDown = (event) => {
    suppressClick.current = false;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); focusTop.current = true; cycle(1); }
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); focusTop.current = true; cycle(-1); }
  };

  if (!count) return null;
  const topIndex = order[0] ?? 0;
  const top = cards[topIndex];
  const open = openId ? cards.find((card) => card.id === openId) : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className={`deck-stack${className ? ` ${className}` : ""}`} style={{ "--deck-accent": accent }}>
        <section
          aria-label="Card deck. Drag a card away or use the arrow keys to cycle."
          className="deck-cards"
          inert={Boolean(open)}
        >
          {cards.map((card, index) => {
            const depth = order.indexOf(index);
            const isTop = depth === 0;
            const isOpen = openId === card.id;
            const statusTone = toneOf(STATUS_TONES, card.price);
            const tagTone = toneOf(TAG_TONES, card.tag);
            const frontSpecs = (card.specs || [])
              .filter((spec) => spec.label !== "Status")
              .slice(0, 3);
            return (
              <button
                aria-label={`${card.title}, ${card.subtitle}. Open details`}
                className={`deck-card${isTop ? " is-top" : ""}${isOpen ? " is-open" : ""}`}
                data-state="rest"
                inert={!isTop}
                key={card.id}
                onClick={() => {
                  if (suppressClick.current) { suppressClick.current = false; return; }
                  if (orderRef.current[0] !== index) return;
                  if (!details) return;
                  if (onOpen) onOpen(card);
                  else setOpenId(card.id);
                }}
                onKeyDown={handleKeyDown}
                onLostPointerCapture={(event) => handlePointerUp(event, true)}
                onPointerCancel={(event) => handlePointerUp(event, true)}
                onPointerDown={(event) => handlePointerDown(event, index)}
                onPointerMove={handlePointerMove}
                onPointerUp={(event) => handlePointerUp(event)}
                ref={(node) => { nodes.current[index] = node; }}
                style={{ transform: poseTransform(slotPose(index)), zIndex: count - index }}
                tabIndex={isTop ? 0 : -1}
                type="button"
              >
                {!isOpen && (
                  <motion.span className="deck-card-inner" layoutDependency={openId} layoutId={`deck-${card.id}`} style={{ "--deck-status": statusTone || "var(--deck-accent, #8b1a1a)" }} transition={LAYOUT_SPRING}>
                    <motion.span className="deck-art" layoutDependency={openId} layoutId={`deck-art-${card.id}`} transition={LAYOUT_SPRING}>
                      <ArtContent art={card.art} />
                    </motion.span>
                    <span className="deck-card-meta">
                      <span className="deck-card-meta-top">
                        {card.tag && (
                          <span className="deck-card-tag" style={{ "--deck-tag": tagTone || "#8494a7" }}>
                            <i aria-hidden="true" />
                            {card.tag}
                          </span>
                        )}
                        {card.price && <span className="deck-card-price">{card.price}</span>}
                      </span>
                      <span className="deck-card-title">{card.title}</span>
                      <span className="deck-card-sub">{card.subtitle}</span>
                      {frontSpecs.length > 0 && (
                        <span className="deck-card-specs">
                          {frontSpecs.map((spec) => (
                            <span className="deck-card-spec" key={spec.label}>
                              <b>{spec.value}</b>
                              <small>{spec.label}</small>
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </motion.span>
                )}
              </button>
            );
          })}
        </section>

        <div className="deck-nav" inert={Boolean(open)}>
          <button aria-label="Previous card" className="deck-nav-btn" onClick={() => cycle(-1)} type="button"><ArrowLeft /></button>
          <p aria-live="polite" className="deck-counter">
            <span className="deck-counter-num">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.strong
                  key={topIndex}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: EASE_OUT }}
                >
                  {String(topIndex + 1).padStart(2, "0")}
                </motion.strong>
              </AnimatePresence>
            </span>{" "}
            / {String(count).padStart(2, "0")}
            <span className="deck-sr">: {top?.title}</span>
          </p>
          <button aria-label="Next card" className="deck-nav-btn" onClick={() => cycle(1)} type="button"><ArrowRight /></button>
        </div>

        <div className="deck-progress" aria-hidden="true">
          <motion.span
            animate={{ width: `${((topIndex + 1) / count) * 100}%` }}
            initial={false}
            transition={{ type: "spring", stiffness: 240, damping: 30 }}
          />
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              animate={{ opacity: 1 }}
              className="deck-overlay"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              onClick={(event) => { if (event.target === event.currentTarget) closeDetails(); }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              <motion.div
                aria-label={open.title}
                aria-modal="true"
                className="deck-dialog"
                style={{ "--deck-status": toneOf(STATUS_TONES, open.price) || "var(--deck-accent, #8b1a1a)" }}
                layoutDependency={openId}
                layoutId={`deck-${open.id}`}
                role="dialog"
                transition={LAYOUT_SPRING}
              >
                <motion.div className="deck-dialog-art" layoutDependency={openId} layoutId={`deck-art-${open.id}`} transition={LAYOUT_SPRING}>
                  <ArtContent art={open.art} />
                </motion.div>
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="deck-dialog-body"
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  initial={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.25, delay: 0.08, ease: EASE_OUT }}
                >
                  <div className="deck-dialog-head">
                    <h3>{open.title}</h3>
                    {open.price && <span>{open.price}</span>}
                  </div>
                  <p className="deck-dialog-sub">{open.subtitle}</p>
                  <p className="deck-dialog-desc">{open.description}</p>
                  <dl className="deck-specs">
                    {(open.specs || []).map((spec) => (
                      <div className="deck-spec" key={spec.label}>
                        <dt>{spec.label}</dt>
                        <dd>{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <button className="deck-action" onClick={() => onAction?.(open)} type="button">{actionLabel}</button>
                </motion.div>
                <button aria-label="Close details" className="deck-close" onClick={closeDetails} ref={closeRef} type="button">
                  <XIcon />
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
