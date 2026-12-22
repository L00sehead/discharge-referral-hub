import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useMemo, useState } from "react";
import { BarList, ChartCard } from "@/components/charts";
import { Skeleton } from "@/components/form-fields";
import { useDemo } from "@/data/store";
import { useNow } from "@/hooks/use-now";
import { formatDate } from "@/lib/format";
import { DEFAULT_BEDS, MAX_BEDS, p2Beds, parseBeds, useP2Beds, withBeds } from "@/lib/p2-beds";
import { ADMIN_ROLE } from "@/lib/permissions";
import { capacityTotals, daysBetween, delayReasons, NO_UNIT, p2People, unitSummaries, withUnit, type P2Person } from "@/lib/p2-capacity";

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

const LEAD = "A single view of P2 beds, worked out from the P2 tracker list.";
const day = (ms: number | null) => (ms === null ? "Not recorded" : formatDate(ms));
const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

function Page() {
  const state = useDemo();
  const now = useNow();
  const [open, setOpen] = useState<string[]>([]);
  const everyone = useMemo(() => p2People(now), [now]);
  const people = useMemo(() => withUnit(everyone), [everyone]);
  const leftOut = everyone.length - people.length;
  const beds = useP2Beds();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const units = useMemo(() => unitSummaries(people, now, beds), [people, now, beds]);
  if (!state.ready) return (<><h1>P2 bed capacity</h1><p className="lead">{LEAD}</p><Skeleton /></>);
  const totals = capacityTotals(people, beds), reasons = delayReasons(people);
  const byName = (a: P2Person, b: P2Person) => a.name.localeCompare(b.name);
  const dueIn = people.filter((p) => p.state === "Due in").sort((a, b) => (a.planned ?? Infinity) - (b.planned ?? Infinity) || byName(a, b));
  const waiting = people.filter((p) => p.state === "Waiting").sort((a, b) => (a.sourcing ?? Infinity) - (b.sourcing ?? Infinity) || byName(a, b));
  const inBed = (unit: string) => people.filter((p) => p.state === "In a bed" && (p.unit ?? NO_UNIT) === unit).sort((a, b) => (a.admitted ?? 0) - (b.admitted ?? 0) || byName(a, b));
  const recordIds = new Map(state.referrals.map((r) => [r.name, r.id]));
  /** The patient's name, as a link to their hub record when one has the same name. */
  const patient = (p: P2Person) => { const id = recordIds.get(p.name); return id === undefined ? p.name : <Link to="/referral/$id" params={{ id: String(id) }} className="patient-link">{p.name}</Link>; };
  const linked = [...dueIn, ...waiting].filter((p) => recordIds.has(p.name)).length;
  const isAdmin = state.role === ADMIN_ROLE, changed = beds !== DEFAULT_BEDS;
  /** Keeps what is typed, and saves it as soon as it is a whole number from 0 to 99. */
  const typeBeds = (unit: string, text: string) => { setDraft((d) => ({ ...d, [unit]: text })); const n = parseBeds(text); if (n !== null) p2Beds.set(withBeds(beds, unit, n)); };
  const leaveBeds = (unit: string) => setDraft((d) => { const { [unit]: _gone, ...rest } = d; return rest; });
  const toggle = (unit: string) => setOpen((now) => (now.includes(unit) ? now.filter((u) => u !== unit) : [...now, unit]));
  return (
    <div className="content-page is-wide">
      <div>
        <h1>P2 bed capacity</h1>
        <p className="lead">{LEAD}</p>
      </div>
      <section className="panel section-panel" aria-labelledby="capacity-data-heading">
        <h2 id="capacity-data-heading">About these figures</h2>
        <p>These come from the synthetic copy of the P2 tracker, with dummy names. Dates are moved so the list looks as if it was taken today.</p>
        <p>The tracker does not record how many beds each unit has. Bed numbers were given by the team, and free beds are those numbers less the people in a bed now.</p>
        <p>In the two lower tables, a name that is also in the referral list opens that referral ({linked} of {dueIn.length + waiting.length} here). The two test lists were made separately, so that referral’s details will not match the tracker here; the real lists would be matched on NHS number.</p>
        {leftOut > 0 ? <p>{leftOut} people have an admission date but no unit recorded. They are left out of this page.</p> : null}
      </section>
      <dl className="figures is-compact" aria-label="P2 bed totals">
        <div className="panel figure"><dt>P2 beds open</dt><dd>{totals.beds}</dd></div>
        <div className="panel figure"><dt>In a P2 bed now</dt><dd>{totals.inBed}</dd></div>
        <div className="panel figure"><dt>Free beds now</dt><dd>{totals.free}</dd></div>
        <div className="panel figure"><dt>Accepted and due to come in</dt><dd>{totals.dueIn}</dd></div>
        <div className="panel figure"><dt>Waiting for a unit to accept</dt><dd>{totals.waiting}</dd></div>
        <div className="panel figure"><dt>In a bed but ready to leave</dt><dd>{totals.ready}</dd></div>
        <div className="panel figure"><dt>Discharge date booked</dt><dd>{totals.booked}</dd></div>
      </dl>
      <section className="lead-section" aria-labelledby="units-heading">
        <h2 id="units-heading">Beds by unit</h2>
        <p className="queue-blurb">Ready to leave means the tracker has a date the person no longer needed the bed. Free beds are the unit’s beds less the people in a bed now. Middle stay is for the people in a bed now. Choose a unit to see who is in its beds.</p>
        <div className="beds-admin">
          <p className="queue-blurb">{isAdmin ? "As Admin you can change the beds open in each unit when beds close or re-open. Changes are saved as you type." : "The Admin role can change the beds open in each unit when beds close or re-open."}</p>
          {isAdmin && changed ? <button type="button" className="btn btn-quiet btn-small" onClick={() => { setDraft({}); p2Beds.reset(); }}>Restore original bed numbers</button> : null}
        </div>
        <div className="panel table-panel">
          <table className="data-table">
            <caption className="visually-hidden">P2 beds in use and expected arrivals, by unit</caption>
            <thead><tr><th scope="col">Unit</th><th scope="col">Type</th><th scope="col">Beds</th><th scope="col">In a bed now</th><th scope="col">Free beds</th><th scope="col">Due to come in</th><th scope="col">Ready to leave</th><th scope="col">Discharge booked</th><th scope="col">Middle stay so far</th></tr></thead>
            <tbody>
              {units.map((u, index) => {
                const shown = open.includes(u.unit), id = `unit-patients-${index}`, noUnit = u.unit === NO_UNIT;
                return (
                  <Fragment key={u.unit}>
                    <tr>
                      <td data-label="Unit">
                        {u.inBed > 0 ? (
                          <button type="button" className="btn btn-quiet btn-inline unit-toggle" aria-expanded={shown} aria-controls={id} onClick={() => toggle(u.unit)}>
                            <strong>{u.unit}</strong><span className="unit-toggle-hint">{shown ? "Hide patients" : "Show patients"}</span>
                          </button>
                        ) : <strong>{u.unit}</strong>}
                      </td>
                      <td data-label="Type">{u.type || "Not recorded"}</td>
                      <td data-label="Beds">
                        {isAdmin && u.beds !== null ? (
                          <>
                            <input type="text" inputMode="numeric" className="beds-input" aria-label={`Beds open in ${u.unit}`} aria-invalid={draft[u.unit] !== undefined && parseBeds(draft[u.unit] ?? "") === null} value={draft[u.unit] ?? String(u.beds)} maxLength={2}
                              onChange={(e) => typeBeds(u.unit, e.target.value)} onBlur={() => leaveBeds(u.unit)} />
                            {draft[u.unit] !== undefined && parseBeds(draft[u.unit] ?? "") === null ? <span className="cell-sub beds-error">Enter a whole number from 0 to {MAX_BEDS}</span> : null}
                          </>
                        ) : (u.beds ?? "Not recorded")}
                        {u.beds !== null && u.usualBeds !== null && u.beds !== u.usualBeds ? <span className="cell-sub">Usually {u.usualBeds}, {u.beds > u.usualBeds ? "flexed to" : "now"} {u.beds}</span> : null}
                      </td>
                      <td data-label="In a bed now">{u.inBed}</td>
                      <td data-label="Free beds">{u.free === null ? "Not recorded" : u.free < 0 ? `${-u.free} over` : u.free}</td>
                      <td data-label="Due to come in">{u.dueIn}</td>
                      <td data-label="Ready to leave">{u.ready}</td>
                      <td data-label="Discharge booked">{u.booked}</td>
                      <td data-label="Middle stay so far">{u.medianStay === null ? "Nobody in a bed" : days(Math.round(u.medianStay))}</td>
                    </tr>
                    {shown ? (
                      <tr id={id} className="expand-row">
                        <td colSpan={9} className="expand-cell">
                          {noUnit ? <p className="hint">These people have an admission date in the tracker but nothing under “Accepted by”. The first unit asked, and its answer, is shown instead.</p> : null}
                          <table className="data-table">
                            <caption className="visually-hidden">People in a bed in {u.unit}, longest stay first</caption>
                            <thead><tr><th scope="col">Patient</th><th scope="col">{noUnit ? "First unit asked" : "Area or floor"}</th><th scope="col">Admitted</th><th scope="col">Stay so far</th><th scope="col">Ready to leave since</th><th scope="col">Discharge booked</th><th scope="col">Note</th></tr></thead>
                            <tbody>
                              {inBed(u.unit).map((p) => (
                                <tr key={p.name}>
                                  <td data-label="Patient">{p.name}<span className="cell-sub">{p.pathway ?? "Pathway not recorded"}</span></td>
                                  {noUnit
                                    ? <td data-label="First unit asked">{p.firstUnit ?? "Not recorded"}<span className="cell-sub">{p.firstResponse ?? "No answer recorded"}</span></td>
                                    : <td data-label="Area or floor">{p.floor ?? "Not recorded"}</td>}
                                  <td data-label="Admitted" className="nowrap">{day(p.admitted)}</td>
                                  <td data-label="Stay so far" className="nowrap">{p.admitted === null ? "Not recorded" : days(daysBetween(p.admitted, now))}</td>
                                  <td data-label="Ready to leave since" className="nowrap">{p.nctr === null ? "Not ready" : day(p.nctr)}</td>
                                  <td data-label="Discharge booked" className="nowrap">{p.booked === null ? "No date" : day(p.booked)}</td>
                                  <td data-label="Note">{p.status ?? ""}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="chart-grid">
        <section className="lead-section" aria-labelledby="due-heading">
          <h2 id="due-heading">Accepted and due to come in</h2>
          <div className="panel table-panel">
            <table className="data-table">
              <caption className="visually-hidden">People a unit has accepted who have not yet been admitted, soonest first</caption>
              <thead><tr><th scope="col">Patient</th><th scope="col">Going to</th><th scope="col">Planned transfer</th><th scope="col">Transfer</th></tr></thead>
              <tbody>
                {dueIn.map((p) => (
                  <tr key={p.name}>
                    <td data-label="Patient">{patient(p)}<span className="cell-sub">From {p.hospital ?? "hospital not recorded"}</span></td>
                    <td data-label="Going to">{p.unit}<span className="cell-sub">{p.pathway ?? "Pathway not recorded"}</span></td>
                    <td data-label="Planned transfer" className="nowrap">{day(p.planned)}</td>
                    <td data-label="Transfer">{p.transfer === "Yes" ? "Arranged" : (p.transfer ?? "Not recorded")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="lead-section" aria-labelledby="waiting-heading">
          <h2 id="waiting-heading">Waiting for a unit to accept</h2>
          <div className="panel table-panel">
            <table className="data-table">
              <caption className="visually-hidden">People with no unit yet, longest wait first</caption>
              <thead><tr><th scope="col">Patient</th><th scope="col">Pathway</th><th scope="col">Waiting</th><th scope="col">First unit asked</th></tr></thead>
              <tbody>
                {waiting.map((p) => (
                  <tr key={p.name}>
                    <td data-label="Patient">{patient(p)}<span className="cell-sub">From {p.hospital ?? "hospital not recorded"}</span></td>
                    <td data-label="Pathway">{p.pathway ?? "Not recorded"}</td>
                    <td data-label="Waiting" className="nowrap">{p.sourcing === null ? "Not recorded" : days(daysBetween(p.sourcing, now))}</td>
                    <td data-label="First unit asked">{p.firstUnit ?? "None yet"}<span className="cell-sub">{p.firstUnit ? (p.firstResponse ? `${p.firstResponse}${p.rejection ? `: ${p.rejection}` : ""}` : "No answer recorded") : ""}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      <ChartCard wide title="Why people who are ready to leave are still in a bed" columns={["Recorded delay reason", "People"]} rows={reasons.map((r) => [r.name, r.count])}>
        <BarList items={reasons} />
      </ChartCard>
    </div>
  );
}
