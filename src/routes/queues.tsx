import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { InlineError, Skeleton } from "@/components/form-fields";
import { store, useDemo, type DemoState } from "@/data/store";
import { queueSummaries } from "@/domain/insights";
import { HOME_AREAS, HOSPITALS } from "@/domain/listChoices";
import { QUEUES, type Queue, type Referral } from "@/domain/types";
import { HOME_QUEUE, QUEUE_INFO, formatNhs, nextToPickUp, overTwoHours, pickUp, queueList, waitText } from "@/domain/workflow";
import { useNow } from "@/hooks/use-now";
import { errorMessage, formatDateTime } from "@/lib/format";
import { canView, usePermissions } from "@/lib/permissions";
import { matchesSearch, openRows } from "@/lib/queue-search";

export const Route = createFileRoute("/queues")({
  validateSearch: (search: Record<string, unknown>): { queue?: string } => {
    const queue = search["queue"];
    return typeof queue === "string" && queue ? { queue } : {};
  },
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Queues — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Queues — Care Transfer Hub demo" },
      { property: "og:description", content: "Queues — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const PAGE = 25;
const PATHWAY_QUEUES: Queue[] = ["ASC sourcing", "P2 sourcing", "Discharge planning"];

function Page() {
  const state = useDemo();
  const settings = usePermissions();
  const search = Route.useSearch();
  if (!state.ready) return <><h1>Queues</h1><Skeleton lines={8} /></>;
  const asked = QUEUES.find((q) => q === search.queue);
  if (asked && !canView(settings, state.role, asked)) {
    return (
      <>
        <h1>{asked}</h1>
        <p className="not-found-text">The {state.role} role can’t view this queue.</p>
        <p><Link to="/queues" search={{}}>Go to your own queue</Link></p>
      </>
    );
  }
  return <QueuesView state={state} />;
}

function QueuesView({ state }: { state: DemoState }) {
  const { role, referrals } = state;
  const settings = usePermissions(); // redraw when an admin changes who works a queue
  const now = useNow();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const queue: Queue = QUEUES.find((q) => q === search.queue) ?? HOME_QUEUE[role] ?? "Pre-triage";
  const [text, setText] = useState("");
  const [hospital, setHospital] = useState("");
  const [area, setArea] = useState("");
  const [more, setMore] = useState({ key: "", count: PAGE });
  const [pickError, setPickError] = useState<{ key: string; message: string } | null>(null);

  // When the role changes, go to that role's own queue.
  const lastRole = useRef(role);
  useEffect(() => {
    if (lastRole.current === role) return;
    lastRole.current = role;
    void navigate({ to: "/queues", search: {}, replace: true });
  }, [role, navigate]);

  // Queues an admin has hidden from this role are left out of the list and out of the search.
  const summaries = useMemo(() => queueSummaries(referrals, now).filter((s) => canView(settings, role, s.queue)), [referrals, now, settings, role]);
  const allOpen = useMemo(() => openRows(referrals).filter((row) => canView(settings, role, row.queue)), [referrals, settings, role]);
  const inQueue = useMemo(() => queueList(referrals, queue).map((r) => ({ r, queue })), [referrals, queue]);
  const searching = text.trim() !== "";
  const scope = useMemo(() => (searching ? allOpen.filter((row) => matchesSearch(row, text)).map(({ r, queue: q }) => ({ r, queue: q })) : inQueue), [searching, allOpen, inQueue, text]);
  const total = searching ? allOpen.length : inQueue.length;
  const matching = useMemo(() => scope.filter(({ r }) => (!hospital || r.hospital === hospital) && (!area || r.homeArea === area)), [scope, hospital, area]);
  const viewKey = `${queue}|${text}|${hospital}|${area}`;
  const limit = more.key === viewKey ? more.count : PAGE;
  const rows = matching.slice(0, limit);
  const filtered = searching || hospital !== "" || area !== "";
  const clear = () => { setText(""); setHospital(""); setArea(""); };

  const info = QUEUE_INFO[queue];
  const canWork = info.roles.includes(role);
  const pickKey = `${queue}|${role}`;
  const selectQueue = (next: string) => { void navigate({ to: "/queues", search: { queue: next } }); };
  const pickUpNext = () => {
    const next = nextToPickUp(referrals, queue, role);
    if (!next) { setPickError({ key: pickKey, message: "Nothing in this queue is waiting to be picked up." }); return; }
    try {
      store.update(next.id, pickUp);
      void navigate({ to: "/referral/$id", params: { id: String(next.id) } });
    } catch (e) { setPickError({ key: pickKey, message: errorMessage(e) }); }
  };

  const infoQueue = !searching && queue === "Awaiting information";
  const showPathway = !searching && PATHWAY_QUEUES.includes(queue);
  const waitHeading = infoQueue ? "Waiting for ward" : "Waiting";
  const placeHeading = showPathway ? "Pathway" : "Home area";

  return (
    <div className="queues-layout">
      <nav className="queue-list" aria-label="Queues">
        <ul>
          {summaries.map((s) => (
            <li key={s.queue}>
              <button type="button" className="queue-button" aria-current={s.queue === queue ? "true" : undefined} onClick={() => selectQueue(s.queue)}>
                <span className="queue-button-top"><span className="queue-name">{s.queue}</span><span className="queue-count">{s.count}</span></span>
                {HOME_QUEUE[role] === s.queue ? <span className="queue-yours">Your queue</span> : null}
                {s.overTwoHours > 0 ? <span className="queue-over">{s.overTwoHours} over 2 hours</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="queue-main">
        <div className="field queue-select">
          <label htmlFor="queue-select">Queue</label>
          <select id="queue-select" value={queue} onChange={(event) => selectQueue(event.target.value)}>
            {summaries.map((s) => <option key={s.queue} value={s.queue}>{s.queue} ({s.count}){HOME_QUEUE[role] === s.queue ? ", your queue" : ""}{s.overTwoHours > 0 ? `, ${s.overTwoHours} over 2 hours` : ""}</option>)}
          </select>
        </div>
        <div className="queue-heading">
          <div>
            <h1>{queue}</h1>
            <p className="queue-blurb">{info.blurb}</p>
          </div>
          <div className="queue-pick">
            {canWork ? <button type="button" className="btn btn-main" onClick={pickUpNext}>Pick up next referral</button> : <p className="queue-roles">Picked up by: {info.roles.join(", ")}.</p>}
            <InlineError message={pickError?.key === pickKey ? pickError.message : null} />
          </div>
        </div>
        <div className="queue-filters" role="search">
          <div className="field">
            <label htmlFor="queue-search">Search all open referrals</label>
            <input id="queue-search" type="search" value={text} placeholder="Name, NHS number or Mosaic PIN" onChange={(event) => setText(event.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="queue-hospital">Hospital</label>
            <select id="queue-hospital" value={hospital} onChange={(event) => setHospital(event.target.value)}>
              <option value="">All hospitals</option>
              {HOSPITALS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="queue-area">Home area</label>
            <select id="queue-area" value={area} onChange={(event) => setArea(event.target.value)}>
              <option value="">All home areas</option>
              {HOME_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <p className="queue-showing" role="status">
          Showing {rows.length} of {total}{searching ? " open referrals in every queue" : ""}
          {filtered ? <> <button type="button" className="btn btn-quiet btn-inline" onClick={clear}>Clear search</button></> : null}
        </p>
        {rows.length === 0 ? (
          <div className="panel empty-state">
            <p>{filtered ? "No referrals match your search or filters." : "Nothing is waiting in this queue."}</p>
            {filtered ? <button type="button" className="btn btn-secondary" onClick={clear}>Clear search</button> : null}
          </div>
        ) : (
          <div className="panel table-panel">
            <table className="data-table">
              <caption className="visually-hidden">{searching ? "Search results" : `${queue} queue`}, longest wait first</caption>
              <thead>
                <tr>
                  <th scope="col">Patient</th>
                  <th scope="col">Hospital and ward</th>
                  {searching ? <th scope="col">Queue</th> : null}
                  <th scope="col">{placeHeading}</th>
                  <th scope="col">Received</th>
                  <th scope="col">{waitHeading}</th>
                  <th scope="col">Status</th>
                  <th scope="col">With</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ r, queue: rowQueue }) => (
                  <QueueRow key={r.id} r={r} now={now} queueName={searching ? rowQueue : null} place={showPathway ? r.pathway ?? "Not set" : r.homeArea ?? "Not recorded"} placeHeading={placeHeading} waitHeading={waitHeading} sinceRequest={infoQueue} />
                ))}
              </tbody>
            </table>
          </div>
        )}
        {matching.length > rows.length ? (
          <button type="button" className="btn btn-secondary show-more" onClick={() => setMore({ key: viewKey, count: limit + PAGE })}>Show more ({matching.length - rows.length} more)</button>
        ) : null}
      </div>
    </div>
  );
}

function QueueRow({ r, now, queueName, place, placeHeading, waitHeading, sinceRequest }: { r: Referral; now: number; queueName: Queue | null; place: string; placeHeading: string; waitHeading: string; sinceRequest: boolean }) {
  const over = overTwoHours(r, now);
  const since = sinceRequest && r.infoRequestedAt !== null ? r.infoRequestedAt : r.received;
  return (
    <tr>
      <td data-label="Patient">
        <Link to="/referral/$id" params={{ id: String(r.id) }} className="patient-link">{r.name}</Link>
        <span className="cell-sub">{formatNhs(r.nhsNumber)}{r.document.age > 0 ? `, age ${r.document.age}` : ""}</span>
      </td>
      <td data-label="Hospital and ward">{r.hospital}<span className="cell-sub">{r.currentWard ?? r.ward ?? "Ward not recorded"}</span></td>
      {queueName ? <td data-label="Queue">{queueName}</td> : null}
      <td data-label={placeHeading}>{place}</td>
      <td data-label="Received" className="nowrap">{formatDateTime(r.received)}</td>
      <td data-label={waitHeading} className="nowrap">
        <span className={over ? "wait-over" : undefined}>{waitText(since, now)}{over ? (sinceRequest ? ", over 2 h since received" : ", over 2 h") : ""}</span>
      </td>
      <td data-label="Status">{r.status}</td>
      <td data-label="With">{r.pickedUp ? `In progress: ${r.pickedUp.name}, ${waitText(r.pickedUp.at, now)}` : "Not started"}</td>
    </tr>
  );
}
