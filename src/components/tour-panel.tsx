import { useEffect, useRef } from "react";
import { InlineError } from "@/components/form-fields";
import { TOUR } from "@/content/walkthrough";
import { store, type DemoState } from "@/data/store";
import { errorMessage } from "@/lib/format";

/** The docked walkthrough panel. It is a plain page region, so focus is never trapped inside it. */
export function TourPanel({ state, collapsed, onCollapse, onGo, error, onError }: { state: DemoState; collapsed: boolean; onCollapse: (collapsed: boolean) => void; onGo: (index: number) => void; error: string | null; onError: (message: string | null) => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty("--tour-h", `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => { observer.disconnect(); root.style.removeProperty("--tour-h"); };
  }, []);

  /** After an action: back to the top, then down just far enough to show the newest timeline entry without hiding the patient's name. */
  const showResult = () => {
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const entry = document.querySelector(".timeline li"), title = document.querySelector(".summary-title"), shell = document.querySelector(".shell-header"), panel = ref.current;
      if (!entry || !title || !shell || !panel) return;
      const hidden = entry.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + 8;
      const room = title.getBoundingClientRect().top - shell.getBoundingClientRect().bottom - 8;
      if (hidden > 0 && room > 0) window.scrollBy({ top: Math.min(hidden, room) });
    }));
  };

  const index = Math.max(0, Math.min(state.tour.step, TOUR.length - 1));
  const step = TOUR[index];
  if (!step) return null;
  const last = index === TOUR.length - 1;
  const action = step.action;
  const done = action ? action.done(state) : false;
  const runAction = () => {
    if (!action) return;
    try { action.run(); onError(null); showResult(); } catch (e) { onError(errorMessage(e)); }
  };
  const close = () => { onError(null); store.setTour({ open: false }); };

  return (
    <section ref={ref} className={`tour-panel${collapsed ? " is-collapsed" : ""}`} aria-label="Guided walkthrough">
      <div className="tour-inner">
        <div className="tour-head">
          <p className="tour-count">Step {index + 1} of {TOUR.length}</p>
          <h2 className="tour-title">{step.title}</h2>
        </div>
        {collapsed ? null : <ul className="tour-say">{step.say.map((line) => <li key={line}>{line}</li>)}</ul>}
        <div className="tour-controls">
          {!collapsed && action ? (
            <button type="button" className="btn btn-main" disabled={done} onClick={runAction}>
              {done ? <><span aria-hidden="true">✓ </span>Done</> : action.label}
            </button>
          ) : null}
          <div className="button-row">
            <button type="button" className="btn btn-secondary" disabled={index === 0} onClick={() => onGo(index - 1)}>Back</button>
            <button type="button" className="btn btn-secondary" onClick={() => (last ? close() : onGo(index + 1))}>{last ? "Finish" : "Next"}</button>
            <button type="button" className="btn btn-quiet" aria-expanded={!collapsed} onClick={() => onCollapse(!collapsed)}>{collapsed ? "Expand" : "Collapse"}</button>
            {collapsed ? null : <button type="button" className="btn btn-quiet" onClick={close}>Close</button>}
          </div>
          <InlineError message={error} />
        </div>
      </div>
    </section>
  );
}
