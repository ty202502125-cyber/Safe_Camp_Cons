import { useEffect, useRef } from "react";
import "./MagicBento.css";

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

const chartPoints = "0,42 12,35 24,39 36,22 48,29 60,17 72,21 84,9 96,14 108,3";

function MagicBentoVisual({ type = "chart", tone }) {
  if (type === "bars") {
    return (
      <div className="magic-bento__bars" aria-hidden="true">
        {[34, 52, 44, 71, 58, 88].map((height, index) => (
          <i key={index} style={{ height: `${height}%`, "--i": index, background: index === 5 ? tone : undefined }} />
        ))}
      </div>
    );
  }

  if (type === "funnel") {
    return (
      <div className="magic-bento__funnel" aria-hidden="true">
        <i /><i /><i /><i />
      </div>
    );
  }

  return (
    <svg className="magic-bento__sparkline" viewBox="0 0 108 48" preserveAspectRatio="none" aria-hidden="true">
      <path className="magic-bento__spark-fill" d={`M${chartPoints} L108,48 L0,48 Z`} />
      <polyline points={chartPoints} pathLength="1" />
    </svg>
  );
}

export function MagicBentoCard({ children, className = "", tone = "rose" }) {
  return (
    <article className={`magic-bento__card magic-bento__card--custom magic-bento__card--${tone} ${className}`} data-mb-card>
      {children}
    </article>
  );
}

export default function MagicBento({ items = [], children, className = "" }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) root.dataset.motion = "true";

    const onMove = (event) => {
      const card = event.target.closest("[data-mb-card]");
      if (!card || !root.contains(card)) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mb-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--mb-y", `${event.clientY - rect.top}px`);
      card.dataset.active = "true";
    };

    const onLeave = (event) => {
      const card = event.target.closest("[data-mb-card]");
      if (card && !card.contains(event.relatedTarget)) delete card.dataset.active;
    };

    const onClick = (event) => {
      const card = event.target.closest("[data-mb-card]");
      if (!card || !root.contains(card) || reduced) return;
      const rect = card.getBoundingClientRect();
      const wave = document.createElement("span");
      wave.className = "magic-bento__wave";
      wave.style.left = `${event.clientX - rect.left}px`;
      wave.style.top = `${event.clientY - rect.top}px`;
      card.appendChild(wave);
      wave.addEventListener("animationend", () => wave.remove(), { once: true });
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerout", onLeave);
    root.addEventListener("click", onClick);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerout", onLeave);
      root.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <div ref={rootRef} className={`magic-bento ${className}`}>
      {children}
      {items.map((item, index) => {
        const progress = item.progress == null ? null : clamp(Number(item.progress) || 0, 0, 100);
        return (
          <article
            className={`magic-bento__card magic-bento__card--${item.tone || "rose"}`}
            data-mb-card
            key={item.label}
            style={{ "--mb-delay": `${Math.min(index * 55, 330)}ms` }}
            onClick={item.onClick}
          >
            <div className="magic-bento__card-content">
              <MagicBentoVisual type={item.visual} tone={`var(--mb-accent)`} />
              <div className="magic-bento__label-row">
                <span className="magic-bento__dot" aria-hidden="true" />
                <span>{item.label}</span>
              </div>
              <strong className="magic-bento__value">{item.value}</strong>
              <span className="magic-bento__hint">{item.hint}</span>
              {progress != null && (
                <span className="magic-bento__progress" aria-label={`${item.label}: ${Math.round(progress)}%`}>
                  <span style={{ width: `${progress}%` }} />
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
