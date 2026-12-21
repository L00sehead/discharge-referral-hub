import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

const navigation = [
  { to: "/today", label: "Today" },
  { to: "/queues", label: "Queues" },
  { to: "/new", label: "New referral" },
  { to: "/lead", label: "Shift lead" },
  { to: "/insights", label: "Insights" },
  { to: "/approach", label: "The approach" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => setHydrated(true), []);
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="shell-header">
        <header className="top-bar">
          <div className="top-bar-inner">
            <Link to="/" className="product-name" aria-current={pathname === "/" ? "page" : undefined}>
              Care Transfer Hub
            </Link>
            <button
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              disabled={!hydrated}
              data-testid={hydrated ? "shell-ready" : undefined}
              onClick={() => setMenuOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setMenuOpen(false);
              }}
            >
              {menuOpen ? "Close menu" : "Menu"}
            </button>
            <nav
              id="primary-navigation"
              aria-label="Main navigation"
              className={`primary-navigation${menuOpen ? " is-open" : ""}`}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setMenuOpen(false);
                  document.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
                }
              }}
            >
              {navigation.map(({ to, label }) => (
                <Link key={to} to={to} className="nav-link" aria-current={pathname === to ? "page" : undefined}>
                  {label}
                </Link>
              ))}
            </nav>
            {/* Reserved for the role selector supplied in a later step. */}
            <div className="role-slot" aria-hidden="true" />
          </div>
        </header>
        <div className="demo-banner">Demo with made-up patients. Not for clinical use.</div>
      </div>
      <main id="main-content" className="page-content" tabIndex={-1}>{children}</main>
    </>
  );
}
