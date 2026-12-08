import type { Review } from "@/lib/reviews/types";

export function SiteBadge({ site }: { site: Review["site"] }) {
  return (
    <span
      className="inline-flex h-5 items-center rounded-md px-1.5 text-[11px] font-semibold tracking-tight text-white"
      style={{ backgroundColor: site.color }}
    >
      {site.name}
    </span>
  );
}
