import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/approach")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "The approach — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "The approach — Care Transfer Hub demo" },
      { property: "og:description", content: "The approach — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <h1>The approach</h1>;
}
