import { createFileRoute, Link } from "@tanstack/react-router";
import { store, useDemo } from "@/data/store";
import { QUEUES, ROLES } from "@/domain/types";
import { HOME_QUEUE, QUEUE_INFO } from "@/domain/workflow";

export const Route = createFileRoute("/roles")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Who can do what — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Who can do what — Care Transfer Hub demo" },
      { property: "og:description", content: "Who can do what — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const list = (items: readonly string[]) => items.join(", ");
/** How each screen behaves in the demo today. The queue rules themselves are read from QUEUE_INFO, not repeated here. */
const SCREENS = [
  { to: "/queues", name: "Queues", see: "Every role sees every queue and can search all open referrals.", act: "\u201cPick up next referral\u201d is offered only to the roles that work that queue, as in the table above. Other roles are told who picks it up." },
  { to: "/queues", name: "Referral", see: "Every role can read the patient details, the referral document and the timeline.", act: "Only the person who has picked the referral up can fill in and save its form. The person holding it, or the shift lead, can put it back in the queue." },
  { to: "/new", name: "New referral", see: "Every role.", act: "Any role can register a referral. It is recorded under the name they are signed in as." },
  { to: "/lead", name: "Shift lead", see: "Every role can see the queue totals and the list that needs attention.", act: "Only the shift lead can put a referral back in the queue from this page." },
  { to: "/quick-wins", name: "Quick wins", see: "Every role.", act: "Any role can play a run. The staff step in a run is recorded as the care coordinator, and a GP summary is sent as admin." },
  { to: "/today", name: "Today, Insights and The approach", see: "Every role.", act: "Nothing to change on these pages." },
] as const;

function Page() {
  const state = useDemo();
  return (
    <div className="content-page is-wide">
      <div>
        <h1>Who can do what</h1>
        <p className="lead">What each role can see and do on each screen of this demo.</p>
      </div>
      <p className="source-note">The demo has no sign-in. “Signed in as” in the top bar switches between the roles, and every role can open every screen. What differs is what each role can do there.</p>
      <section aria-labelledby="pickup-heading" className="lead-section">
        <h2 id="pickup-heading">Who picks up from each queue</h2>
        <p className="queue-blurb">A referral has to be picked up before its form can be filled in, so this table also shows who does the work at each stage.</p>
        <div className="panel">
          <table className="data-table roles-table">
            <thead>
              <tr>
                <th scope="col">Role</th>
                <th scope="col">Own queue</th>
                {QUEUES.map((q) => <th key={q} scope="col">{q}</th>)}
              </tr>
            </thead>
            <tbody>
              {ROLES.map((role) => (
                <tr key={role}>
                  <td data-label="Role">
                    <span className="why-lines">
                      <strong>{role}</strong>
                      <span className="cell-note">{store.actor(role).name}{state.role === role ? ", signed in now" : ""}</span>
                    </span>
                  </td>
                  <td data-label="Own queue">{HOME_QUEUE[role]}</td>
                  {QUEUES.map((q) => {
                    const can = QUEUE_INFO[q].roles.includes(role);
                    return <td key={q} data-label={q}><span className={can ? "can-yes" : "can-no"}>{can ? "Can pick up" : "No"}</span></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="queue-heading" className="lead-section">
        <h2 id="queue-heading">Queue by queue</h2>
        <div className="panel">
          <table className="data-table">
            <thead><tr><th scope="col">Queue</th><th scope="col">What it holds</th><th scope="col">Picked up by</th></tr></thead>
            <tbody>
              {QUEUES.map((q) => (
                <tr key={q}>
                  <td data-label="Queue"><Link to="/queues" search={{ queue: q }} className="patient-link">{q}</Link></td>
                  <td data-label="What it holds">{QUEUE_INFO[q].blurb}</td>
                  <td data-label="Picked up by">{list(QUEUE_INFO[q].roles)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="screens-heading" className="lead-section">
        <h2 id="screens-heading">Screen by screen</h2>
        <div className="panel">
          <table className="data-table roles-screens">
            <thead><tr><th scope="col">Screen</th><th scope="col">Who can see it</th><th scope="col">Who can do what</th></tr></thead>
            <tbody>
              {SCREENS.map((s) => (
                <tr key={s.name}>
                  <td data-label="Screen">{s.name === "Referral" || s.name.startsWith("Today") ? <strong>{s.name}</strong> : <Link to={s.to} className="patient-link">{s.name}</Link>}</td>
                  <td data-label="Who can see it">{s.see}</td>
                  <td data-label="Who can do what">{s.act}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
