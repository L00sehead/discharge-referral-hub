import { useNavigate } from "@tanstack/react-router";

const STATIC_PATHS = ["/", "/today", "/queues", "/capacity", "/new", "/lead", "/insights", "/quick-wins", "/roles", "/approach"] as const;

/** Opens a page from a plain path, such as a walkthrough step's path, and scrolls to the top. */
export function useOpenPath(): (path: string) => void {
  const navigate = useNavigate();
  return (path) => {
    const toTop = () => window.scrollTo({ top: 0 });
    const referral = /^\/referral\/(.+)$/.exec(path);
    const known = STATIC_PATHS.find((p) => p === path);
    if (referral?.[1]) void navigate({ to: "/referral/$id", params: { id: referral[1] } }).then(toTop);
    else if (known) void navigate({ to: known }).then(toTop);
  };
}
