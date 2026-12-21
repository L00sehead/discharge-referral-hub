import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { InlineError, TextAreaField, TextField } from "@/components/form-fields";
import { store } from "@/data/store";
import { LOWEST_CONFIDENCE, NEEDS, ROUTES, acceptIntake, fileDuplicate, type Incoming, type IntakeResult } from "@/domain/automation";
import type { Referral } from "@/domain/types";
import { queueOf } from "@/domain/workflow";
import { errorMessage } from "@/lib/format";

const READ_BY_AI = ["R1", "R2", "R3"];
const STAFF_ROLE = "Care coordinator";

/** What the intake flow found, and what the member of staff does next. `alreadyAdded` is true when the sample itself isn't the prepared duplicate. */
export function IntakeResults({ sample, result, onActed }: { sample: Incoming; result: IntakeResult; onActed: () => void }) {
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const [letter, setLetter] = useState(result.letter ?? "");
  const [corrected, setCorrected] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<Referral | null>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  const showConfidence = READ_BY_AI.includes(sample.route);
  const accept = (value?: string) => {
    try {
      store.setRole(STAFF_ROLE);
      const made = store.add((id, actor, now) => acceptIntake(sample, result, id, actor, now, value));
      setError(null); setAdded(made); onActed();
    } catch (e) { setError(errorMessage(e)); }
  };
  const file = () => {
    const existing = result.duplicateOf;
    if (!existing) return;
    try {
      store.update(existing.id, (r, _actor, now) => fileDuplicate(r, ROUTES[sample.route].name, now));
      onActed();
      void navigate({ to: "/referral/$id", params: { id: String(existing.id) } });
    } catch (e) { setError(errorMessage(e)); }
  };
  const queue = added ? queueOf(added) : null;

  return (
    <section className="run-results" aria-labelledby="outcome-heading">
      <h3 id="outcome-heading" ref={heading} tabIndex={-1} className="outcome-heading">Outcome: {result.outcome}</h3>
      <p className="hint">Reference {result.reference}</p>
      {result.outcome === "Duplicate" && sample.key !== "duplicate" ? <p>You've already added this person, so the duplicate check catches it. Reset the demo to start again.</p> : null}
      <div className="results-grid">
        <div className="panel section-panel">
          <h4>What was read</h4>
          <table className="plain-table">
            <thead><tr><th scope="col">Field</th><th scope="col">Value</th>{showConfidence ? <th scope="col">Confidence</th> : null}</tr></thead>
            <tbody>
              {sample.fields.map((f) => (
                <tr key={f.key}>
                  <th scope="row">{f.label}</th>
                  <td>{f.value.trim() || "Not found"}</td>
                  {showConfidence ? <td>{Math.round(f.confidence * 100)}%{f.confidence < LOWEST_CONFIDENCE ? <strong className="alert-text"> Check this</strong> : null}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="results-column">
          <div className="panel section-panel">
            <h4>Supporting documents</h4>
            {sample.needs.length ? (
              <table className="plain-table">
                <thead><tr><th scope="col">Need</th><th scope="col">Document</th><th scope="col">In the referral</th></tr></thead>
                <tbody>
                  {sample.needs.map((n) => {
                    const there = sample.attached.includes(n);
                    return <tr key={n}><th scope="row">{NEEDS[n].need}</th><td>{NEEDS[n].document}</td><td>{there ? "Attached" : <strong className="alert-text">Missing</strong>}</td></tr>;
                  })}
                </tbody>
              </table>
            ) : <p>None needed for this referral.</p>}
          </div>
          {result.card ? (
            <div className="panel section-panel">
              <h4>Teams message, initials only</h4>
              <p className="message-box">{result.card}</p>
            </div>
          ) : null}
        </div>
        <div className="results-column">
          {result.letter !== null ? (
            <div className="panel section-panel">
              <TextAreaField label="Draft return letter" rows={12} value={letter} onChange={setLetter} />
            </div>
          ) : null}
          <div className="panel section-panel staff-action">
            <h4>Over to staff</h4>
            {added ? (
              <div role="status" className="success-line">
                <p><strong>{added.name} is now in {queue ?? "Closed"}.</strong></p>
                <p><Link to="/referral/$id" params={{ id: String(added.id) }}>Open the referral</Link></p>
                {queue ? <p><Link to="/queues" search={{ queue }}>Go to {queue}</Link></p> : null}
              </div>
            ) : result.outcome === "Ready for pre-triage" ? (
              <div className="button-row"><button type="button" className="btn btn-main" onClick={() => accept()}>Accept and add to the queue</button></div>
            ) : result.outcome === "More information needed" ? (
              <div className="button-row"><button type="button" className="btn btn-main" onClick={() => accept()}>Approve the letter and pause the referral</button></div>
            ) : result.outcome === "Needs a staff check" ? (
              <>
                {result.review ? <p>{result.review.why}</p> : null}
                {result.review ? <p>{result.review.label} as read: <strong>{result.review.value}</strong></p> : null}
                <TextField label="Correct value" value={corrected} onChange={setCorrected} />
                <div className="button-row">
                  <button type="button" className="btn btn-main" onClick={() => accept(corrected)}>Correct it and add to the queue</button>
                  {sample.answer ? <button type="button" className="btn btn-quiet" onClick={() => setCorrected(sample.answer ?? "")}>Show what the original says</button> : null}
                </div>
              </>
            ) : result.outcome === "Duplicate" && result.duplicateOf ? (
              <>
                <p>This matches {result.duplicateOf.name}'s referral from {result.duplicateOf.hospital}. No second record was made.</p>
                <div className="button-row"><button type="button" className="btn btn-main" onClick={file}>File it and open the existing referral</button></div>
              </>
            ) : (
              <>
                <p>No record was made. A person will key it from the original.</p>
                <p><Link to="/new">Open New referral</Link></p>
              </>
            )}
            <InlineError message={error} />
          </div>
        </div>
      </div>
    </section>
  );
}
