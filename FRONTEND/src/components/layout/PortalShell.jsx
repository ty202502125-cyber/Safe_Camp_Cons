import { useEffect, useState } from "react";
import { IMG } from "../../data/appData.js";
import { Logo, ThemeToggle } from "../common/SharedUi.jsx";
import { displayName, initials } from "../../utils/appUtils.jsx";
import StaggeredMenu from "../common/StaggeredMenu.jsx";

export function Shell({ d, nav, page, setPage, children }) {
  const u = d.me,
    sa = u.role === "Super Admin";
  const [menuOpen, setMenuOpen] = useState(false);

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

  const goTo = (target) => {
    setPage(target);
    setMenuOpen(false);
  };

  const menuItems = [
    ...nav.map(([label]) => ({
      label,
      ariaLabel: `Go to ${label}`,
      link: "#",
      onClick: () => goTo(label),
    })),
    { label: "My Profile", ariaLabel: "Open my profile", link: "#", onClick: () => goTo("My Profile") },
    { label: "Log out", ariaLabel: "Log out", link: "#", onClick: () => d.logout() },
  ];

  return (
    <div className="app">
      {sa && (
        <StaggeredMenu
          position="right"
          isFixed
          items={menuItems}
          socialItems={[]}
          displaySocials={false}
          displayItemNumbering={true}
          menuButtonColor="var(--ink, #1f2937)"
          openMenuButtonColor="#111111"
          changeMenuColorOnOpen={true}
          colors={["#7a1f1f", "#b91c1c"]}
          logo={<span />}
          accentColor="#8b1a1a"
        />
      )}
      {!sa && (
        <button
          type="button"
          className={`side-backdrop${menuOpen ? " show" : ""}`}
          aria-label="Close menu"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
        />
      )}
      {!sa && (
      <aside className={`side${sa ? " sa" : ""}${menuOpen ? " open" : ""}`}>
        <button
          type="button"
          className="brand brand-link"
          aria-label="Go to dashboard"
          onClick={() => goTo(sa ? "Overview" : "Dashboard")}
        >
          <Logo />
          <span>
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
          <span>
            <b>{displayName(u)}</b>
            <small>{u.college}</small>
          </span>
        </button>
        <nav className="nav">
          <span className="nh">WORKSPACE</span>
          {nav.map(([label, count]) => (
            <button
              key={label}
              type="button"
              className={`ni ${page === label ? "on" : ""}`}
              onClick={() => goTo(label)}
            >
              {label}
              {count > 0 && <em>{count}</em>}
            </button>
          ))}
        </nav>
        <div className="sb">
          <div
            className="sidepic"
            style={{ backgroundImage: `url(${IMG.campus})` }}
          >
            <b>Make an impact</b>
            <small>Every activity is a step toward a stronger community.</small>
          </div>
          <button
            type="button"
            className="btn out sm full"
            style={{ marginTop: 12 }}
            onClick={d.logout}
          >
            Log out
          </button>
        </div>
      </aside>
      )}
      <main className="main">
        <header className="top">
          {!sa && (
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
          )}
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
            Western Mindanao State University · {new Date().getFullYear()}
          </span>
        </footer>
      </main>
    </div>
  );
}

/* ---------- profile (all roles) ---------- */
