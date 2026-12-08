import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ReviewFilter } from "@/lib/reviews/format";
import { cn } from "@/lib/utils";

const FILTERS: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "needs_reply", label: "Needs reply" },
  { value: "replied", label: "Replied" },
];

interface FilterTabsProps {
  value: ReviewFilter;
  counts: Record<ReviewFilter, number>;
  onChange: (filter: ReviewFilter) => void;
}

export function FilterTabs({ value, counts, onChange }: FilterTabsProps) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as ReviewFilter)}>
      <TabsList className="grid w-full grid-cols-3">
        {FILTERS.map((filter) => (
          <TabsTrigger key={filter.value} value={filter.value} className="gap-1.5 text-xs">
            {filter.label}
            <span
              className={cn(
                "rounded-full px-1.5 text-[10px] leading-4 tabular-nums",
                filter.value === "needs_reply" && counts.needs_reply > 0
                  ? "bg-warning-soft text-warning"
                  : "bg-muted-foreground/10 text-muted-foreground",
              )}
            >
              {counts[filter.value]}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
