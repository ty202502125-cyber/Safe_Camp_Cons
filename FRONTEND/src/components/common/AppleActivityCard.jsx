import { animate, MotionConfig, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import "./AppleActivityCard.css";

const EASE_OUT = [0.23, 1, 0.32, 1];
const STROKE = 16;
const STAGGER = 0.18;
const DRAW_S = 1.2;
const OVER_S = 0.6;
const MAX_LAPS = 3;

const ratioOf = (data) => (data.target > 0 ? Math.min(Math.max(data.current / data.target, 0), MAX_LAPS) : 0);
const drawSeconds = (ratio) => DRAW_S + OVER_S * Math.min(Math.max(ratio - 1, 0), 1);

function paintRing(nodes, data, p, ratio) {
  const radius = (data.size - STROKE) / 2;
  const circumference = radius * 2 * Math.PI;
  nodes.base?.setAttribute("stroke-dashoffset", `${(1 - Math.min(p, 1)) * circumference}`);
  const over = p > 1;
  const rest = over ? (p - Math.floor(p) || 1) : 0;
  if (nodes.lap) {
    nodes.lap.setAttribute("stroke-dashoffset", `${(1 - rest) * circumference}`);
    nodes.lap.style.opacity = over ? "1" : "0";
  }
  if (nodes.cap) { nodes.cap.style.transform = `rotate(${rest * 360}deg)`; nodes.cap.style.opacity = over ? "1" : "0"; }
  if (nodes.count) nodes.count.textContent = p >= ratio ? `${data.current}` : `${Math.round((p / ratio) * data.current)}`;
}

function CircleProgress({ data, index, inView, reduceMotion, dimmed, onActive, countRef }) {
  const radius = (data.size - STROKE) / 2;
  const circumference = radius * 2 * Math.PI;
  const center = data.size / 2;
  const ratio = ratioOf(data);
  const progressLabel = `${data.label}: ${data.current} of ${data.target} ${data.unit}, ${Math.round(ratio * 100)}%`;
  const gradientId = useId();
  const shadowId = useId();
  const nodes = useRef({ base: null, lap: null, cap: null, pulse: null, count: null });
  const shown = useRef(null);
  const { size, current } = data;

  useEffect(() => {
    if (!inView) return;
    const ringNodes = { ...nodes.current, count: countRef.current };
    const ring = { size, current };
    if (reduceMotion || ratio === 0) { paintRing(ringNodes, ring, ratio, ratio); shown.current = ratio; return; }
    const from = shown.current;
    if (from === null) paintRing(ringNodes, ring, 0, ratio);
    let pulsed = (from ?? 0) >= 1;
    const controls = animate(from ?? 0, ratio, {
      duration: drawSeconds(ratio),
      delay: from === null ? index * STAGGER : 0,
      ease: EASE_OUT,
      onUpdate: (p) => {
        shown.current = p;
        paintRing(ringNodes, ring, p, ratio);
        if (!pulsed && p >= 1) {
          pulsed = true;
          ringNodes.pulse?.animate([{ transform: "scale(1)", opacity: 0.6 }, { transform: "scale(2.4)", opacity: 0 }], { duration: 560, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
        }
      },
    });
    return () => controls.stop();
  }, [inView, reduceMotion, size, current, ratio, index, countRef]);

  return (
    <motion.div animate={inView ? { opacity: 1, transform: "scale(1)" } : undefined} className="apple-ring-wrap" initial={{ opacity: 0, transform: "scale(0.96)" }} transition={{ duration: 0.3, delay: index * STAGGER, ease: EASE_OUT }}>
      <svg aria-label={progressLabel} className={`apple-ring-svg${dimmed ? " is-dim" : ""}`} height={data.size} onBlur={() => onActive(false)} onFocus={() => onActive(true)} role="img"
        style={{ "--ring": data.color, "--ring-end": data.colorEnd, transform: "rotate(-90deg)" }} tabIndex={0} viewBox={`0 0 ${data.size} ${data.size}`} width={data.size}>
        <title>{progressLabel}</title>
        <defs>
          <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
            <stop offset="0%" stopColor={data.color} />
            <stop offset="100%" stopColor={data.colorEnd} />
          </linearGradient>
          <filter height="300%" id={shadowId} width="300%" x="-100%" y="-100%">
            <feDropShadow dx="0" dy="-2.5" floodColor="#000" floodOpacity="0.5" stdDeviation="2" />
          </filter>
        </defs>
        <circle className="apple-ring-track" cx={center} cy={center} fill="none" onPointerEnter={(event) => { if (event.pointerType === "mouse") onActive(true); }} onPointerLeave={() => onActive(false)} pointerEvents="stroke" r={radius} stroke="currentColor" strokeWidth={STROKE} />
        <circle cx={center} cy={center} fill="none" pointerEvents="none" r={radius} ref={(node) => { nodes.current.base = node; }} stroke={`url(#${gradientId})`} strokeDasharray={circumference} strokeDashoffset={circumference} strokeLinecap="round" strokeWidth={STROKE} />
        <circle cx={center} cy={center} fill="none" pointerEvents="none" r={radius} ref={(node) => { nodes.current.lap = node; }} strokeDasharray={circumference} strokeDashoffset={circumference} strokeLinecap="round" strokeWidth={STROKE} style={{ opacity: 0, stroke: data.colorEnd }} />
        <g pointerEvents="none" ref={(node) => { nodes.current.cap = node; }} style={{ opacity: 0, transformBox: "view-box", transformOrigin: "center" }}>
          <circle cx={center + radius} cy={center} filter={`url(#${shadowId})`} r={STROKE / 2} style={{ fill: data.colorEnd }} />
        </g>
        <circle cx={center + radius} cy={center} fill="none" pointerEvents="none" r={STROKE / 2} ref={(node) => { nodes.current.pulse = node; }} strokeWidth={2} style={{ opacity: 0, stroke: data.colorEnd, transformBox: "fill-box", transformOrigin: "center" }} />
      </svg>
    </motion.div>
  );
}

function DetailedActivityInfo({ activities, inView, active, onActive, countRefs }) {
  return (
    <motion.ul animate={inView ? { opacity: 1, transform: "translateX(0px)" } : undefined} className="apple-legend" initial={{ opacity: 0, transform: "translateX(16px)" }} transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT }}>
      {activities.map((activity, index) => (
        <li className={`apple-legend-item${active !== null && active !== index ? " is-dim" : ""}`} key={activity.label}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") onActive(index); }} onPointerLeave={() => onActive(null)}>
          <span className="apple-legend-label">{activity.label}</span>
          <span className="apple-legend-value" style={{ "--activity-color": activity.color }} aria-label={`${activity.current} of ${activity.target} ${activity.unit}`}>
            <span ref={(node) => { const slot = countRefs[index]; if (slot) slot.current = node; }}>{activity.current}</span>
            <span className="apple-legend-sep">/</span>
            <span className="apple-legend-target">{activity.target}</span>
            <span className="apple-legend-unit">{activity.unit}</span>
          </span>
        </li>
      ))}
    </motion.ul>
  );
}

export default function AppleActivityCard({ title = "Activity Rings", titleAs = "h2", activities = [], className = "" }) {
  const ref = useRef(null);
  const Heading = motion[titleAs] || motion.h2;
  const boxSize = activities.length ? Math.max(...activities.map((activity) => activity.size)) : 0;
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduceMotion = useReducedMotion() ?? false;
  const [active, setActive] = useState(null);
  const countRefs = useRef([]);
  countRefs.current = activities.map((_, index) => countRefs.current[index] ?? { current: null });

  return (
    <div className={`apple-activity${className ? ` ${className}` : ""}`} ref={ref}>
      <MotionConfig reducedMotion="user">
        <div className="apple-activity-inner">
          <Heading animate={inView ? { opacity: 1, transform: "translateY(0px)" } : undefined} className="apple-activity-title" initial={{ opacity: 0, transform: "translateY(-12px)" }} transition={{ duration: 0.5, ease: EASE_OUT }}>
            {title}
          </Heading>
          <div className="apple-activity-row">
            <div className="apple-rings" style={{ width: boxSize, height: boxSize }}>
              {activities.map((activity, index) => (
                <CircleProgress key={activity.label} countRef={countRefs.current[index]} data={activity} dimmed={active !== null && active !== index} index={index} inView={inView}
                  onActive={(on) => setActive((prev) => { if (on) return index; return prev === index ? null : prev; })} reduceMotion={reduceMotion} />
              ))}
            </div>
            <DetailedActivityInfo active={active} activities={activities} countRefs={countRefs.current} inView={inView} onActive={setActive} />
          </div>
        </div>
      </MotionConfig>
    </div>
  );
}
