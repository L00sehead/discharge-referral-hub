import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/form-fields";
import { AskedFor, ClosedSummary, DecidedSoFar, PickUpStrip, PreTriageSummary, ReferralDocumentPanel, SummaryHeader, TimelinePanel } from "@/components/referral-details";
import { AwaitingInfoForm, CloseForm, PreTriageForm, ProgressForm, TriageForm, type Done } from "@/components/referral-forms";
import { store, useDemo } from "@/data/store";
import type { Queue, Referral, Role } from "@/domain/types";
import { isMine, queueOf } from "@/domain/workflow";
import { useNow } from "@/hooks/use-now";

export const Route = createFileRoute("/referral/$id")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Referral — Care Transfer Hub demo" },
      { property: "og:description", content: "Referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const state = useDemo();
  if (!state.ready) return <><h1>Referral</h1><Skeleton lines={8} /></>;
  const referral = /^\d+$/.test(id) ? state.referrals.find((r) => r.id === Number(id)) : undefined;
  if (!referral) {
    return (
      <>
        <h1>Referral not found</h1>
        <p className="not-found-text">There is no referral with that number in this demo.</p>
        <p><Link to="/queues">Back to the queues</Link></p>
      </>
    );
  }
  return <ReferralView key={referral.id} r={referral} role={state.role} />;
}

interface Notice { text: string; back: Queue | null; stamp: number }

function ReferralView({ r, role }: { r: Referral; role: Role }) {
  const now = useNow();
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const queue = queueOf(r);
  const mine = isMine(r, store.actor(role));
  // The message belongs to the save that produced it, so it goes once the referral changes again.
  const shown = notice && notice.stamp === r.timeline.length ? notice : null;
  useEffect(() => { if (notice) noticeRef.current?.focus(); }, [notice]);
  // Tells the layout how tall the summary is, so the document and timeline can share what is left of the screen.
  useEffect(() => {
    const page = pageRef.current, summary = summaryRef.current;
    if (!page || !summary) return;
    const set = () => page.style.setProperty("--summary-h", `${summary.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(summary);
    return () => observer.disconnect();
  }, []);

  const onDone: Done = (next, lead) => {
    const after = queueOf(next);
    const where = after === null ? "now closed" : after === queue ? `still in ${after}` : `now in ${after}`;
    setNotice({ text: `${lead} ${next.name} is ${where}.`, back: queue, stamp: next.timeline.length });
  };
  const formKey = `${queue ?? "closed"}:${r.timeline.length}`;

  return (
    <div className="referral-page" ref={pageRef}>
      <div ref={summaryRef}><SummaryHeader r={r} now={now} /></div>
      <div className="referral-grid">
        <div className="referral-main">
          <PickUpStrip r={r} role={role} now={now} onChange={() => setNotice(null)} />
          {shown ? (
            <div ref={noticeRef} role="status" tabIndex={-1} className="panel success-notice">
              <p><strong>{shown.text}</strong></p>
              {shown.back ? <p><Link to="/queues" search={{ queue: shown.back }}>Back to {shown.back}</Link></p> : null}
            </div>
          ) : null}
          <section className="panel section-panel" aria-labelledby="now-heading">
            <h2 id="now-heading">{queue ? "What to do now" : "Outcome"}</h2>
            {queue === null ? <ClosedSummary r={r} /> : null}
            {queue === "Awaiting information" ? <AskedFor r={r} /> : null}
            {queue === "Escalated" ? <div className="context-block"><h3>Why it was escalated</h3><p>{r.escalationReason || "No reason was recorded."}</p></div> : null}
            {queue === "Triage" || queue === "Escalated" ? <PreTriageSummary r={r} /> : null}
            {queue !== null && !mine ? <p className="pick-first">Pick this up to work on it.</p> : null}
            {queue !== null && mine ? (
              <div key={formKey}>
                {queue === "Pre-triage" ? <PreTriageForm r={r} onDone={onDone} /> : null}
                {queue === "Awaiting information" ? <AwaitingInfoForm r={r} onDone={onDone} /> : null}
                {queue === "Triage" || queue === "Escalated" ? <TriageForm r={r} onDone={onDone} escalated={queue === "Escalated"} /> : null}
                {queue === "ASC sourcing" ? <ProgressForm r={r} onDone={onDone} variant="asc" /> : null}
                {queue === "P2 sourcing" ? <ProgressForm r={r} onDone={onDone} variant="p2" /> : null}
                {queue === "Discharge planning" ? <ProgressForm r={r} onDone={onDone} variant="planning" /> : null}
              </div>
            ) : null}
          </section>
          {queue === "Discharge planning" && mine ? (
            <section className="panel section-panel" aria-labelledby="close-heading">
              <h2 id="close-heading">Close the referral</h2>
              <CloseForm key={formKey} r={r} onDone={onDone} />
            </section>
          ) : null}
          <DecidedSoFar r={r} />
        </div>
        <div className="referral-side">
          <ReferralDocumentPanel r={r} />
          <TimelinePanel r={r} />
        </div>
      </div>
    </div>
  );
}
