import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  DashboardSquare02Icon,
  GraduationCapIcon,
  Medal01Icon,
  UserIcon,
  Clock01Icon,
  Logout01Icon,
  Menu01Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import { Logo } from "../common/SharedUi.jsx";

const items = [
  { label: "Home", icon: DashboardSquare02Icon },
  { label: "Activities", icon: Activity01Icon },
  { label: "Mandatory", icon: Medal01Icon },
  { label: "My Enrollments", icon: GraduationCapIcon },
  { label: "Hours & Certificate", icon: Clock01Icon },
  { label: "My Profile", icon: UserIcon },
];

export function StudentMobileNav({ page, setPage, logout }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const closeOnOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutside);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutside);
    };
  }, [open]);

  const select = (label) => {
    setPage(label);
    setOpen(false);
  };

  return (
    <div className="student-mobile-nav noprint" ref={rootRef}>
      <div className="student-mobile-nav-bar">
        <button
          type="button"
          className="student-mobile-nav-brand"
          aria-label="Go to Home"
          onClick={() => select("Home")}
        >
          <Logo />
          <span>
            <b>Campus Serve</b>
            <small>Student Portal</small>
          </span>
        </button>
        <button
          type="button"
          className={`student-mobile-nav-toggle${open ? " is-open" : ""}`}
          aria-expanded={open}
          aria-controls="student-mobile-nav-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <HugeiconsIcon
            icon={open ? Cancel01Icon : Menu01Icon}
            size={18}
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{open ? "Close" : "Menu"}</span>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="student-mobile-nav-menu"
            className="student-mobile-nav-menu"
            initial={reduceMotion ? false : { opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="student-mobile-nav-current">
              <span>Currently viewing</span>
              <b>{page}</b>
            </div>
            <div className="student-mobile-nav-links">
              {items.map(({ label, icon }) => (
                <button
                  type="button"
                  key={label}
                  className={`student-mobile-nav-link${page === label ? " is-active" : ""}`}
                  aria-current={page === label ? "page" : undefined}
                  onClick={() => select(label)}
                >
                  <HugeiconsIcon icon={icon} size={18} strokeWidth={1.8} aria-hidden="true" />
                  <span>{label}</span>
                  {page === label && <i aria-hidden="true" />}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="student-mobile-nav-logout"
              onClick={logout}
            >
              <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>Log out</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

