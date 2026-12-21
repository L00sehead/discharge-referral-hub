import { useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CheckBox, CheckGroup, Facts, InlineError, RadioGroup, SelectField, TextAreaField, TextField } from "@/components/form-fields";
import { store } from "@/data/store";
import { AID, BROKERAGE_ROUTES, DESTINATIONS, INITIAL_DECISIONS, NOT_DISCHARGED, OPEN_STATUSES, OUTCOME, OUTCOMES, PATHWAYS, PRIMARY_REASONS, REASONS, UNIT_DECISIONS, UNIT_MAIN_REASONS, UNIT_SECONDARY_REASONS } from "@/domain/listChoices";
import type { Actor, PreTriageAid, Referral } from "@/domain/types";
import { agreePathway, closeReferral, completePreTriage, decline, escalate, informationReceived, logChase, pathwayOptional, returnToPreTriage, returnToTriage, saveProgress, sendForRetriage, suggestStatus, type ProgressInput } from "@/domain/workflow";
import { dateFieldValue, errorMessage, fromDateInput, toDateInput } from "@/lib/format";

type Rule = (r: Referral, actor: Actor, now: number) => Referral;
/** Called after a rule has been applied, with the saved referral and the first words of the success message. */
export type Done = (next: Referral, lead: string) => void;
interface FormProps { r: Referral; onDone: Done }

/** Runs a workflow rule through the store. A refusal becomes an inline message and the form keeps what was typed. */
function useRule(id: number, onDone: Done) {
  const [error, setError] = useState<string | null>(null);
  const run = (rule: Rule, lead: string) => {
    try { const next = store.update(id, rule); setError(null); onDone(next, lead); } catch (e) { setError(errorMessage(e)); }
  };
  return { error, run };
}
const submit = (action: () => void) => (event: FormEvent) => { event.preventDefault(); action(); };

/** A secondary action that opens a short reason box before it runs. */
function ReasonAction({ r, onDone, label, prompt, lead, rule }: FormProps & { label: string; prompt: string; lead: string; rule: (why: string) => Rule }) {
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState("");
  const { error, run } = useRule(r.id, onDone);
  if (!open) return <button type="button" className="btn btn-secondary" aria-expanded={false} onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form className="reason-box" noValidate onSubmit={submit(() => run(rule(why), lead))}>
      <TextAreaField label={prompt} value={why} onChange={setWhy} rows={2} autoFocus />
      <div className="button-row">
        <button type="submit" className="btn btn-main">{label}</button>
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <InlineError message={error} />
    </form>
  );
}

const BLANK_AID: PreTriageAid = { systems: [], background: [], required: [], risks: [], agencies: [], options: [], contacts: "", locality: "", earlyMdt: false, mdtReasons: [], outcome: "" };

export function PreTriageForm({ r, onDone }: FormProps) {
  const [aid, setAid] = useState<PreTriageAid>(() => r.preTriage ?? BLANK_AID);
  const [primary, setPrimary] = useState(r.primaryReason ?? "");
  const [secondary, setSecondary] = useState<string[]>(r.secondaryReasons);
  const [asked, setAsked] = useState(r.askedFor);
  const { error, run } = useRule(r.id, onDone);
  const notReady = aid.outcome === OUTCOME.notReady;
  const patch = (change: Partial<PreTriageAid>) => setAid((current) => ({ ...current, ...change }));
  const save = () => run((x, actor, now) => completePreTriage(x, actor, now, notReady ? { aid, primaryReason: primary || null, secondaryReasons: secondary, askedFor: asked } : { aid }), notReady ? "Paused." : "Saved.");
  return (
    <form noValidate onSubmit={submit(save)} className="work-form">
      <h3>Pre-triage aid</h3>
      <div className="choice-grid">
        <CheckGroup legend="Systems checked" options={AID.systems} values={aid.systems} onChange={(systems) => patch({ systems })} />
        <CheckGroup legend="Background gathered" options={AID.background} values={aid.background} onChange={(background) => patch({ background })} />
        <CheckGroup legend="Information required" options={AID.required} values={aid.required} onChange={(required) => patch({ required })} />
        <CheckGroup legend="Risks identified" options={AID.risks} values={aid.risks} onChange={(risks) => patch({ risks })} />
        <CheckGroup legend="Agencies involved" options={AID.agencies} values={aid.agencies} onChange={(agencies) => patch({ agencies })} />
        <CheckGroup legend="Community options" options={AID.options} values={aid.options} onChange={(options) => patch({ options })} />
      </div>
      <div className="field-grid">
        <TextAreaField label="Contacts made" value={aid.contacts} onChange={(contacts) => patch({ contacts })} rows={2} />
        <TextField label="Locality" value={aid.locality} onChange={(locality) => patch({ locality })} />
      </div>
      <CheckBox label="Early MDT needed" checked={aid.earlyMdt} onChange={(earlyMdt) => patch(earlyMdt ? { earlyMdt } : { earlyMdt, mdtReasons: [] })} />
      {aid.earlyMdt ? <CheckGroup legend="MDT reasons" options={AID.mdtReasons} values={aid.mdtReasons} onChange={(mdtReasons) => patch({ mdtReasons })} /> : null}
      <RadioGroup legend="Referral outcome" options={OUTCOMES} value={aid.outcome} onChange={(outcome) => patch({ outcome })} />
      {notReady ? (
        <div className="reveal">
          <SelectField label="Main reason it isn't ready" value={primary} placeholder="Choose a reason" options={PRIMARY_REASONS} onChange={(value) => { setPrimary(value); setSecondary([]); }} />
          {primary ? <CheckGroup legend="Secondary reasons" options={REASONS[primary] ?? []} values={secondary} onChange={setSecondary} /> : null}
          <TextAreaField label="What do you need from the ward?" value={asked} onChange={setAsked} rows={2} />
        </div>
      ) : null}
      <div className="button-row">
        <button type="submit" className="btn btn-main">{notReady ? "Pause and ask the ward" : "Send to triage"}</button>
      </div>
      <InlineError message={error} />
    </form>
  );
}

