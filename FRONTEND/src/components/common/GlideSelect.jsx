import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import "./GlideSelect.css";

const SIZES = { sm: [28, 26, 12], md: [34, 30, 13], lg: [42, 38, 14] };

const normalize = (option) =>
  typeof option === "string" ? { value: option, label: option } : option;

export default function GlideSelect({
  options = [], value, defaultValue = "", onChange, placeholder = "Select…",
  name,
  showTags = true, accentColor = "var(--c)", surfaceColor = "var(--field)",
  highlightColor = "var(--soft)", textColor = "var(--ink)", size = "md",
  radius = 10, menuWidth = 190, placement = "bottom", align = "left",
  disabled = false, ariaLabel = "Select", className = "",
}) {
  const items = options.map(normalize);
  const [inner, setInner] = useState(defaultValue);
  const current = value === undefined ? inner : value;
  const selected = items.findIndex((item) => String(item.value) === String(current));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selected >= 0 ? selected : 0);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();
  const [chip, row, font] = SIZES[size] || SIZES.md;

  useEffect(() => {
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close, true);
    return () => document.removeEventListener("pointerdown", close, true);
  }, []);

  useLayoutEffect(() => {
    if (open) menuRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const choose = (index) => {
    const item = items[index];
    if (!item) return;
    if (value === undefined) setInner(item.value);
    onChange?.(item.value, item);
    setOpen(false);
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    if (!open && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      setActive(selected >= 0 ? selected : 0);
      setOpen(true);
      return;
    }
    if (!open) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, Math.min(items.length - 1, index + (event.key === "ArrowDown" ? 1 : -1))));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : Math.max(0, items.length - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const selectedItem = selected >= 0 ? items[selected] : null;
  return (
    <div
      ref={rootRef}
      className={`glide-select ${className}`}
      data-open={open ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      style={{ "--gs-accent": accentColor, "--gs-surface": surfaceColor, "--gs-highlight": highlightColor, "--gs-text": textColor, "--gs-chip": `${chip}px`, "--gs-row": `${row}px`, "--gs-font": `${font}px`, "--gs-menu-w": `${menuWidth}px`, "--gs-radius": `${radius}px` }}
    >
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        className="glide-select__trigger"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={id}
        disabled={disabled}
        onClick={() => setOpen((state) => !state)}
        onKeyDown={onKeyDown}
      >
        <span className="glide-select__label" data-empty={!selectedItem || undefined}>
          {selectedItem?.label || placeholder}
        </span>
        {showTags && selectedItem?.tag && <small className="glide-select__tag">{selectedItem.tag}</small>}
        <span className="glide-select__chevron" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div ref={menuRef} id={id} className="glide-select__menu" data-side={placement} data-align={align}>
          <div className="glide-select__list" role="listbox" aria-label={ariaLabel}>
            <span className="glide-select__pill" style={{ transform: `translateY(${active * (row + 1)}px)` }} />
            {items.map((item, index) => (
              <button
                type="button"
                key={`${item.value}-${index}`}
                className="glide-select__option"
                data-index={index}
                role="option"
                aria-selected={String(item.value) === String(current)}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
              >
                <span className="glide-select__name">{item.label}</span>
                {showTags && item.tag && <small className="glide-select__tag">{item.tag}</small>}
                <span className="glide-select__check" aria-hidden="true">{String(item.value) === String(current) ? "✓" : ""}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
