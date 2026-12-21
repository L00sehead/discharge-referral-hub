import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { InlineError, Skeleton } from "@/components/form-fields";
import { store, useDemo } from "@/data/store";
import { attentionList, queueSummaries } from "@/domain/insights";
import type { Referral } from "@/domain/types";
import { needsAttention, overTwoHours, putBack, queueOf, waitText } from "@/domain/workflow";
import { canView, usePermissions } from "@/lib/permissions";
import { useNow } from "@/hooks/use-now";
import { errorMessage } from "@/lib/format";

export const Route = createFileRoute("/lead")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Shift lead — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Shift lead — Care Transfer Hub demo" },
      { property: "og:description", content: "Shift lead — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const PAGE = 25;
/** Asks the rule whether the referral would still need attention if it had only just arrived: true means it has been held too long. */
const heldTooLong = (r: Referral, now: number) => r.pickedUp !== null && needsAttention({ ...r, received: now }, now);

function Page() {
  const state = useDemo();
  const now = useNow();
  const [shown, setShown] = useState(PAGE);
  const [failed, setFailed] = useState<{ id: number; message: string } | null>(null);
  const settings = usePermissions();
  // Queues hidden from this role, and the referrals in them, are left out.
  const summaries = useMemo(() => queueSummaries(state.referrals, now).filter((s) => canView(settings, state.role, s.queue)), [state.referrals, now, settings, state.role]);
  const attention = useMemo(() => attentionList(state.referrals, now).filter((r) => { const q = queueOf(r); return q === null || canView(settings, state.role, q); }), [state.referrals, now, settings, state.role]);
  if (!state.ready) return (<><h1>Shift lead</h1><Skeleton /></>);
  const isLead = state.role === "Shift lead";
  const back = (r: Referral) => {
    try { store.update(r.id, putBack); setFailed(null); } catch (e) { setFailed({ id: r.id, message: errorMessage(e) }); }
  };
  return (
    <div className="content-page is-wide">
      <h1>Shift lead</h1>
      <section aria-labelledby="queues-heading" className="lead-section">
        <h2 id="queues-heading">All queues</h2>
        <div className="panel">
          <table className="data-table">
            <thead><tr><th scope="col">Queue</th><th scope="col">Waiting</th><th scope="col">Over 2 hours</th><th scope="col">Longest wait</th><th scope="col">Not picked up</th></tr></thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.queue}>
                  <td data-label="Queue"><Link to="/queues" search={{ queue: s.queue }} className="patient-link">{s.queue}</Link></td>
                  <td data-label="Waiting">{s.count}</td>
                  <td data-label="Over 2 hours"><span className={s.overTwoHours > 0 ? "wait-over" : undefined}>{s.overTwoHours}</span></td>
                  <td data-label="Longest wait">{s.longestWait === null ? "Nobody waiting" : waitText(s.longestWait, now)}</td>
                  <td data-label="Not picked up">{s.notPickedUp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="attention-heading" className="lead-section">
        <h2 id="attention-heading">Needs attention</h2>
        <p className="queue-blurb">Referrals waiting more than two hours for a pathway, or picked up more than an hour ago.</p>
        {isLead ? null : (
          <div className="strip-row panel pickup-strip">
            <p>Only the shift lead can put a referral back in the queue from here.</p>
            <button type="button" className="btn btn-secondary" onClick={() => store.setRole("Shift lead")}>Switch to shift lead</button>
          </div>
        )}
        <p className="queue-showing" role="status">Showing {Math.min(shown, attention.length)} of {attention.length}</p>
        {attention.length === 0 ? <p className="panel empty-state">Nothing needs attention right now.</p> : (
          <div className="panel">
            <table className="data-table">
              <thead><tr><th scope="col">Patient</th><th scope="col">Queue</th><th scope="col">Why</th><th scope="col">Hospital</th><th scope="col">With</th>{isLead ? <th scope="col">Action</th> : null}</tr></thead>
              <tbody>
                {attention.slice(0, shown).map((r) => (
                  <tr key={r.id}>
                    <td data-label="Patient"><Link to="/referral/$id" params={{ id: String(r.id) }} className="patient-link">{r.name}</Link></td>
                    <td data-label="Queue">{queueOf(r) ?? r.status}</td>
                    <td data-label="Why">
                      <span className="why-lines">
                        {overTwoHours(r, now) ? <span className="wait-over">{waitText(r.received, now)} without a pathway</span> : null}
                        {r.pickedUp && heldTooLong(r, now) ? <span>Picked up by {r.pickedUp.name} {waitText(r.pickedUp.at, now)} ago</span> : null}
                      </span>
                    </td>
                    <td data-label="Hospital">{r.hospital}</td>
                    <td data-label="With">{r.pickedUp ? r.pickedUp.name : "Not started"}</td>
                    {isLead ? (
                      <td data-label="Action">
                        <span className="why-lines">
                          {r.pickedUp ? <button type="button" className="btn btn-secondary btn-small" onClick={() => back(r)}>Put back<span className="visually-hidden"> {r.name}</span></button> : <span className="visually-hidden">Not picked up</span>}
                          <InlineError message={failed?.id === r.id ? failed.message : null} />
                        </span>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {attention.length > shown ? <button type="button" className="btn btn-secondary show-more" onClick={() => setShown((n) => n + PAGE)}>Show more</button> : null}
      </section>
    </div>
  );
}