export function AwaitingInfoForm({ r, onDone }: FormProps) {
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const { error, run } = useRule(r.id, onDone);
  return (
    <form noValidate className="work-form" onSubmit={submit(() => run((x, actor, now) => informationReceived(x, actor, now, note), "Saved."))}>
      <TextAreaField label="Note" hint="What the ward told you, what you did to chase, or why the referral is being declined." value={note} onChange={setNote} />
      <div className="button-row">
        <button type="submit" className="btn btn-main">Information received</button>
        <button type="button" className="btn btn-secondary" onClick={() => run((x, actor, now) => logChase(x, actor, now, note), "Chase logged.")}>Log a chase</button>
        <button type="button" className="btn btn-secondary" onClick={() => setConfirming(true)}>Decline the referral</button>
      </div>
      <InlineError message={error} />
      <ConfirmDialog
        open={confirming}
        title="Decline this referral?"
        body={`${r.name}'s referral will be closed as declined. The ward would need to send a new referral.`}
        confirmLabel="Decline the referral"
        onConfirm={() => { setConfirming(false); run((x, actor, now) => decline(x, actor, now, note), "Declined."); }}
        onCancel={() => setConfirming(false)}
      />
    </form>
  );
}

export function TriageForm({ r, onDone, escalated }: FormProps & { escalated: boolean }) {
  const fixedDecision = r.triagedAt !== null && r.initialDecision ? r.initialDecision : null;
  const [decision, setDecision] = useState(fixedDecision ?? "");
  const [pathway, setPathway] = useState(r.pathway ?? "");
  const [status, setStatus] = useState(() => suggestStatus(r.pathway, fixedDecision));
  const [second, setSecond] = useState("");
  const [rationale, setRationale] = useState("");
  const { error, run } = useRule(r.id, onDone);
  const suggest = (nextPathway: string, nextDecision: string) => { const suggested = suggestStatus(nextPathway || null, nextDecision || null); if (suggested) setStatus(suggested); };
  const save = () => run((x, actor, now) => agreePathway(x, actor, now, { initialDecision: decision, pathway: pathway || null, nextStatus: status, secondPractitioner: second, rationale }), "Saved.");
  return (
    <div className="work-form">
      <form noValidate onSubmit={submit(save)} className="work-form">
        <div className="field-grid">
          {fixedDecision ? (
            <Facts items={[["Initial triage decision", fixedDecision]]} />
          ) : (
            <SelectField label="Initial triage decision" value={decision} placeholder="Choose a decision" options={INITIAL_DECISIONS} onChange={(value) => { setDecision(value); suggest(pathway, value); }} />
          )}
          <SelectField field="Triaged pathway" label={r.triagedAt === null && pathwayOptional(decision || null) ? "Triaged pathway (optional)" : "Triaged pathway"} value={pathway} placeholder="Choose a pathway" options={PATHWAYS} onChange={(value) => { setPathway(value); suggest(value, decision); }} />
          <SelectField label="Next status" hint="Suggested from the pathway. Change it if needed." value={status} placeholder="Choose a status" options={OPEN_STATUSES} onChange={setStatus} />
          <TextField label="Second practitioner" value={second} onChange={setSecond} />
        </div>
        <TextAreaField label="Rationale" value={rationale} onChange={setRationale} />
        <div className="button-row">
          <button type="submit" className="btn btn-main">Agree pathway</button>
        </div>
        <InlineError message={error} />
      </form>
      <div className="secondary-actions">
        <ReasonAction r={r} onDone={onDone} label="Return to pre-triage" prompt="Why is it going back to pre-triage?" lead="Returned." rule={(why) => (x, actor, now) => returnToPreTriage(x, actor, now, why)} />
        {escalated ? (
          <ReasonAction r={r} onDone={onDone} label="Return to triage with guidance" prompt="Guidance for the triage team" lead="Returned." rule={(why) => (x, actor, now) => returnToTriage(x, actor, now, why)} />
        ) : (
          <ReasonAction r={r} onDone={onDone} label="Escalate to shift lead" prompt="Why can't a pathway be agreed?" lead="Escalated." rule={(why) => (x, actor, now) => escalate(x, actor, now, why)} />
        )}
      </div>
    </div>
  );
}

