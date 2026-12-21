import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { TODAY } from "@/content/approach";

export const Route = createFileRoute("/today")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Today — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Today — Care Transfer Hub demo" },
      { property: "og:description", content: "Today — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

/** The step that only happens when something is missing, so its bar is outlined rather than filled. */
const WHEN_NEEDED = "G";

function Page() {
  const longest = Math.max(1, ...TODAY.steps.map((s) => s.minutes));
  return (
    <div className="content-page">
      <div>
        <h1>{TODAY.title}</h1>
        <p className="lead">{TODAY.lead}</p>
      </div>
      <ol className="panel today-steps" aria-label="Steps and the minutes each one takes">
        {TODAY.steps.map((step) => {
          const whenNeeded = step.letter === WHEN_NEEDED;
          return (
            <li key={step.letter} className="today-step">
              <span className="step-letter" aria-hidden="true">{step.letter}</span>
              <div className="step-text">
                <h2><span className="visually-hidden">Step {step.letter}: </span>{step.name}</h2>
                <p>{step.detail}</p>
              </div>
              <div className="bar-track">
                <span className={`bar${whenNeeded ? " is-outline" : ""}`} style={{ "--v": step.minutes / longest } as CSSProperties} aria-hidden="true" />
                <span className="bar-value">{step.minutes} min{whenNeeded ? ", when needed" : ""}</span>
              </div>
            </li>
          );
        })}
      </ol>
      <dl className="figures">
        {TODAY.totals.map((t) => <div key={t.label} className="panel figure"><dt>{t.label}</dt><dd>{t.value}</dd></div>)}
      </dl>
      <p className="source-note">{TODAY.source}</p>
      <section aria-labelledby="problems-heading" className="panel section-panel">
        <h2 id="problems-heading">What gets in the way</h2>
        <ul className="plain-list">{TODAY.problems.map((p) => <li key={p}>{p}</li>)}</ul>
      </section>
    </div>
  );
}
