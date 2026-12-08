import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/reviews/format";
import { cn } from "@/lib/utils";

export function ReviewerAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar className={cn("size-8", className)}>
      <AvatarFallback className="bg-primary-soft text-xs font-medium text-primary">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