export function ProgressForm({ r, onDone, variant }: FormProps & { variant: "asc" | "p2" | "planning" }) {
  const [status, setStatus] = useState(r.status);
  const [update, setUpdate] = useState("");
  const [worker, setWorker] = useState(r.allocatedWorker ?? "");
  const [ward, setWard] = useState(r.currentWard ?? "");
  const [sent, setSent] = useState(toDateInput(r.sentToBrokerageAt));
  const [route, setRoute] = useState(r.brokerageRoute ?? "");
  const [confirmed, setConfirmed] = useState(toDateInput(r.provisionConfirmedAt));
  const [unit, setUnit] = useState(r.unitDecision ?? "");
  const [unitMain, setUnitMain] = useState(r.unitMainReason ?? "");
  const [unitSecond, setUnitSecond] = useState(r.unitSecondaryReason ?? "");
  const [planned, setPlanned] = useState(toDateInput(r.plannedDischarge));
  const { error, run } = useRule(r.id, onDone);
  const rejected = unit === "REJECTED";
  const save = () => {
    // Only the fields this form shows are sent. Blank ones are sent as null.
    const input: ProgressInput = { status, update, allocatedWorker: worker.trim() || null, currentWard: ward.trim() || null };
    if (variant === "asc") { input.sentToBrokerageAt = dateFieldValue(sent, r.sentToBrokerageAt); input.brokerageRoute = route || null; }
    if (variant === "p2") { input.unitDecision = unit || null; if (rejected) { input.unitMainReason = unitMain || null; input.unitSecondaryReason = unitSecond || null; } }
    if (variant === "asc" || variant === "p2") input.provisionConfirmedAt = dateFieldValue(confirmed, r.provisionConfirmedAt);
    if (variant === "planning") input.plannedDischarge = dateFieldValue(planned, r.plannedDischarge);
    run((x, actor, now) => saveProgress(x, actor, now, input), "Saved.");
  };
  return (
    <div className="work-form">
      <form noValidate onSubmit={submit(save)} className="work-form">
        <div className="field-grid">
          <SelectField label="Status" value={status} options={OPEN_STATUSES} onChange={setStatus} />
          <TextField label="Allocated worker" value={worker} onChange={setWorker} />
          <TextField label="Current ward" value={ward} onChange={setWard} />
          {variant === "asc" ? <TextField type="date" label="Date sent to brokerage" value={sent} onChange={setSent} /> : null}
          {variant === "asc" ? <SelectField label="Brokerage route" value={route} placeholder="Not set" options={BROKERAGE_ROUTES} onChange={setRoute} /> : null}
          {variant === "p2" ? <SelectField label="Unit decision" value={unit} placeholder="No decision yet" options={UNIT_DECISIONS} onChange={setUnit} /> : null}
          {variant === "p2" && rejected ? <SelectField label="Main reason for rejection" value={unitMain} placeholder="Choose a reason" options={UNIT_MAIN_REASONS} onChange={setUnitMain} /> : null}
          {variant === "p2" && rejected ? <SelectField label="Secondary reason for rejection" value={unitSecond} placeholder="Choose a reason" options={UNIT_SECONDARY_REASONS} onChange={setUnitSecond} /> : null}
          {variant === "asc" || variant === "p2" ? <TextField type="date" label="Provision confirmed date" value={confirmed} onChange={setConfirmed} /> : null}
          {variant === "planning" ? <TextField type="date" label="Planned discharge date" value={planned} onChange={setPlanned} /> : null}
        </div>
        <TextAreaField label="Update" value={update} onChange={setUpdate} />
        <div className="button-row">
          <button type="submit" className="btn btn-main">Save progress</button>
        </div>
        <InlineError message={error} />
      </form>
      <div className="secondary-actions">
        <ReasonAction r={r} onDone={onDone} label="Needs another triage" prompt="Why does it need another triage?" lead="Sent back." rule={(why) => (x, actor, now) => sendForRetriage(x, actor, now, why)} />
      </div>
    </div>
  );
}

export function CloseForm({ r, onDone }: FormProps) {
  const [destination, setDestination] = useState("");
  const [discharged, setDischarged] = useState(() => toDateInput(Date.now()));
  const [update, setUpdate] = useState("");
  const { error, run } = useRule(r.id, onDone);
  const noDischarge = destination === NOT_DISCHARGED;
  const save = () => run((x, actor, now) => closeReferral(x, actor, now, { destination, actualDischarge: noDischarge ? null : fromDateInput(discharged), update }), "Closed.");
  return (
    <form noValidate onSubmit={submit(save)} className="work-form">
      <div className="field-grid">
        <SelectField label="Destination" value={destination} placeholder="Choose a destination" options={DESTINATIONS} onChange={setDestination} />
        {noDischarge ? null : <TextField type="date" label="Actual discharge date" value={discharged} onChange={setDischarged} />}
      </div>
      <TextAreaField label="Closing update" value={update} onChange={setUpdate} rows={2} />
      <div className="button-row">
        <button type="submit" className="btn btn-main">Close the referral</button>
      </div>
      <InlineError message={error} />
    </form>
  );
}
