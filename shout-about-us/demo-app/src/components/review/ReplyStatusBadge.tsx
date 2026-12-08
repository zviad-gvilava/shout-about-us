import { Ban, CircleAlert, CircleCheck, Clock, LoaderCircle, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { needsReply } from "@/lib/reviews/format";
import type { Review } from "@/lib/reviews/types";
import { cn } from "@/lib/utils";
import { TONES, type Tone } from "./tones";

interface Status {
  label: string;
  tone: Tone;
  icon: LucideIcon;
  spin?: boolean;
}

const STATUSES = {
  posted: { label: "Replied", tone: "success", icon: CircleCheck },
  pending: { label: "Posting…", tone: "info", icon: LoaderCircle, spin: true },
  failed: { label: "Not posted", tone: "danger", icon: CircleAlert },
  needsReply: { label: "Needs reply", tone: "warning", icon: Clock },
  closed: { label: "Can't reply", tone: "neutral", icon: Ban },
} satisfies Record<string, Status>;

function statusOf(review: Review): Status {
  if (review.reply) return STATUSES[review.reply.state];
  return needsReply(review) ? STATUSES.needsReply : STATUSES.closed;
}

export function ReplyStatusBadge({ review }: { review: Review }) {
  const { label, tone, icon: Icon, spin } = statusOf(review);
  return (
    <Badge className={cn("border-transparent", TONES[tone])}>
      <Icon aria-hidden className={cn(spin && "animate-spin")} />
      {label}
    </Badge>
  );
}
