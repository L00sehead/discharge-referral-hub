import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/queues")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Queues — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Queues — Care Transfer Hub demo" },
      { property: "og:description", content: "Queues — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <h1>Queues</h1>;
}
