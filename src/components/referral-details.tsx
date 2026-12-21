import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Facts, InlineError } from "@/components/form-fields";
import { store } from "@/data/store";
import type { Queue, Referral, Role } from "@/domain/types";
import { QUEUE_INFO, canPickUp, formatNhs, isMine, overTwoHours, pickUp, putBack, queueOf, waitText } from "@/domain/workflow";
import { errorMessage, formatDate, formatDateTime, formatDob } from "@/lib/format";
import { usePermissions } from "@/lib/permissions";

const list = (items: string[]) => items.join(", ");

export function PatientPanel({ r, role, now, onChange }: { r: Referral; role: Role; now: number; onChange: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const queue = queueOf(r);
  const items: [string, ReactNode][] = [["NHS number", formatNhs(r.nhsNumber)]];
  if (r.mosaicPin) items.push(["Mosaic PIN", r.mosaicPin]);
  if (r.document.dateOfBirth) items.push(["Date of birth", `${formatDob(r.document.dateOfBirth)}${r.document.age > 0 ? ` (age ${r.document.age})` : ""}`]);
  else if (r.document.age > 0) items.push(["Age", String(r.document.age)]);
  items.push(["Hospital and ward", `${r.hospital}, ${r.currentWard ?? r.ward ?? "ward not recorded"}`]);
  if (r.homeArea) items.push(["Home area", r.homeArea]);
  items.push(["Received", formatDateTime(r.received)]);
  if (queue) items.push(["Waiting", waitText(r.received, now)]);
  if (r.nctrDate !== null) items.push(["Medically ready since", formatDate(r.nctrDate)]);
  if (r.plannedDischarge !== null) items.push(["Planned discharge", formatDate(r.plannedDischarge)]);
  items.push(["Status", r.status]);

  usePermissions(); // redraw when an admin changes who works a queue
  const mine = isMine(r, store.actor(role));
  const roles = queue ? QUEUE_INFO[queue].roles : [];
  const first = roles[0];
  const act = (rule: Parameters<typeof store.update>[1]) => {
    try { store.update(r.id, rule); setError(null); onChange(); } catch (e) { setError(errorMessage(e)); }
  };
  return (
    <header className="panel patient-panel">
      <div className="patient-top">
        <div className="patient-id">
          <p className="back-link">
            {queue ? <Link to="/queues" search={{ queue }}>Back to {queue}</Link> : <Link to="/queues">Back to queues</Link>}
          </p>
          <div className="summary-title">
            <h1>{r.name}</h1>
            {queue ? null : <p className="closed-label">Closed</p>}
            {overTwoHours(r, now) ? <p className="alert-text">Over 2 hours without a pathway</p> : null}
          </div>
        </div>
        {queue ? (
          <div className="patient-pickup" role="group" aria-label="Who has this referral">
            {mine ? (
              <div className="strip-row">
                <p className="strip-text"><strong>You have this referral</strong></p>
                <button type="button" className="btn btn-secondary" onClick={() => act(putBack)}>Put it back</button>
              </div>
            ) : r.pickedUp ? (
              <div className="strip-row">
                <p className="strip-text">With {r.pickedUp.name} since {formatDateTime(r.pickedUp.at)} ({waitText(r.pickedUp.at, now)})</p>
                {role === "Shift lead" ? <button type="button" className="btn btn-secondary" onClick={() => act(putBack)}>Put it back in the queue</button> : null}
              </div>
            ) : canPickUp(r, role) ? (
              <div className="strip-row">
                <p className="strip-text">Nobody has picked this up yet.</p>
                <button type="button" className="btn btn-main" onClick={() => act(pickUp)}>Pick up</button>
              </div>
            ) : null}
            {!mine && !roles.includes(role) ? (
              <div className="strip-row">
                <p className="strip-text">{queue} is worked by: {list(roles)}.</p>
                {first ? <button type="button" className="btn btn-secondary" onClick={() => { setError(null); store.setRole(first); }}>Switch to {first}</button> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <InlineError message={error} />
      <Facts items={items} />
    </header>
  );
}

export function AskedFor({ r }: { r: Referral }) {
  const items: [string, ReactNode][] = [["What was asked for", r.askedFor || "Not recorded"]];
  if (r.infoRequestedAt !== null) items.push(["Asked", formatDateTime(r.infoRequestedAt)]);
  if (r.primaryReason) items.push(["Main reason", r.primaryReason]);
  if (r.secondaryReasons.length) items.push(["Secondary reasons", list(r.secondaryReasons)]);
  return <div className="context-block"><h3>Waiting for the ward</h3><Facts items={items} /></div>;
}

export function PreTriageSummary({ r }: { r: Referral }) {
  const aid = r.preTriage;
  if (!aid) return <div className="context-block"><h3>Pre-triage summary</h3><p>No pre-triage aid has been recorded.</p></div>;
  const items: [string, ReactNode][] = [];
  const add = (label: string, values: string[]) => { if (values.length) items.push([label, list(values)]); };
  add("Systems checked", aid.systems); add("Background gathered", aid.background); add("Information required", aid.required);
  add("Risks identified", aid.risks); add("Agencies involved", aid.agencies); add("Community options", aid.options);
  if (aid.contacts) items.push(["Contacts made", aid.contacts]);
  if (aid.locality) items.push(["Locality", aid.locality]);
  if (aid.earlyMdt) items.push(["Early MDT needed", aid.mdtReasons.length ? `Yes: ${list(aid.mdtReasons)}` : "Yes"]);
  // Closed to start with, so the triage form is on screen. The outcome is always shown.
  return (
    <details className="context-block summary-details">
      <summary><h3>Pre-triage summary</h3><span>{aid.outcome}{r.preTriageBy ? `, by ${r.preTriageBy}` : ""}</span></summary>
      {items.length ? <Facts items={items} /> : <p>Nothing else was recorded.</p>}
    </details>
  );
}

export function ClosedSummary({ r }: { r: Referral }) {
  const items: [string, ReactNode][] = [
    ["Pathway", r.pathway ?? "No pathway was agreed"],
    ["Destination", r.destination ?? "Not recorded"],
    ["Discharge date", r.actualDischarge !== null ? formatDate(r.actualDischarge) : "Not discharged through the hub"],
    ["Time from received to pathway", r.triagedAt !== null ? waitText(r.received, r.triagedAt) : "No pathway was agreed"],
  ];
  if (r.closedAt !== null) items.push(["Closed", formatDateTime(r.closedAt)]);
  return <Facts items={items} />;
}

export function DecidedSoFar({ r }: { r: Referral }) {
  const items: [string, ReactNode][] = [];
  if (r.preTriage?.outcome) items.push(["Pre-triage outcome", `${r.preTriage.outcome}${r.preTriageBy ? `, by ${r.preTriageBy}` : ""}`]);
  if (r.acceptedFirstTime) items.push(["Accepted first time", r.acceptedFirstTime]);
  if (r.primaryReason) items.push(["Main reason sent back", r.primaryReason]);
  if (r.secondaryReasons.length) items.push(["Secondary reasons", list(r.secondaryReasons)]);
  if (r.askedFor) items.push(["Asked the ward for", r.askedFor]);
  if (r.initialDecision) items.push(["Initial triage decision", r.initialDecision]);
  if (r.pathway) items.push(["Triaged pathway", r.pathway]);
  if (r.triagedBy) items.push(["Triaged by", `${r.triagedBy}${r.secondPractitioner ? `, with ${r.secondPractitioner}` : ""}${r.triagedAt !== null ? `, ${formatDateTime(r.retriagedAt ?? r.triagedAt)}` : ""}`]);
  if (r.rationale) items.push(["Rationale", r.rationale]);
  if (r.allocatedWorker) items.push(["Allocated worker", r.allocatedWorker]);
  if (r.brokerageRoute || r.sentToBrokerageAt !== null) items.push(["Brokerage", [r.brokerageRoute, r.sentToBrokerageAt !== null ? `sent ${formatDate(r.sentToBrokerageAt)}` : null].filter(Boolean).join(", ")]);
  if (r.unitDecision) items.push(["Unit decision", [r.unitDecision, r.unitMainReason, r.unitSecondaryReason].filter(Boolean).join(", ")]);
  if (r.provisionConfirmedAt !== null) items.push(["Provision confirmed", formatDate(r.provisionConfirmedAt)]);
  return (
    <section className="panel section-panel" aria-labelledby="decided-heading">
      <h2 id="decided-heading">What has been decided so far</h2>
      {items.length ? <Facts items={items} /> : <p>Nothing has been decided yet.</p>}
    </section>
  );
}

type SideTab = "timeline" | "document";
const SIDE_TABS: [SideTab, string][] = [["timeline", "Timeline"], ["document", "Referral document"]];
const FRESH_FOR = 4000;

/** The timeline and the referral document as two tabs in one panel, which stays in view on wide screens. */
export function ReferralSide({ r }: { r: Referral }) {
  const queue = queueOf(r);
  // The document matters most before anything has happened; after that the timeline tells the story.
  const byRule: SideTab = queue === "Pre-triage" && r.infoRequestedAt === null ? "document" : "timeline";
  const [choice, setChoice] = useState<{ queue: Queue | null; tab: SideTab } | null>(null);
  const tab = choice && choice.queue === queue ? choice.tab : byRule;
  const baseId = useId();
  const body = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const count = r.timeline.length;
  const seen = useRef(count);
  const [freshFrom, setFreshFrom] = useState<number | null>(null);

  // Entries added while the page is open are marked for a few seconds.
  useEffect(() => {
    const before = seen.current;
    seen.current = count;
    if (count <= before) return;
    setFreshFrom(before);
    const timer = window.setTimeout(() => setFreshFrom(null), FRESH_FOR);
    return () => window.clearTimeout(timer);
  }, [count]);

  // Starts each tab at its top, and says when there is more to read further down.
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    el.scrollTop = 0;
    const check = () => setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const observer = new ResizeObserver(check);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", check); observer.disconnect(); };
  }, [tab, count]);

  const select = (next: SideTab, focus = false) => {
    setChoice({ queue, tab: next });
    if (focus) document.getElementById(`${baseId}-tab-${next}`)?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const at = SIDE_TABS.findIndex(([key]) => key === tab);
    const to = event.key === "ArrowRight" ? at + 1 : event.key === "ArrowLeft" ? at - 1 : event.key === "Home" ? 0 : event.key === "End" ? SIDE_TABS.length - 1 : null;
    if (to === null) return;
    event.preventDefault();
    const next = SIDE_TABS[(to + SIDE_TABS.length) % SIDE_TABS.length];
    if (next) select(next[0], true);
  };

  return (
    <div className="panel side-panel">
      <div role="tablist" aria-label="Timeline and referral document" className="side-tabs" onKeyDown={onKeyDown}>
        {SIDE_TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" id={`${baseId}-tab-${key}`} aria-selected={tab === key} aria-controls={`${baseId}-panel`} tabIndex={tab === key ? 0 : -1} className="side-tab" onClick={() => select(key)}>{label}</button>
        ))}
      </div>
      <div ref={body} role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${tab}`} tabIndex={0} className="side-body">
        {tab === "timeline" ? <TimelineList r={r} freshFrom={freshFrom} /> : <ReferralDocument r={r} />}
      </div>
      {more ? <p className="side-more" aria-hidden="true">More below. Scroll to read on.</p> : null}
    </div>
  );
}

function ReferralDocument({ r }: { r: Referral }) {
  const d = r.document;
  const about = [d.dateOfBirth || d.age > 0 ? d.sex : "", d.dateOfBirth ? `born ${formatDob(d.dateOfBirth)}` : "", d.age > 0 ? `age ${d.age}` : "", d.admitted > 0 ? `admitted ${formatDate(d.admitted)}` : ""].filter(Boolean).join(", ");
  const referrer = [d.referrer, d.referrerRole, d.referrerPhone].filter(Boolean).join(", ");
  const sections: [string, string][] = [["About the patient", about], ["Admission reason", d.admissionReason], ["History", d.history], ["Reason for referral", d.reasonForReferral], ["Before admission", d.baseline], ["Now", d.now], ["Cognition", d.cognition], ["Home", d.home], ["Support", d.support]];
  const after: [string, string][] = [["What the patient wants", d.wishes], ["Referrer", referrer]];
  return (
    <div className="document-body">
      <p className="hint">Linked file in the real build. It isn't copied into the List.</p>
      {sections.filter(([, text]) => text).map(([label, text]) => <div key={label} className="document-section"><h3>{label}</h3><p>{text}</p></div>)}
      {d.risks.length ? <div className="document-section"><h3>Risks</h3><ul>{d.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul></div> : null}
      {after.filter(([, text]) => text).map(([label, text]) => <div key={label} className="document-section"><h3>{label}</h3><p>{text}</p></div>)}
    </div>
  );
}

function TimelineList({ r, freshFrom }: { r: Referral; freshFrom: number | null }) {
  const events = r.timeline.map((e, i) => ({ e, i })).reverse();
  return (
    <div>
      <p className="hint">Newest first</p>
      <ol className="timeline">
        {events.map(({ e, i }) => (
          <li key={i} className={freshFrom !== null && i >= freshFrom ? "is-new" : undefined}>
            <p className="timeline-meta"><time dateTime={new Date(e.at).toISOString()}>{formatDateTime(e.at)}</time>, {e.by} ({e.role})</p>
            <p>{e.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
