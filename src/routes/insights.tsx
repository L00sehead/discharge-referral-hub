import { createFileRoute } from "@tanstack/react-router";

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

function Page() {
  return <h1>Insights</h1>;
}
