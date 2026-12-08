import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./AnimBarChart.css";

export default function AnimBarChart({
  items = [],
  className = "",
  height: providedHeight,
}) {
  const containerRef = useRef(null);
  const [measuredHeight, setMeasuredHeight] = useState(undefined);
  const height = providedHeight ?? measuredHeight ?? 180;

  useLayoutEffect(() => {
    if (providedHeight !== undefined || !containerRef.current) return undefined;
    const node = containerRef.current;
    const updateHeight = () => setMeasuredHeight(node.offsetHeight);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(node);
    return () => observer.disconnect();
  }, [providedHeight]);

  const [shouldUseValue, setShouldUseValue] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      // Trigger the first animation after mount.
      setShouldUseValue(true);
    }, 250);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`anim-bar-chart ${className}`.trim()}
      style={{ height }}
    >
      {items.map((item, index) => {
        const clampedProgress = Math.min(100, Math.max(0, item.progress));
        const barHeight = shouldUseValue ? (clampedProgress / 100) * height : 0;
        return (
          <div
            className="anim-bar-chart__col"
            key={`${item.label || "bar"}_${index}`}
            title={item.label}
          >
            <div
              className={`anim-bar-chart__bar ${item.barClassName || ""}`.trim()}
              style={{
                height: barHeight,
                transitionDelay: `${index * 35}ms`,
                background: item.color || undefined,
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
