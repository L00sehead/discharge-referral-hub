import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { InlineError, SelectField } from "@/components/form-fields";
import { IntakeResults } from "@/components/intake-results";
import { RunControls, RunSteps, prefersReducedMotion, showOutcome, useRunPlayer } from "@/components/run-player";
import type { Demo } from "@/content/quickWins";
import { BOARD, incomingReferrals } from "@/data/incoming";
import { store, useDemo } from "@/data/store";
import { ROUTES, fieldValue, gpCandidates, gpSteps, gpSummary, readRow, runIntake, sendGpSummary, sitrep, sitrepSteps, watcherSteps, type Incoming, type IntakeResult, type RowResult, type RunStep, type Sitrep } from "@/domain/automation";
import type { Referral } from "@/domain/types";
import { errorMessage, formatTime } from "@/lib/format";

const ROW_MS = 500;
const outcomeLine = (result: IntakeResult) => `Finished. ${result.outcome}.`;

/** The prepared samples, made once for each start or reset of the demo, so they don't change on every clock tick. */
function useSamples(): Incoming[] {
  const { ready, seededAt } = useDemo();
  return useMemo(() => (ready ? incomingReferrals(store.getState().referrals, Date.now()) : []), [ready, seededAt]);
}

/** The file the Extramed watcher saves isn't an email, and it is only shown once it has been found. */
const fromWatcher = (sample: Incoming) => sample.key === "extramed";

/** What arrived. While `hidden`, it keeps its space so the page doesn't jump when it appears. */
function Arrival({ sample, hidden = false }: { sample: Incoming; hidden?: boolean }) {
  const kind = fromWatcher(sample) ? "file" : sample.file === "No attachment" || /pdf$/i.test(sample.file) ? "email" : "form";
  return (
    <div className={hidden ? "arrival is-unstarted" : "arrival"} aria-hidden={hidden ? true : undefined}>
      <p className="arrival-kind">Made-up {kind}</p>
      <dl>
        <div><dt>From</dt><dd>{sample.from}</dd></div>
        <div><dt>Subject</dt><dd>{sample.subject}</dd></div>
        <div><dt>File</dt><dd>{sample.file}</dd></div>
        <div><dt>Arrived</dt><dd>{sample.minutesAgo} {sample.minutesAgo === 1 ? "minute" : "minutes"} ago</dd></div>
      </dl>
    </div>
  );
}

function IntakeRun({ mode }: { mode: "check" | "agent" | "routes" }) {
  const samples = useSamples();
  const offered = mode === "routes" ? samples : samples.filter((s) => s.route === "R1");
  const [key, setKey] = useState(mode === "check" ? "crh-gaps" : "crh-complete");
  const [made, setMade] = useState<{ sample: Incoming; result: IntakeResult; count: number } | null>(null);
  const player = useRunPlayer();
  const sample = offered.find((s) => s.key === key) ?? offered[0];
  if (!sample) return null;
  const choose = (next: string) => { player.reset(); setMade(null); setKey(next); };
  // The result is worked out once, here, and kept.
  const start = () => {
    const all = store.getState().referrals, now = Date.now();
    const result = mode === "check" ? runIntake(sample, all, now, true) : runIntake(sample, all, now);
    setMade((before) => ({ sample, result, count: (before?.count ?? 0) + 1 }));
    player.start(result.steps);
  };
  return (
    <div className={`run-layout${offered.length > 4 ? " is-many" : ""}`}>
      <fieldset className="choice-group sample-list">
        <legend>What arrives</legend>
        <div className="sample-options">
        {offered.map((s) => (
          <label key={s.key} className="sample-option">
            <input type="radio" name={`sample-${mode}`} value={s.key} checked={s.key === sample.key} onChange={() => choose(s.key)} />
            <span>
              <span className="sample-label">{s.label}</span>
              <span className="sample-note">{ROUTES[s.route].name}. {s.shows}</span>
            </span>
          </label>
        ))}
        </div>
      </fieldset>
      <div className="run-stage">
        <Arrival sample={sample} hidden={fromWatcher(sample) && player.run.phase === "idle"} />
        <RunControls run={player.run} startLabel={mode === "check" ? "Save the PDF and start the check" : "Start the run"} onStart={start} onSkip={player.skip} />
        <RunSteps run={player.run} outcome={made ? outcomeLine(made.result) : ""} />
      </div>
      {made && player.run.phase === "finished" ? <IntakeResults key={`${made.sample.key}-${made.count}`} sample={made.sample} result={made.result} onActed={player.completeStaff} /> : null}
    </div>
  );
}

interface BoardPlan { rows: RowResult[]; fresh: { sample: Incoming; result: IntakeResult } | null; steps: RunStep[]; count: number }

