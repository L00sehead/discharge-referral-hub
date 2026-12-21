import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Facts, InlineError } from "@/components/form-fields";
import { store } from "@/data/store";
import type { Referral, Role } from "@/domain/types";
import { QUEUE_INFO, canPickUp, formatNhs, isMine, overTwoHours, pickUp, putBack, queueOf, waitText } from "@/domain/workflow";
import { errorMessage, formatDate, formatDateTime, formatDob } from "@/lib/format";

const list = (items: string[]) => items.join(", ");

export function SummaryHeader({ r, now }: { r: Referral; now: number }) {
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
  items.push(["Queue", queue ?? "Closed"], ["Status", r.status]);
  if (queue) items.push(["With", r.pickedUp ? `${r.pickedUp.name} (${r.pickedUp.role}), since ${formatDateTime(r.pickedUp.at)}` : "Not started"]);
  return (
    <header className="panel summary-header">
      <p className="back-link">
        {queue ? <Link to="/queues" search={{ queue }}>Back to {queue}</Link> : <Link to="/queues">Back to queues</Link>}
      </p>
      <div className="summary-title">
        <h1>{r.name}</h1>
        {overTwoHours(r, now) ? <p className="alert-text">Over 2 hours without a pathway</p> : null}
      </div>
      <Facts items={items} />
    </header>
  );
}

export function PickUpStrip({ r, role, now, onChange }: { r: Referral; role: Role; now: number; onChange: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const queue = queueOf(r);
  if (!queue) return null;
  const mine = isMine(r, store.actor(role));
  const roles = QUEUE_INFO[queue].roles;
  const first = roles[0];
  const act = (rule: Parameters<typeof store.update>[1]) => {
    try { store.update(r.id, rule); setError(null); onChange(); } catch (e) { setError(errorMessage(e)); }
  };
  return (
    <section className="panel pickup-strip" aria-label="Who has this referral">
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
      <InlineError message={error} />
    </section>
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
  const items: [string, ReactNode][] = [["Referral outcome", `${aid.outcome}${r.preTriageBy ? `, by ${r.preTriageBy}` : ""}`]];
  const add = (label: string, values: string[]) => { if (values.length) items.push([label, list(values)]); };
  add("Systems checked", aid.systems); add("Background gathered", aid.background); add("Information required", aid.required);
  add("Risks identified", aid.risks); add("Agencies involved", aid.agencies); add("Community options", aid.options);
  if (aid.contacts) items.push(["Contacts made", aid.contacts]);
  if (aid.locality) items.push(["Locality", aid.locality]);
  if (aid.earlyMdt) items.push(["Early MDT needed", aid.mdtReasons.length ? `Yes: ${list(aid.mdtReasons)}` : "Yes"]);
  return <div className="context-block"><h3>Pre-triage summary</h3><Facts items={items} /></div>;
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

export function ReferralDocumentPanel({ r }: { r: Referral }) {
  const d = r.document;
  const about = [d.dateOfBirth || d.age > 0 ? d.sex : "", d.dateOfBirth ? `born ${formatDob(d.dateOfBirth)}` : "", d.age > 0 ? `age ${d.age}` : "", d.admitted > 0 ? `admitted ${formatDate(d.admitted)}` : ""].filter(Boolean).join(", ");
  const referrer = [d.referrer, d.referrerRole, d.referrerPhone].filter(Boolean).join(", ");
  const sections: [string, string][] = [["About the patient", about], ["Admission reason", d.admissionReason], ["History", d.history], ["Reason for referral", d.reasonForReferral], ["Before admission", d.baseline], ["Now", d.now], ["Cognition", d.cognition], ["Home", d.home], ["Support", d.support]];
  const after: [string, string][] = [["What the patient wants", d.wishes], ["Referrer", referrer]];
  return (
    <section className="panel section-panel" aria-labelledby="document-heading">
      <h2 id="document-heading">Referral document</h2>
      <p className="hint">Linked file in the real build. It isn't copied into the List.</p>
      <div className="document-body" tabIndex={0} role="group" aria-labelledby="document-heading">
        {sections.filter(([, text]) => text).map(([label, text]) => <div key={label} className="document-section"><h3>{label}</h3><p>{text}</p></div>)}
        {d.risks.length ? <div className="document-section"><h3>Risks</h3><ul>{d.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul></div> : null}
        {after.filter(([, text]) => text).map(([label, text]) => <div key={label} className="document-section"><h3>{label}</h3><p>{text}</p></div>)}
      </div>
    </section>
  );
}

export function TimelinePanel({ r }: { r: Referral }) {
  const events = [...r.timeline].reverse();
  return (
    <section className="panel section-panel" aria-labelledby="timeline-heading">
      <div className="panel-heading"><h2 id="timeline-heading">Timeline</h2><p className="hint">Newest first</p></div>
      <ol className="timeline" tabIndex={0} aria-labelledby="timeline-heading">
        {events.map((e, i) => (
          <li key={`${e.at}-${i}`}>
            <p className="timeline-meta"><time dateTime={new Date(e.at).toISOString()}>{formatDateTime(e.at)}</time>, {e.by} ({e.role})</p>
            <p>{e.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
