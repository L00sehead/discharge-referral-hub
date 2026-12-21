import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { QuickWinRun } from "@/components/quick-win-runs";
import { QUICK_WINS, QUICK_WINS_INTRO, type QuickWin, type WinStep } from "@/content/quickWins";

export const Route = createFileRoute("/quick-wins/$id")({
  validateSearch: (search: Record<string, unknown>): { run?: number } => (search["run"] === 1 || search["run"] === "1" ? { run: 1 } : {}),
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Quick win — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Quick win — Care Transfer Hub demo" },
      { property: "og:description", content: "Quick win — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const KIND: Record<WinStep["kind"], string> = { manual: "By hand", auto: "Automatic", staff: "Staff check" };

function Flow({ title, steps }: { title: string; steps: WinStep[] }) {
  return (
    <section className="panel section-panel">
      <h2>{title}</h2>
      <ol className="flow">
        {steps.map((step) => <li key={step.text} data-kind={step.kind}><span className="kind-tag">{KIND[step.kind]}</span><span>{step.text}</span></li>)}
      </ol>
    </section>
  );
}

function Page() {
  const { id } = Route.useParams();
  const { run } = Route.useSearch();
  const index = QUICK_WINS.findIndex((w) => w.id === id);
  const win = QUICK_WINS[index];
  if (!win) {
    return (
      <>
        <h1>Quick win not found</h1>
        <p className="not-found-text">There is no improvement with that name in this demo.</p>
        <p><Link to="/quick-wins">Back to quick wins</Link></p>
      </>
    );
  }
  return <WinView key={win.id} win={win} runFirst={run === 1} previous={QUICK_WINS[index - 1]} next={QUICK_WINS[index + 1]} />;
}

function WinView({ win, runFirst, previous, next }: { win: QuickWin; runFirst: boolean; previous: QuickWin | undefined; next: QuickWin | undefined }) {
  const runRef = useRef<HTMLElement>(null);
  // The router scrolls to "#run" itself; this covers arriving with only the search param.
  useEffect(() => {
    if (!runFirst) return;
    const frame = requestAnimationFrame(() => runRef.current?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [runFirst]);
  const runSection = win.demo ? (
    <section ref={runRef} id="run" className="run-section" aria-labelledby="run-heading">
      <h2 id="run-heading">See it run</h2>
      {win.demo === "app" ? null : <p className="source-note">{QUICK_WINS_INTRO.simulated}</p>}
      <QuickWinRun demo={win.demo} />
    </section>
  ) : null;
  return (
    <div className="content-page is-wide">
      <div className="win-head">
        <p className="back-link"><Link to="/quick-wins">Back to quick wins</Link></p>
        <h1>{win.title}</h1>
        <p className="win-meta">{win.steps}. {win.status}.</p>
      </div>
      {runFirst ? runSection : null}
      <div className="before-after">
        <Flow title="Before" steps={win.before} />
        <Flow title="After" steps={win.after} />
      </div>
      <div className="before-after">
        <section className="panel section-panel"><h2>What changes</h2><p>{win.change}</p></section>
        <section className="panel section-panel"><h2>What it needs</h2><p>{win.needs}</p></section>
      </div>
      {runFirst ? null : runSection}
      <nav className="win-nav" aria-label="Other quick wins">
        {previous ? <Link to="/quick-wins/$id" params={{ id: previous.id }}>Previous: {previous.title}</Link> : <span />}
        {next ? <Link to="/quick-wins/$id" params={{ id: next.id }}>Next: {next.title}</Link> : null}
      </nav>
    </div>
  );
}