function ExtramedRun() {
  const samples = useSamples();
  const player = useRunPlayer();
  const [plan, setPlan] = useState<BoardPlan | null>(null);
  const [read, setRead] = useState(0);
  const timer = useRef<number | null>(null);
  const stop = () => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = null; };
  useEffect(() => stop, []);

  const afterBoard = (next: BoardPlan, instant: boolean) => {
    setRead(BOARD.length);
    if (next.fresh) player.start([...next.steps, ...next.fresh.result.steps], { instant });
  };
  // Everything is worked out once, when the board is checked, and kept.
  const start = () => {
    stop(); player.reset();
    const all = store.getState().referrals, now = Date.now();
    const sampleFor = (key?: string) => samples.find((s) => s.key === key);
    const alreadyIn = (key?: string) => { const s = sampleFor(key); const nhs = s ? fieldValue(s, "nhsNumber").replace(/\s/g, "") : ""; return !!nhs && all.some((r) => r.nhsNumber === nhs); };
    const rows = BOARD.map((row) => readRow(row, alreadyIn(row.incoming)));
    const newRow = BOARD.find((row) => rows.find((r) => r.key === row.key)?.result === "New");
    const sample = newRow ? sampleFor(newRow.incoming) : undefined;
    const next: BoardPlan = { rows, fresh: sample ? { sample, result: runIntake(sample, all, now) } : null, steps: newRow && sample ? watcherSteps(newRow, now) : [], count: (plan?.count ?? 0) + 1 };
    setPlan(next);
    if (prefersReducedMotion()) { afterBoard(next, false); return; }
    setRead(0);
    const tick = (done: number) => {
      timer.current = window.setTimeout(() => {
        if (done + 1 >= BOARD.length) { timer.current = null; afterBoard(next, false); return; }
        setRead(done + 1); tick(done + 1);
      }, ROW_MS);
    };
    tick(0);
  };
  const reading = plan !== null && read < BOARD.length;
  const finished = plan !== null && !reading && (plan.fresh ? player.run.phase === "finished" : true);
  const skip = () => { if (reading && plan) { stop(); afterBoard(plan, true); } else player.skip(); };
  // The robot has found the file once its own steps are done and the intake flow takes over.
  const found = plan !== null && !reading && (player.run.phase === "finished" || (player.run.phase === "playing" && player.run.done >= plan.steps.length));

  return (
    <div className="run-layout is-board">
      <div className="board-area">
        <div className="board">
          <p className="board-title"><strong>Made-up whiteboard</strong></p>
          <p className="board-note">The real board looks different, and what each colour means still needs confirming with the trust.</p>
          <div className="board-scroll" tabIndex={0} role="region" aria-label="Made-up whiteboard table">
            <table>
              <thead><tr><th scope="col">Ward</th><th scope="col">Patient</th><th scope="col">Status</th><th scope="col">Icons</th><th scope="col">Robot</th></tr></thead>
              <tbody>
                {BOARD.map((row, i) => (
                  <tr key={row.key} className={reading && i === read ? "is-reading" : undefined}>
                    <td>{row.ward}</td>
                    <td>{row.patient}</td>
                    <td><span className="board-status"><span className={`dot dot-${row.colour.toLowerCase()}`} aria-hidden="true" />{row.colour}</span></td>
                    <td>{row.icons.join(", ")}</td>
                    <td>{plan && i < read ? plan.rows[i]?.text : reading && i === read ? "Reading" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="button-row">
          {plan === null ? <button type="button" className="btn btn-main" disabled={samples.length === 0} onClick={() => start()}>Check the board now</button> : null}
          {plan !== null && !finished ? <button type="button" className="btn btn-secondary" onClick={skip}>Skip to the end</button> : null}
          {finished ? <button type="button" className="btn btn-secondary" onClick={() => start()}>Run again</button> : null}
          <p className="hint">In practice this would run every 5 minutes.</p>
        </div>
      </div>
      <div className="run-stage">
        {plan?.fresh ? <Arrival sample={plan.fresh.sample} hidden={!found} /> : null}
        <RunSteps run={player.run} outcome={plan?.fresh ? outcomeLine(plan.fresh.result) : ""} />
        <p role="status" className="run-outcome">{plan && !reading && !plan.fresh ? "Nothing new on the board." : ""}</p>
      </div>
      {plan?.fresh && player.run.phase === "finished" ? <IntakeResults key={plan.count} sample={plan.fresh.sample} result={plan.fresh.result} onActed={player.completeStaff} /> : null}
    </div>
  );
}

function SitrepRun() {
  const player = useRunPlayer();
  const [report, setReport] = useState<Sitrep | null>(null);
  const [copied, setCopied] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const start = () => {
    setCopied("");
    setReport(sitrep(store.getState().referrals, Date.now()));
    player.start(sitrepSteps);
  };
  const copy = async () => {
    if (!report) return;
    try { await navigator.clipboard.writeText(report.text); setCopied("Copied"); } catch { setCopied("Copying isn't available in this browser."); }
  };
  const done = report !== null && player.run.phase === "finished";
  useEffect(() => { if (done) showOutcome(heading.current); }, [done]);
  return (
    <div className="run-layout is-single">
      <div className="run-stage">
        <RunControls run={player.run} startLabel="Produce today's sitrep" onStart={start} onSkip={player.skip} />
        <RunSteps run={player.run} outcome="Finished. Today's sitrep is ready." />
      </div>
      {done ? (
        <section className="run-results" aria-labelledby="sitrep-heading">
          <h3 id="sitrep-heading" ref={heading} tabIndex={-1} className="outcome-heading">{report.title}</h3>
          <div className="sitrep-grid">
            {report.sections.map((section) => (
              <table key={section.title} className="plain-table panel sitrep-table">
                <caption>{section.title}</caption>
                <tbody>{section.rows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td className="number">{row.value.toLocaleString("en-GB")}</td></tr>)}</tbody>
              </table>
            ))}
          </div>
          <div className="button-row">
            <button type="button" className="btn btn-secondary" onClick={() => void copy()}>Copy as text</button>
            <p role="status">{copied}</p>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function GpRun() {
  const { referrals, ready } = useDemo();
  const player = useRunPlayer();
  const candidates = useMemo(() => gpCandidates(referrals), [referrals]);
  const [chosen, setChosen] = useState("");
  const [kept, setKept] = useState<Referral | null>(null);
  const [sentAt, setSentAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (sentAt !== null) showOutcome(heading.current); }, [sentAt]);
  const label = (r: Referral) => `${r.name}, ${r.hospital}, ${r.pathway ?? ""}`;
  const current = kept ?? candidates.find((r) => label(r) === chosen) ?? candidates[0];
  if (!ready) return null;
  if (!current) return <p>Nobody is waiting for a GP summary. Reset the demo to start again.</p>;
  const summary = gpSummary(current);
  const send = () => {
    const r = current;
    setKept(r); setError(null); setSentAt(null);
    player.start(gpSteps(r), { onFinish: () => {
      try { store.update(r.id, sendGpSummary, "Admin"); setSentAt(Date.now()); } catch (e) { setError(errorMessage(e)); }
    } });
  };
  const again = () => { player.reset(); setKept(null); setSentAt(null); setError(null); setChosen(""); };
  const finished = player.run.phase === "finished";
  return (
    <div className="run-layout is-gp">
      <div className="run-stage">
        {kept ? null : <SelectField label="Person whose discharge is confirmed" value={label(current)} onChange={setChosen} options={candidates.map(label)} />}
        <div className="panel letter-panel">
          <p className="letter-to"><strong>{summary.practice}</strong></p>
          <p className="hint">Draft transfer summary for {current.name}, to be sent by {summary.channel}</p>
          <dl className="letter-lines">{summary.lines.map((l) => <div key={l.label}><dt>{l.label}</dt><dd>{l.value}</dd></div>)}</dl>
        </div>
      </div>
      <div className="run-stage">
        <div className="button-row">
          {player.run.phase === "idle" ? <button type="button" className="btn btn-main" onClick={send}>Confirm the discharge and send</button> : null}
          {player.run.phase === "playing" ? <button type="button" className="btn btn-secondary" onClick={player.skip}>Skip to the end</button> : null}
          {finished ? <button type="button" className="btn btn-secondary" onClick={again}>Run again</button> : null}
        </div>
        <RunSteps run={player.run} outcome={error ? "" : "Finished. The summary was sent."} />
        <InlineError message={error} />
        {finished && sentAt !== null ? (
          <div className="panel success-notice">
            <h3 ref={heading} tabIndex={-1} className="outcome-heading">Sent to {summary.practice} by {summary.channel} at {formatTime(sentAt)}. The referral is closed.</h3>
            <p><Link to="/referral/$id" params={{ id: String(current.id) }}>Open {current.name}'s referral</Link></p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AppRun() {
  const navigate = useNavigate();
  return (
    <div className="run-layout is-single">
      <p>This one is built into the demo. Pick up a referral in Pre-triage to use it.</p>
      <div className="button-row">
        <button type="button" className="btn btn-main" onClick={() => { store.setRole("Care coordinator"); void navigate({ to: "/queues" }); }}>Open the queues as a care coordinator</button>
      </div>
    </div>
  );
}

export function QuickWinRun({ demo }: { demo: Demo }) {
  if (demo === "check" || demo === "agent" || demo === "routes") return <IntakeRun mode={demo} />;
  if (demo === "extramed") return <ExtramedRun />;
  if (demo === "sitrep") return <SitrepRun />;
  if (demo === "gp") return <GpRun />;
  return <AppRun />;
}
