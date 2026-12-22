import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/capacity")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "P2 bed capacity — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "P2 bed capacity — Care Transfer Hub demo" },
      { property: "og:description", content: "P2 bed capacity — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="content-page">
      <div>
        <h1>P2 bed capacity</h1>
        <p className="lead">A single view of P2 bed availability and status from MS Lists.</p>
      </div>
      <section className="panel empty-state" aria-labelledby="capacity-data-heading">
        <h2 id="capacity-data-heading">Bed data needed</h2>
        <p>The MS Lists bed data has not been added to this demo, so no availability or status figures are shown.</p>
      </section>
    </div>
  );
}
