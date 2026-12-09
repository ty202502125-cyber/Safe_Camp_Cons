import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useOutsideClick } from "../../hooks/use-outside-click.js";
import "./ExpandableCards.css";

/* ExpandableCards: click a compact card and it morphs open into a
   detailed view (shared-element layout morph + backdrop), Escape or
   outside click closes. Respects prefers-reduced-motion. */
export function CloseIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="xp-close-icon"
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M18 6l-12 12" />
      <path d="M6 6l12 12" />
    </svg>
  );
}

export default function ExpandableCards({
  items = [],
  getId = (item) => item.id,
  renderCollapsed,
  renderExpanded,
  listClassName = "",
  className = "",
  animateItems = false,
}) {
  const [activeId, setActiveId] = useState(null);
  const ref = useRef(null);
  const id = useId();
  const reduce = useReducedMotion();
  const active = items.find((item) => String(getId(item)) === String(activeId)) ?? null;

  const close = useCallback(() => setActiveId(null), []);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") setActiveId(null);
    }
    if (active) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [active]);

  useOutsideClick(ref, close);

  const anim = (props) => (reduce ? {} : props);

  return (
    <div className={`xp-root${className ? ` ${className}` : ""}`}>
      <AnimatePresence>
        {active && (
          <motion.div
            {...anim({
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
            })}
            className="xp-backdrop"
          />
        )}
      </AnimatePresence>
      <div className={listClassName}>
        {items.map((item, index) => {
          const key = `${getId(item)}-${id}`;
          return (
            <motion.div
              {...(animateItems
                ? anim({
                    initial: { opacity: 0, y: 14 },
                    animate: { opacity: 1, y: 0 },
                    transition: {
                      duration: 0.38,
                      delay: Math.min(index * 0.055, 0.28),
                      ease: [0.16, 1, 0.3, 1],
                    },
                  })
                : {})}
              key={key}
              layoutId={reduce ? undefined : `xp-card-${key}`}
              onClick={() => setActiveId(getId(item))}
              className="xp-card"
              role="button"
              tabIndex={0}
              aria-haspopup="dialog"
              aria-label={`Open details`}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setActiveId(getId(item));
                }
              }}
            >
              {renderCollapsed(item, { close })}
            </motion.div>
          );
        })}
      </div>
      <AnimatePresence>
        {active && (
          <div className="xp-modal-wrap">
            <motion.button
              {...anim({
                initial: { opacity: 0 },
                animate: { opacity: 1 },
                exit: { opacity: 0, transition: { duration: 0.05 } },
              })}
              type="button"
              className="xp-modal-close"
              aria-label="Close details"
              onClick={close}
            >
              <CloseIcon />
            </motion.button>
            <motion.div
              layoutId={reduce ? undefined : `xp-card-${getId(active)}-${id}`}
              ref={ref}
              role="dialog"
              aria-modal="true"
              className="xp-modal"
            >
              {renderExpanded(active, { close })}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
