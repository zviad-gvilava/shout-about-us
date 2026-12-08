import { MessageSquareText } from "lucide-react";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import { ThemeMenu } from "@/components/theme/ThemeMenu";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export function AppHeader({ locationName }: { locationName: string }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <MessageSquareText aria-hidden className="size-4" />
      </div>
      <div className="min-w-0 leading-tight">
        <h1 className="truncate text-sm font-semibold">{locationName}</h1>
        <p className="text-xs text-muted-foreground">Review inbox</p>
      </div>
      <Badge variant="outline" className="ml-1 hidden text-muted-foreground sm:inline-flex">
        Sandbox
      </Badge>
      <div className="ml-auto flex items-center gap-1.5">
        <AssistantLauncher />
        <Separator orientation="vertical" className="mx-1 h-5" />
        <ThemeMenu />
      </div>
    </header>
  );
}
