import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckBox, FieldScope, InlineError, SelectField, Skeleton, TextAreaField, TextField } from "@/components/form-fields";
import { store, useDemo } from "@/data/store";
import { HOME_AREAS, HOSPITALS, WARDS } from "@/domain/listChoices";
import { registerProblems, registerReferral, type NewReferralInput } from "@/domain/register";
import type { Referral } from "@/domain/types";
import { findOpenByNhs, nhsNumberValid, queueOf } from "@/domain/workflow";
import { useNow } from "@/hooks/use-now";
import { firstOpenWithNhs, mistype, unusedName, unusedNhsNumber } from "@/lib/examples";
import { errorMessage, fromDateInput, fromDateTimeInput, toDateTimeInput } from "@/lib/format";

export const Route = createFileRoute("/new")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "New referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "New referral — Care Transfer Hub demo" },
      { property: "og:description", content: "New referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

interface Fields { name: string; nhsNumber: string; mosaicPin: string; homeArea: string; hospital: string; ward: string; currentWard: string; received: string; nctrDate: string; plannedDischarge: string; comment: string; separate: boolean }
const BLANK: Fields = { name: "", nhsNumber: "", mosaicPin: "", homeArea: "", hospital: "", ward: "", currentWard: "", received: "", nctrDate: "", plannedDischarge: "", comment: "", separate: false };

function Page() {
  const state = useDemo();
  const now = useNow();
  const navigate = useNavigate();
  const [fields, setFields] = useState<Fields>(BLANK);
  const [problems, setProblems] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [filled, setFilled] = useState("");
  const summary = useRef<HTMLDivElement>(null);
  useEffect(() => { if (attempt > 0) summary.current?.focus(); }, [attempt]);
  if (!state.ready) return (<><h1>New referral</h1><Skeleton /></>);

  const patch = (change: Partial<Fields>) => setFields((current) => ({ ...current, ...change }));
  const fullNumber = /^\d{10}$/.test(fields.nhsNumber.replace(/\s/g, ""));
  const invalid = fullNumber && !nhsNumberValid(fields.nhsNumber);
  const duplicate: Referral | undefined = fullNumber ? findOpenByNhs(state.referrals, fields.nhsNumber) : undefined;

  const save = (event: FormEvent) => {
    event.preventDefault();
    // One "now" for the checks and the default received time, so a referral received now is never in the future.
    const at = Date.now();
    const input: NewReferralInput = {
      name: fields.name, nhsNumber: fields.nhsNumber, mosaicPin: fields.mosaicPin, homeArea: fields.homeArea || null, hospital: fields.hospital, ward: fields.ward, currentWard: fields.currentWard,
      received: fromDateTimeInput(fields.received) ?? at, nctrDate: fromDateInput(fields.nctrDate), plannedDischarge: fromDateInput(fields.plannedDischarge), comment: fields.comment, separate: fields.separate,
    };
    let found: string[];
    try { found = registerProblems(input, state.referrals, at); } catch (e) { found = [errorMessage(e)]; }
    if (found.length === 0) {
      try {
        const added = store.add((id, actor, addedAt) => registerReferral(input, id, actor, addedAt));
        void navigate({ to: "/referral/$id", params: { id: String(added.id) } });
        return;
      } catch (e) { found = [errorMessage(e)]; }
    }
    setProblems(found);
    setAttempt((n) => n + 1);
  };

  const example = (kind: "new" | "duplicate" | "mistyped") => {
    setProblems([]);
    if (kind === "duplicate") {
      const open = firstOpenWithNhs(state.referrals);
      if (!open) { setFilled("There is no open referral with an NHS number to copy."); return; }
      setFields({ ...BLANK, name: open.name, nhsNumber: open.nhsNumber ?? "", hospital: open.hospital, ward: open.ward ?? "", homeArea: open.homeArea ?? "" });
      setFilled(`Filled in with the name and NHS number of ${open.name}, who has an open referral.`);
      return;
    }
    const nhs = unusedNhsNumber(state.referrals);
    setFields({ ...BLANK, name: unusedName(state.referrals), nhsNumber: kind === "new" ? nhs : mistype(nhs), hospital: HOSPITALS[0] ?? "", ward: WARDS[0] ?? "", homeArea: HOME_AREAS[0] ?? "" });
    setFilled(kind === "new" ? "Filled in with a new patient and a valid NHS number." : "Filled in with an NHS number that has two digits swapped.");
  };

  return (
    <div className="content-page is-wide">
      <h1>New referral</h1>
      <div className="new-layout">
        <form noValidate onSubmit={save} className="panel section-panel work-form">
          <FieldScope screen="new">
          {problems.length > 0 ? (
            <div ref={summary} tabIndex={-1} role="alert" className="error-summary" aria-labelledby="problem-heading">
              <h2 id="problem-heading">There is a problem</h2>
              <ul className="plain-list">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ) : null}
          <div className="field-grid">
            <TextField label="Patient name" value={fields.name} onChange={(name) => patch({ name })} />
            <TextField label="NHS number" hint="Ten digits, with or without spaces." value={fields.nhsNumber} onChange={(nhsNumber) => patch({ nhsNumber, separate: false })} />
            <TextField label="Mosaic PIN" value={fields.mosaicPin} onChange={(mosaicPin) => patch({ mosaicPin })} />
          </div>
          <InlineError message={invalid ? "That isn't a valid NHS number. Check it against the referral." : null} />
          {duplicate ? (
            <div role="status" className="warning-panel">
              <h2>Warning: possible duplicate</h2>
              <p>{duplicate.name} already has an open referral from {duplicate.hospital}, in {queueOf(duplicate) ?? duplicate.status}.</p>
              <p><Link to="/referral/$id" params={{ id: String(duplicate.id) }}>Open {duplicate.name}'s referral</Link></p>
              <CheckBox label="This is a separate referral" checked={fields.separate} onChange={(separate) => patch({ separate })} />
            </div>
          ) : null}
          <div className="field-grid">
            <SelectField label="Home area" value={fields.homeArea} onChange={(homeArea) => patch({ homeArea })} options={HOME_AREAS} placeholder="Not known" />
            <SelectField label="Referring hospital" value={fields.hospital} onChange={(hospital) => patch({ hospital })} options={HOSPITALS} placeholder="Choose a hospital" />
            <TextField label="Ward" value={fields.ward} onChange={(ward) => patch({ ward })} suggestions={WARDS} />
            <TextField label="Current ward if different" value={fields.currentWard} onChange={(currentWard) => patch({ currentWard })} suggestions={WARDS} />
            <TextField label="Received" type="datetime-local" hint="Now, unless you change it." value={fields.received || toDateTimeInput(now)} onChange={(received) => patch({ received })} />
            <TextField label="Medically ready since" type="date" value={fields.nctrDate} onChange={(nctrDate) => patch({ nctrDate })} />
            <TextField label="Planned discharge date" type="date" value={fields.plannedDischarge} onChange={(plannedDischarge) => patch({ plannedDischarge })} />
          </div>
          <TextAreaField label="Comment" value={fields.comment} onChange={(comment) => patch({ comment })} />
          <div className="button-row"><button type="submit" className="btn btn-main">Save referral</button></div>
          </FieldScope>
        </form>
        <aside className="panel section-panel" aria-labelledby="example-heading">
          <h2 id="example-heading">Try an example</h2>
          <div className="example-buttons">
            <button type="button" className="btn btn-secondary" onClick={() => example("new")}>A new patient</button>
            <button type="button" className="btn btn-secondary" onClick={() => example("duplicate")}>A duplicate</button>
            <button type="button" className="btn btn-secondary" onClick={() => example("mistyped")}>A mistyped NHS number</button>
          </div>
          <p role="status">{filled}</p>
          <p className="hint">Later, Power Automate would fill this in from the referral email or form, and staff would check it.</p>
        </aside>
      </div>
    </div>
  );
}
