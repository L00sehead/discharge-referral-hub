import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { BarList, ChartCard, DayColumns } from "@/components/charts";
import { Skeleton } from "@/components/form-fields";
import { useDemo } from "@/data/store";
import { insights } from "@/domain/insights";
import { waitText } from "@/domain/workflow";
import { useNow } from "@/hooks/use-now";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Insights — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Insights — Care Transfer Hub demo" },
      { property: "og:description", content: "Insights — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const NOTE = "Made-up figures, to show what the report would look like. Last 28 days, worked out from the same records staff use.";
const count = (n: number) => n.toLocaleString("en-GB");
const rowsOf = (items: { name: string; count: number }[]): [string, number][] => items.map((i) => [i.name, i.count]);

function Page() {
  const state = useDemo();
  const now = useNow();
  const data = useMemo(() => insights(state.referrals, now), [state.referrals, now]);
  if (!state.ready) return (<><h1>Insights</h1><p className="lead">{NOTE}</p><Skeleton /></>);
  const days = data.perDay.map((d) => {
    const long = formatDate(d.date);
    const [weekday = "", dayOfMonth = ""] = long.split(" ");
    const dayOfWeek = new Date(d.date).getDay();
    return { key: String(d.date), short: [weekday, dayOfMonth] as [string, string], long, count: d.count, weekend: dayOfWeek === 0 || dayOfWeek === 6 };
  });
  const figures: { label: string; value: string; note?: string }[] = [
    { label: "Referrals received", value: count(data.received), note: `About ${count(data.perWeek)} a week` },
    { label: "Open now", value: count(data.openNow) },
    { label: "Open 7 days or more", value: count(data.openSevenDays) },
    { label: "Accepted first time", value: `${data.acceptedFirstTimePct}%` },
    { label: "Middle time to agree a pathway", value: data.medianMinutesToPathway === null ? "No data" : waitText(0, Math.round(data.medianMinutesToPathway) * 60_000) },
    { label: "Pathway agreed within 2 hours", value: `${data.withinTwoHoursPct}%` },
    { label: "Middle wait for a ward to reply", value: data.medianHoursWaitingForWard === null ? "No data" : `${data.medianHoursWaitingForWard} hours` },
  ];
  return (
    <div className="content-page is-wide">
      <div>
        <h1>Insights</h1>
        <p className="lead">{NOTE}</p>
      </div>
      <dl className="figures is-compact">
        {figures.map((f) => <div key={f.label} className="panel figure"><dt>{f.label}</dt><dd>{f.value}</dd>{f.note ? <dd className="figure-note">{f.note}</dd> : null}</div>)}
      </dl>
      <div className="chart-grid">
        <ChartCard wide title="Referrals received each day, last 28 days" columns={["Day", "Referrals received"]} rows={days.map((d) => [d.long, d.count])}>
          <DayColumns days={days} />
          <p className="hint">Darker bars are weekdays. Lighter, outlined bars are Saturdays and Sundays.</p>
        </ChartCard>
        <ChartCard title="Main reasons referrals were sent back" columns={["Main reason", "Referrals"]} rows={rowsOf(data.mainReasons)}><BarList items={data.mainReasons} /></ChartCard>
        <ChartCard title="What was missing in detail, eight most common" columns={["What was missing", "Referrals"]} rows={rowsOf(data.detailReasons)}><BarList items={data.detailReasons} /></ChartCard>
        <ChartCard title="Pathways agreed" columns={["Pathway", "Referrals"]} rows={rowsOf(data.pathways)}><BarList items={data.pathways} /></ChartCard>
        <ChartCard title="Referrals received by hospital, eight busiest" columns={["Hospital", "Referrals received"]} rows={rowsOf(data.hospitals)}><BarList items={data.hospitals} /></ChartCard>
      </div>
    </div>
  );
}
