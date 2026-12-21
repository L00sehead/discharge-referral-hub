import { createFileRoute, Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { APPROACH } from "@/content/approach";

export const Route = createFileRoute("/approach")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "The approach — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "The approach — Care Transfer Hub demo" },
      { property: "og:description", content: "The approach — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const WEEKS = 20;
const TICKS = [1, 5, 10, 15, 20];
/** Reads "Weeks 5-11" as weeks 5 to 11. */
function weekRange(text: string): { start: number; end: number } | null {
  const m = /(\d+)\D+(\d+)/.exec(text);
  return m ? { start: Number(m[1]), end: Number(m[2]) } : null;
}

function Page() {
  return (
    <div className="content-page">
      <div>
        <h1>{APPROACH.title}</h1>
        <p className="lead">{APPROACH.lead}</p>
      </div>
      <ol className="three-columns stages" aria-label="Stages">
        {APPROACH.stages.map((stage, i) => (
          <li key={stage.name} className={`panel section-panel stage${i === 0 ? " is-current" : ""}`}>
            <p className="stage-when">{stage.when}</p>
            <h2><span className="stage-name">{stage.name}</span> {stage.title}</h2>
            <ul className="plain-list">{stage.points.map((p) => <li key={p}>{p}</li>)}</ul>
            {i === 1 ? <p><Link to="/quick-wins">See the quick wins</Link></p> : null}
          </li>
        ))}
      </ol>
      <section aria-labelledby="honest-heading" className="panel section-panel">
        <h2 id="honest-heading">What to know about this demo</h2>
        <ul className="plain-list">{APPROACH.honest.map((h) => <li key={h}>{h}</li>)}</ul>
      </section>
      <section aria-labelledby="plan-heading" className="panel section-panel">
        <h2 id="plan-heading">Indicative plan</h2>
        <div className="plan-chart">
          <div className="plan-row plan-axis" aria-hidden="true">
            <span className="plan-label">Week</span>
            <span className="plan-track">{Array.from({ length: WEEKS }, (_, i) => <span key={i} className="plan-tick">{TICKS.includes(i + 1) ? i + 1 : ""}</span>)}</span>
          </div>
          <ol className="plan-rows">
            {APPROACH.plan.map((p) => {
              const range = weekRange(p.weeks);
              return (
                <li key={p.phase} className="plan-row">
                  <span className="plan-label"><strong>{p.phase}</strong><span className="plan-weeks">{p.weeks}</span></span>
                  <span className="plan-track" aria-hidden="true">
                    {range ? <span className="plan-bar" style={{ gridColumn: `${range.start} / ${range.end + 1}` } as CSSProperties} /> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <p className="source-note">{APPROACH.planNote}</p>
      </section>
      <section aria-labelledby="asks-heading" className="panel section-panel">
        <h2 id="asks-heading">What we're asking for</h2>
        <dl className="asks">
          {APPROACH.asks.map((a) => <div key={a.ask}><dt>{a.ask}</dt><dd>{a.why}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
