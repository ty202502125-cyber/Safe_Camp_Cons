import { useEffect, useId, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import "./ScrollableAnimatedList.css";

const HIDDEN = {
  pop: { opacity: 0, y: 14, scale: 0.8 },
  slide: { opacity: 0, y: 28, scale: 0.98 },
  fade: { opacity: 0, y: 4 },
};

const EASE_OUT = [0.22, 1, 0.36, 1];

function itemKey(item, index) {
  if (item && typeof item === "object") return item.id ?? item.key ?? index;
  return index;
}

function DefaultItem({ item }) {
  const data = typeof item === "string" ? { title: item } : item || {};
  return (
    <div className="sal-tile">
      {(data.image || data.icon) && (
        <span className="sal-lead" aria-hidden="true">
          {data.image ? (
            <img src={data.image} alt="" />
          ) : (
            data.icon
          )}
        </span>
      )}
      <span className="sal-text">
        {data.title && <span className="sal-title">{data.title}</span>}
        {data.description && (
          <span className="sal-description">{data.description}</span>
        )}
      </span>
      {data.meta && <span className="sal-meta">{data.meta}</span>}
    </div>
  );
}

export default function ScrollableAnimatedList({
  items = [],
  onItemSelect,
  renderItem,
  initialSelectedIndex = -1,
  selectOnHover = true,
  enableArrowNavigation = true,
  loop = false,
  animation = "pop",
  animateOnce = false,
  stagger = 0.05,
  showGradients = true,
  fadeSize = 56,
  displayScrollbar = true,
  frame = true,
  theme = "light",
  accentColor,
  radius = 14,
  gap = 8,
  width = "100%",
  maxHeight = 440,
  className = "",
  itemClassName = "",
  style,
  ariaLabel,
}) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/[:]/g, "");
  const [selectedIndexRaw, setSelectedIndex] = useState(() => {
    if (!items.length) return -1;
    return Math.min(Math.max(initialSelectedIndex, -1), items.length - 1);
  });
  const selectedIndex = items.length
    ? Math.min(Math.max(selectedIndexRaw, -1), items.length - 1)
    : -1;
  const kbNavRef = useRef(false);
  const downPosRef = useRef(null);
  const itemRefs = useRef(new Map());
  const hiddenVariant = reduce ? HIDDEN.fade : (HIDDEN[animation] || HIDDEN.pop);

  useEffect(() => {
    if (!kbNavRef.current || selectedIndex < 0) return;
    itemRefs.current
      .get(selectedIndex)
      ?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [selectedIndex, reduce]);

  const choose = (index) => {
    setSelectedIndex(index);
    onItemSelect?.(items[index], index);
  };

  const move = (next) => {
    if (!items.length) return;
    let target = next;
    if (target < 0) target = loop ? items.length - 1 : 0;
    if (target > items.length - 1) target = loop ? 0 : items.length - 1;
    kbNavRef.current = true;
    setSelectedIndex(target);
  };

  const onKeyDown = (event) => {
    if (!enableArrowNavigation) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(selectedIndex < 0 ? 0 : selectedIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(selectedIndex < 0 ? items.length - 1 : selectedIndex - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      move(0);
    } else if (event.key === "End") {
      event.preventDefault();
      move(items.length - 1);
    } else if ((event.key === "Enter" || event.key === " ") && selectedIndex >= 0) {
      event.preventDefault();
      choose(selectedIndex);
    }
  };

  const rootStyle = {
    "--sal-radius": `${radius}px`,
    "--sal-gap": `${gap}px`,
    "--sal-width": typeof width === "number" ? `${width}px` : width,
    "--sal-fade": `${fadeSize}px`,
    ...(accentColor ? { "--sal-accent": accentColor } : null),
    ...style,
  };

  const rootClass = [
    "sal-root",
    frame ? "sal-root--framed" : "",
    theme === "dark" ? "sal-root--dark" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const viewportClass = [
    "sal-viewport",
    showGradients ? "sal-viewport--fade" : "",
    displayScrollbar ? "" : "sal-viewport--bare",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClass} style={rootStyle} data-theme={theme}>
      <div
        className={viewportClass}
        style={{ maxHeight }}
        role="listbox"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-activedescendant={
          selectedIndex >= 0
            ? `${uid}-item-${itemKey(items[selectedIndex], selectedIndex)}`
            : undefined
        }
        onKeyDown={onKeyDown}
        onPointerMove={() => {
          kbNavRef.current = false;
        }}
      >
        <div className="sal-track">
          <AnimatePresence initial={false}>
            {items.map((item, index) => {
              const key = itemKey(item, index);
              const selected = index === selectedIndex;
              return (
                <motion.div
                  key={key}
                  ref={(el) => {
                    if (el) itemRefs.current.set(index, el);
                    else itemRefs.current.delete(index);
                  }}
                  id={`${uid}-item-${key}`}
                  role="option"
                  aria-selected={selected}
                  className={`sal-item${itemClassName ? ` ${itemClassName}` : ""}${selected ? " sal-item--selected" : ""}`}
                  layout
                  initial={hiddenVariant}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.98,
                    transition: { duration: 0.18, ease: EASE_OUT },
                  }}
                  viewport={{ once: animateOnce, amount: 0.5 }}
                  transition={{
                    type: "spring",
                    stiffness: 320,
                    damping: 28,
                    delay: reduce ? 0 : index * stagger,
                  }}
                  onMouseEnter={() => {
                    if (selectOnHover && !kbNavRef.current) {
                      setSelectedIndex(index);
                    }
                  }}
                  onPointerDown={(event) => {
                    downPosRef.current = { x: event.clientX, y: event.clientY };
                  }}
                  onClick={(event) => {
                    setSelectedIndex(index);
                    const start = downPosRef.current;
                    downPosRef.current = null;
                    const dist = start
                      ? Math.hypot(event.clientX - start.x, event.clientY - start.y)
                      : 0;
                    if (dist < 6) choose(index);
                  }}
                >
                  {selected && (
                    <motion.span
                      layoutId={`${uid}-ring`}
                      className="sal-ring"
                      aria-hidden="true"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 500, damping: 42, mass: 0.7 }
                      }
                    />
                  )}
                  {renderItem ? renderItem(item, index, selected) : <DefaultItem item={item} />}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
