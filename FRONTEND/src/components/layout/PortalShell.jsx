import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Activity01Icon,
  Analytics02Icon,
  Building02Icon,
  Calendar02Icon,
  CheckmarkBadge01Icon,
  Clock01Icon,
  DashboardSquare02Icon,
  GraduationCapIcon,
  Medal01Icon,
  ShieldUserIcon,
  Ticket01Icon,
  TimelineEventIcon,
  UsersIcon,
} from "@hugeicons/core-free-icons";
import { Logo, ThemeToggle } from "../common/SharedUi.jsx";
import { displayName, initials } from "../../utils/appUtils.jsx";

const navKey = (label) =>
  label
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w[0] || ""))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const navIcons = {
  Overview: DashboardSquare02Icon,
  Dashboard: DashboardSquare02Icon,
  Approvals: CheckmarkBadge01Icon,
  "Academic Years": Calendar02Icon,
  "School Events": TimelineEventIcon,
  "Colleges & Offices": Building02Icon,
  "Admin Accounts": ShieldUserIcon,
  Monitoring: Activity01Icon,
  "Reports & Analytics": Analytics02Icon,
  Students: GraduationCapIcon,
  "My Activities": Activity01Icon,
  Mandatory: Medal01Icon,
  Registrations: Ticket01Icon,
  "Attendance & Hours": Clock01Icon,
  "Student Accounts": UsersIcon,
};

const navAccents = {
  Overview: "#3b82c4",
  Dashboard: "#3b82c4",
  Approvals: "#d7193f",
  "Academic Years": "#b07a1e",
  "School Events": "#9a63b8",
  "Colleges & Offices": "#2a7f8f",
  "Admin Accounts": "#64748b",
  Monitoring: "#c2701d",
  "Reports & Analytics": "#1f8f4d",
  Students: "#d14d7e",
  "My Activities": "#7c5cd6",
  Mandatory: "#e0aa3e",
  Registrations: "#d7193f",
  "Attendance & Hours": "#2a7f8f",
  "Student Accounts": "#1f8f4d",
};

export function Shell({ d, nav, page, setPage, children }) {
  const u = d.me,
    sa = u.role === "Super Admin";
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("campusserve:side-collapsed") === "1";
    } catch {
      return false;
    }
  });
  const navRef = useRef(null);
  const [indicator, setIndicator] = useState({ top: 0, height: 0, ready: false });

  // Remember the desktop collapse preference across visits.
  useEffect(() => {
    try {
      localStorage.setItem("campusserve:side-collapsed", collapsed ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, [collapsed]);

  // Lock body scroll while the drawer is open; close with Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // Super Admin: sliding active indicator for the sidebar nav.
  useEffect(() => {
    if (!sa) return;
    const navEl = navRef.current;
    if (!navEl) return;

    const sync = () => {
      const active = navEl.querySelector(".ni.on");
      if (!active) {
        setIndicator((s) => ({ ...s, ready: false }));
        return;
      }
      const navRect = navEl.getBoundingClientRect();
      const rect = active.getBoundingClientRect();
      setIndicator({
        top: rect.top - navRect.top,
        height: rect.height,
        ready: true,
      });
    };

    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sa, page, menuOpen, nav, collapsed]);

  const goTo = (target) => {
    setPage(target);
    setMenuOpen(false);
  };

  const sideNav = nav.filter(([label]) => label !== "My Profile");

  return (
    <div className="app">
      <button
        type="button"
        className={`side-backdrop${menuOpen ? " show" : ""}`}
        aria-label="Close menu"
        tabIndex={menuOpen ? 0 : -1}
        onClick={() => setMenuOpen(false)}
      />
      <aside
        className={`side${sa ? " sa" : ""}${menuOpen ? " open" : ""}${collapsed ? " collapsed" : ""}`}
      >
        <button
          type="button"
          className="brand brand-link"
          aria-label="Go to dashboard"
          onClick={() => goTo(sa ? "Overview" : "Dashboard")}
        >
          <Logo />
          <span className="brand-text">
            <b>Campus Serve</b>
            <small>{u.role} Portal</small>
          </span>
        </button>
        <button
          type="button"
          className="prof profile-link"
          title="Open my profile"
          onClick={() => goTo("My Profile")}
        >
          <span className="av">
            {u.avatarData ? (
              <img src={u.avatarData} alt="" className="av-photo" />
            ) : (
              initials(u)
            )}
          </span>
          <span className="prof-text">
            <b>{displayName(u)}</b>
            <small>{u.college}</small>
          </span>
        </button>
        <nav className={`nav${sa ? " nav-sa-animated" : ""}`} ref={navRef}>
          <span className="nh">WORKSPACE</span>
          {sa && (
            <span
              className={`nav-indicator${indicator.ready ? " ready" : ""}`}
              aria-hidden="true"
              style={{ transform: `translateY(${indicator.top}px)`, height: indicator.height || undefined }}
            />
          )}
          {sideNav.map(([label, count], i) => (
            <button
              key={label}
              type="button"
              className={`ni${page === label ? " on" : ""}${count > 0 ? " has-count" : ""}`}
              style={{ "--nav-i": i, "--ni-accent": navAccents[label] }}
              title={label}
              onClick={() => goTo(label)}
            >
              <span className="ni-key" aria-hidden="true">
                {navIcons[label] ? (
                  <HugeiconsIcon
                    icon={navIcons[label]}
                    size={18}
                    strokeWidth={1.8}
                  />
                ) : (
                  navKey(label)
                )}
              </span>
              <span className="ni-label">{label}</span>
              {count > 0 && <em>{count}</em>}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="side-collapse"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((v) => !v)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14.5 6.5 8 12l6.5 5.5" />
          </svg>
          <span className="side-collapse-label">
            {collapsed ? "Expand" : "Collapse"}
          </span>
        </button>
        <div className="sb">
          <button
            type="button"
            className="btn out sm full logout-btn"
            style={{ marginTop: 12 }}
            onClick={d.logout}
            title="Log out"
          >
            <svg
              className="logout-ic"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            <span className="logout-label">Log out</span>
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="top">
          <button
            type="button"
            className="menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <div className="top-title">
            <div className="bc">
              Campus Serve / {u.role} / {page}
            </div>
            <h1>{page}</h1>
          </div>
          <div className="tr">
            <ThemeToggle theme={d.theme} setTheme={d.setTheme} />
            <button
              type="button"
              className="av avbtn"
              title="Open my profile"
              aria-label="Open my profile"
              onClick={() => goTo("My Profile")}
            >
              {u.avatarData ? (
                <img src={u.avatarData} alt="" className="av-photo" />
              ) : (
                initials(u)
              )}
            </button>
          </div>
        </header>
        <div className="page-enter" key={page}>
          {children}
        </div>
        <footer className="foot">
          <span>Campus Serve</span>
          <span>
            Western Mindanao State University A� {new Date().getFullYear()}
          </span>
        </footer>
      </main>
    </div>
  );
}

/* ---------- profile (all roles) ---------- */
