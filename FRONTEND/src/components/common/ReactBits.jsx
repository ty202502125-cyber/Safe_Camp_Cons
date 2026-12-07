import { useEffect, useRef, useState } from "react";

/* ReactBits-style primitives, adapted to this stack (plain CSS, no
   framer-motion/Tailwind). CountUp animates a number from its current
   value to the target with an ease-out curve whenever the value
   changes; BlurText reveals words with a staggered blur/rise. Both
   render instantly under prefers-reduced-motion. */

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export function CountUp({
  value,
  duration = 900,
  format = (n) => Math.round(n).toLocaleString("en-US"),
  className = "",
}) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(0);
  const displayRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const from = displayRef.current;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced || from === target || duration <= 0) {
      displayRef.current = target;
      setDisplay(target);
      return undefined;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const current = from + (target - from) * easeOutCubic(t);
      displayRef.current = current;
      setDisplay(current);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return <span className={`rb-count${className ? ` ${className}` : ""}`}>{format(display)}</span>;
}

export function BlurText({ text, className = "", delay = 55 }) {
  const words = String(text).split(" ").filter(Boolean);
  return (
    <span
      className={`rb-blur${className ? ` ${className}` : ""}`}
      aria-label={text}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="rb-blur-word"
          style={{ animationDelay: `${idx * delay}ms` }}
          aria-hidden="true"
        >
          {word}
          {idx < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );
}
