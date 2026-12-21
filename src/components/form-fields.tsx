import { useId, type ReactNode } from "react";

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
export function TextField({ label, value, onChange, hint, type = "text", suggestions }: { label: string; value: string; onChange: (value: string) => void; hint?: string | undefined; type?: "text" | "date" | "search" | "datetime-local"; suggestions?: readonly string[] | undefined }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} list={suggestions ? `${id}-list` : undefined} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {suggestions ? <datalist id={`${id}-list`}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist> : null}
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function TextAreaField({ label, value, onChange, hint, rows = 3, autoFocus = false }: { label: string; value: string; onChange: (value: string) => void; hint?: string | undefined; rows?: number; autoFocus?: boolean }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={rows} value={value} autoFocus={autoFocus} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function SelectField({ label, value, onChange, options, placeholder, hint }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[]; placeholder?: string | undefined; hint?: string | undefined }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
    </div>
  );
}
export function CheckGroup({ legend, options, values, onChange }: { legend: string; options: readonly string[]; values: string[]; onChange: (values: string[]) => void }) {
  const id = useId();
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      {options.map((option, i) => (
        <div key={option} className="choice">
          <input id={`${id}-${i}`} type="checkbox" checked={values.includes(option)} onChange={(event) => onChange(event.target.checked ? [...values, option] : values.filter((v) => v !== option))} />
          <label htmlFor={`${id}-${i}`}>{option}</label>
        </div>
      ))}
    </fieldset>
  );
}
export function RadioGroup({ legend, options, value, onChange }: { legend: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      {options.map((option, i) => (
        <div key={option} className="choice">
          <input id={`${id}-${i}`} type="radio" name={id} checked={value === option} onChange={() => onChange(option)} />
          <label htmlFor={`${id}-${i}`}>{option}</label>
        </div>
      ))}
    </fieldset>
  );
}
export function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <div className="choice">
      <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
