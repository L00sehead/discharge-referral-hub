import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/referral/$id")({
  head: () => ({
    meta: [
      { title: "Care Transfer Hub demo" },
      { name: "description", content: "Referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:title", content: "Referral — Care Transfer Hub demo" },
      { property: "og:description", content: "Referral — Care Transfer Hub presentation demo. Not for clinical use." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <h1>Referral</h1>;
}
