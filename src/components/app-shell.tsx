import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TourPanel } from "@/components/tour-panel";
import { goToStep } from "@/content/walkthrough";
import { store, useDemo } from "@/data/store";
import { ROLES } from "@/domain/types";
import { errorMessage } from "@/lib/format";

const navigation = [
  { to: "/today", label: "Today" },
  { to: "/queues", label: "Queues" },
  { to: "/new", label: "New referral" },
  { to: "/lead", label: "Shift lead" },
  { to: "/insights", label: "Insights" },
  { to: "/approach", label: "The approach" },
] as const;
const STATIC_PATHS = ["/", "/today", "/queues", "/new", "/lead", "/insights", "/approach"] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetNote, setResetNote] = useState("");
  const [tourCollapsed, setTourCollapsed] = useState(false);
  const [tourError, setTourError] = useState<string | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const demo = useDemo();
  useEffect(() => setHydrated(true), []);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--shell-h", `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!resetNote) return;
    const timer = window.setTimeout(() => setResetNote(""), 6000);
    return () => window.clearTimeout(timer);
  }, [resetNote]);

  const openPath = (path: string) => {
    const toTop = () => window.scrollTo({ top: 0 });
    const referral = /^\/referral\/(.+)$/.exec(path);
    const known = STATIC_PATHS.find((p) => p === path);
    if (referral?.[1]) void navigate({ to: "/referral/$id", params: { id: referral[1] } }).then(toTop);
    else if (known) void navigate({ to: known }).then(toTop);
  };
  /** Moves the walkthrough to a step and opens that step's page. */
  const goTo = (index: number) => {
    try {
      const step = goToStep(index);
      setTourError(null);
      setMenuOpen(false);
      if (step) openPath(step.path);
    } catch (e) {
      setTourError(errorMessage(e));
      store.setTour({ open: true });
    }
  };
  const reset = () => {
    setConfirmReset(false);
    store.reset();
    setTourError(null);
    setResetNote("Demo reset");
  };
  const tourOpen = demo.ready && demo.tour.open;

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="shell-header" ref={headerRef}>
        <header className="top-bar">
          <div className="top-bar-inner">
            <Link to="/" className="product-name" aria-current={pathname === "/" ? "page" : undefined}>
              Care Transfer Hub
            </Link>
            <button
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="shell-menu"
              disabled={!hydrated}
              data-testid={hydrated ? "shell-ready" : undefined}
              onClick={() => setMenuOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setMenuOpen(false);
              }}
            >
              {menuOpen ? "Close menu" : "Menu"}
            </button>
            <div
              id="shell-menu"
              className={`menu-panel${menuOpen ? " is-open" : ""}`}
              onKeyDown={(event) => {
                if (event.key === "Escape" && menuOpen) {
                  setMenuOpen(false);
                  document.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
                }
              }}
            >
              <nav id="primary-navigation" aria-label="Main navigation" className="primary-navigation">
                {navigation.map(({ to, label }) => (
                  <Link key={to} to={to} className="nav-link" aria-current={pathname === to ? "page" : undefined}>
                    {label}
                  </Link>
                ))}
              </nav>
              <div className="shell-tools">
                {demo.ready && !demo.tour.open ? (
                  <button type="button" className="shell-button" onClick={() => goTo(demo.tour.step)}>Walkthrough</button>
                ) : null}
                <div className="role-select">
                  <label htmlFor="role-select">Signed in as</label>
                  <select
                    id="role-select"
                    value={demo.role}
                    disabled={!demo.ready}
                    onChange={(event) => {
                      const role = ROLES.find((r) => r === event.target.value);
                      if (role) store.setRole(role);
                    }}
                  >
                    {ROLES.map((role) => <option key={role} value={role}>{store.actor(role).name} ({role})</option>)}
                  </select>
                </div>
                <button type="button" className="shell-quiet" disabled={!demo.ready} onClick={() => setConfirmReset(true)}>Reset demo</button>
              </div>
            </div>
          </div>
        </header>
        <div className="demo-banner">Demo with made-up patients. Not for clinical use.</div>
      </div>
      <p role="status" className="reset-status">{resetNote}</p>
      <main id="main-content" className="page-content" tabIndex={-1}>{children}</main>
      {tourOpen ? <TourPanel state={demo} collapsed={tourCollapsed} onCollapse={setTourCollapsed} onGo={goTo} error={tourError} onError={setTourError} /> : null}
      <ConfirmDialog
        open={confirmReset}
        title="Reset the demo?"
        body="This puts back the starting patients with fresh times and removes every change made during the demo."
        confirmLabel="Reset demo"
        onConfirm={reset}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}
