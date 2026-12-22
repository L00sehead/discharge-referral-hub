import { createFileRoute } from "@tanstack/react-router";
import { COMMUNITY_BEDS, capacityTotals } from "@/lib/p2-capacity";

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
  const totals = capacityTotals(COMMUNITY_BEDS);
  return (
    <div className="content-page">
      <div>
        <h1>P2 bed capacity</h1>
        <p className="lead">A single view of P2 community bed availability and status.</p>
      </div>
      <section className="panel section-panel" aria-labelledby="capacity-data-heading">
        <h2 id="capacity-data-heading">Synthetic community bed data</h2>
        <p>All unit names, areas and bed figures below are made up for this demo. This is not a live capacity feed.</p>
        <p>The intended source is the MS Lists “Daily Huddle-P2 Beds” tab. This demo uses synthetic data; the real list connection is planned for the Power Apps version.</p>
      </section>
      <dl className="figures is-compact" aria-label="Synthetic bed totals">
        <div className="panel figure"><dt>Total beds</dt><dd>{totals.total}</dd></div>
        <div className="panel figure"><dt>Available</dt><dd>{totals.available}</dd></div>
        <div className="panel figure"><dt>Occupied</dt><dd>{totals.occupied}</dd></div>
        <div className="panel figure"><dt>Temporarily unavailable</dt><dd>{totals.unavailable}</dd></div>
      </dl>
      <section className="lead-section" aria-labelledby="community-beds-heading">
        <h2 id="community-beds-heading">Community beds</h2>
        <p className="queue-blurb">Total beds includes occupied, available and temporarily unavailable beds. Available does not confirm suitability for a particular person.</p>
        <div className="panel">
          <table className="data-table">
            <caption className="visually-hidden">Synthetic P2 community bed availability and status by unit</caption>
            <thead><tr><th scope="col">Community unit</th><th scope="col">Area</th><th scope="col">Total beds</th><th scope="col">Available</th><th scope="col">Occupied</th><th scope="col">Temporarily unavailable</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {COMMUNITY_BEDS.map((unit) => (
                <tr key={unit.unit}>
                  <td data-label="Community unit">{unit.unit}</td>
                  <td data-label="Area">{unit.area}</td>
                  <td data-label="Total beds">{capacityTotals([unit]).total}</td>
                  <td data-label="Available"><strong>{unit.available}</strong></td>
                  <td data-label="Occupied">{unit.occupied}</td>
                  <td data-label="Temporarily unavailable">{unit.unavailable}</td>
                  <td data-label="Status">{unit.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
