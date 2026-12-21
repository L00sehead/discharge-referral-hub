import { createContext, useContext, useId, type ReactNode } from "react";
import { useDemo } from "@/data/store";
import { fieldKey } from "@/lib/permission-fields";
import { fieldAccess, usePermissions, type FieldAccess } from "@/lib/permissions";

const ScopeContext = createContext<string | null>(null);
/** Fields inside a scope follow the role settings for that screen: edit, read only or not visible. */
export function FieldScope({ screen, children }: { screen: string; children: ReactNode }) {
  return <ScopeContext.Provider value={screen}>{children}</ScopeContext.Provider>;
}
function useAccess(label: string, field?: string): FieldAccess {
  const screen = useContext(ScopeContext);
  const role = useDemo().role;
  const settings = usePermissions();
  return screen ? fieldAccess(settings, role, fieldKey(screen, field ?? label)) : "edit";
}
const ReadOnly = ({ show }: { show: boolean }) => (show ? <span className="read-only-tag"> (read only)</span> : null);

export function InlineError({ message }: { message: string | null }) {
  return message ? <p role="alert" className="inline-error">Error: {message}</p> : null;
}
export function Skeleton({ lines = 6 }: { lines?: number }) {
  return (
    <div className="skeleton" role="status">
      <span className="visually-hidden">Loading the demo data</span>
      {Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton-line" aria-hidden="true" />)}
    </div>
  );
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="facts">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
export function TextField({ label, value, onChange, hint, type = "text", suggestions, field }: { label: string; value: string; onChange: (value: string) => void; hint?: string | undefined; type?: "text" | "date" | "search" | "datetime-local"; suggestions?: readonly string[] | undefined; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(label, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <div className="field">
      <label htmlFor={id}>{label}<ReadOnly show={locked} /></label>
      <input id={id} type={type} disabled={locked} value={value} list={suggestions ? `${id}-list` : undefined} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {suggestions ? <datalist id={`${id}-list`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist> : null}
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function TextAreaField({ label, value, onChange, hint, rows = 3, autoFocus = false, field }: { label: string; value: string; onChange: (value: string) => void; hint?: string | undefined; rows?: number; autoFocus?: boolean; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(label, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <div className="field">
      <label htmlFor={id}>{label}<ReadOnly show={locked} /></label>
      <textarea id={id} disabled={locked} rows={rows} value={value} autoFocus={autoFocus} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function SelectField({ label, value, onChange, options, placeholder, hint, field }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; placeholder?: string | undefined; hint?: string | undefined; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(label, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <div className="field">
      <label htmlFor={id}>{label}<ReadOnly show={locked} /></label>
      <select id={id} disabled={locked} value={value} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function CheckGroup({ legend, options, values, onChange, field }: { legend: string; options: readonly string[]; values: string[]; onChange: (values: string[]) => void; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(legend, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <fieldset className="choice-group">
      <legend>{legend}<ReadOnly show={locked} /></legend>
      {options.map((option, i) => (
        <div key={option} className="choice">
          <input id={`${id}-${i}`} type="checkbox" disabled={locked} checked={values.includes(option)} onChange={(event) => onChange(event.target.checked ? [...values, option] : values.filter((v) => v !== option))} />
          <label htmlFor={`${id}-${i}`}>{option}</label>
        </div>
      ))}
    </fieldset>
  );
}
export function RadioGroup({ legend, options, value, onChange, field }: { legend: string; options: readonly string[]; value: string; onChange: (value: string) => void; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(legend, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <fieldset className="choice-group">
      <legend>{legend}<ReadOnly show={locked} /></legend>
      {options.map((option, i) => (
        <div key={option} className="choice">
          <input id={`${id}-${i}`} type="radio" name={id} disabled={locked} checked={value === option} onChange={() => onChange(option)} />
          <label htmlFor={`${id}-${i}`}>{option}</label>
        </div>
      ))}
    </fieldset>
  );
}
export function CheckBox({ label, checked, onChange, field }: { label: string; checked: boolean; onChange: (checked: boolean) => void; field?: string | undefined }) {
  const id = useId();
  const access = useAccess(label, field);
  if (access === "hidden") return null;
  const locked = access === "read";
  return (
    <div className="choice">
      <input id={id} type="checkbox" disabled={locked} checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <label htmlFor={id}>{label}<ReadOnly show={locked} /></label>
    </div>
  );
}
