import { createFileRoute, Link } from "@tanstack/react-router";
import { QUICK_WINS, QUICK_WINS_INTRO } from "@/content/quickWins";

export const Route = createFileRoute("/quick-wins/")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Quick wins — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Quick wins — Care Transfer Hub demo" },
      { property: "og:description", content: "Quick wins — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="content-page is-wide wins-page">
      <div>
        <h1>{QUICK_WINS_INTRO.title}</h1>
        <p className="lead">{QUICK_WINS_INTRO.lead}</p>
      </div>
      <p className="source-note">{QUICK_WINS_INTRO.simulated}</p>
      <div className="panel">
        <table className="data-table wins-table">
          <thead><tr><th scope="col">Improvement</th><th scope="col">Manual steps</th><th scope="col">Status</th><th scope="col">Run</th></tr></thead>
          <tbody>
            {QUICK_WINS.map((win) => (
              <tr key={win.id}>
                <td data-label="Improvement">
                  <span className="why-lines">
                    <Link to="/quick-wins/$id" params={{ id: win.id }} className="patient-link">{win.title}</Link>
                    <span className="cell-note">{win.change}</span>
                  </span>
                </td>
                <td data-label="Manual steps">{win.steps}</td>
                <td data-label="Status">{win.status}</td>
                <td data-label="Run">
                  {win.demo ? <Link to="/quick-wins/$id" params={{ id: win.id }} search={{ run: 1 }} hash="run" className="btn btn-secondary btn-small">{win.demoLabel}<span className="visually-hidden">: {win.title}</span></Link> : "Explained only"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{QUICK_WINS_INTRO.staff}</p>
      <p>{QUICK_WINS_INTRO.times}</p>
    </div>
  );
}
