import { useId, useState, type CSSProperties, type ReactNode } from "react";

const size = (name: string, value: number) => ({ [name]: value }) as CSSProperties;

/** A chart with a heading that says what it shows and a switch to the same figures as a table. */
export function ChartCard({ title, columns, rows, children, wide = false }: { title: string; columns: [string, string]; rows: [string, string | number][]; children: ReactNode; wide?: boolean }) {
  const [asTable, setAsTable] = useState(false);
  const id = useId();
  return (
    <section className={`panel section-panel chart-card${wide ? " is-wide" : ""}`} aria-labelledby={id}>
      <div className="chart-head">
        <h2 id={id}>{title}</h2>
        <button type="button" className="btn btn-quiet btn-inline" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>Show as table</button>
      </div>
      {rows.length === 0 ? <p>Nothing has been recorded.</p> : asTable ? (
        <table className="plain-table">
          <thead><tr><th scope="col">{columns[0]}</th><th scope="col" className="number">{columns[1]}</th></tr></thead>
          <tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td className="number">{value}</td></tr>)}</tbody>
        </table>
      ) : children}
    </section>
  );
}

/** Horizontal bars, one colour, each with its value written at the end. Long labels wrap. */
export function BarList({ items }: { items: { name: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <ul className="bar-list">
      {items.map((item) => (
        <li key={item.name}>
          <span className="bar-label">{item.name}</span>
          <span className="bar-track"><span className="bar" style={size("--v", item.count / max)} aria-hidden="true" /><span className="bar-value">{item.count.toLocaleString("en-GB")}</span></span>
        </li>
      ))}
    </ul>
  );
}

/** One column per day on wide screens, one row per day on narrow ones. */
export function DayColumns({ days }: { days: { key: string; short: [string, string]; long: string; count: number; weekend: boolean }[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <ol className="day-chart">
      {days.map((d) => (
        <li key={d.key} className={d.weekend ? "is-weekend" : undefined}>
          <span className="day-value">{d.count}</span>
          <span className="day-bar" style={size("--v", d.count / max)} aria-hidden="true" />
          <span className="day-label">
            <span className="day-short" aria-hidden="true">{d.short[0]}<br />{d.short[1]}</span>
            <span className="day-long">{d.long}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
