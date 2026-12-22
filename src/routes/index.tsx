import { p2Beds } from "@/lib/p2-beds";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { TOUR } from "@/content/walkthrough";
import { store, useDemo } from "@/data/store";
import { permissions } from "@/lib/permissions";
import { STATUS } from "@/domain/listChoices";
import { useOpenPath } from "@/hooks/use-open-path";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Start — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Start — Care Transfer Hub demo" },
      { property: "og:description", content: "Start — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const SEE = [
  { title: "One queue for every hospital", text: "Everyone works from the same queues, longest wait first." },
  { title: "Two practitioners agree each pathway", text: "A pathway can't be saved without a second practitioner's name and a rationale." },
  { title: "The shift lead sees what's stuck", text: "Anything waiting over two hours for a pathway, or picked up over an hour ago, is listed for the shift lead." },
];

function Page() {
  const state = useDemo();
  const openPath = useOpenPath();
  const navigate = useNavigate();
  const open = state.referrals.filter((r) => r.status !== STATUS.closed).length;
  const closed = state.referrals.length - open;
  const start = () => {
    permissions.reset();
    p2Beds.reset();
    store.reset();
    store.setTour({ open: true, step: 0 });
    const first = TOUR[0];
    if (first) openPath(first.path);
  };
  const explore = () => {
    store.setTour({ open: false });
    void navigate({ to: "/queues" });
  };
  return (
    <div className="start-page">
      <div className="start-intro">
        <h1>Care Transfer Hub</h1>
        <p className="lead">A demo of one shared queue for hospital discharge referrals across Derbyshire.</p>
        <div className="button-row">
          <button type="button" className="btn btn-main btn-large" disabled={!state.ready} onClick={start}>Start the walkthrough</button>
          <button type="button" className="btn btn-secondary btn-large" disabled={!state.ready} onClick={explore}>Explore freely</button>
        </div>
      </div>
      <section aria-labelledby="see-heading" className="start-see">
        <h2 id="see-heading">What you'll see</h2>
        <ul className="three-columns">
          {SEE.map((item) => <li key={item.title} className="panel section-panel"><h3>{item.title}</h3><p>{item.text}</p></li>)}
        </ul>
      </section>
      <p className="start-count" role="status">
        {state.ready ? `${open.toLocaleString("en-GB")} open referrals and ${closed.toLocaleString("en-GB")} closed ones, all made up.` : <span className="visually-hidden">Loading the demo data</span>}
      </p>
    </div>
  );
}
