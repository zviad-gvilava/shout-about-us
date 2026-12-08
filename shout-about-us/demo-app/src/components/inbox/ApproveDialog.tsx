import { Send } from "lucide-react";
import { StatusNotice } from "@/components/review/StatusNotice";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { isReplyFinal } from "@/lib/reviews/reply-rules";
import type { Review } from "@/lib/reviews/types";

interface ApproveDialogProps {
  open: boolean;
  review: Review;
  text: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}

export function ApproveDialog({ open, review, text, onConfirm, onOpenChange }: ApproveDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-primary-soft text-primary">
            <Send />
          </AlertDialogMedia>
          <AlertDialogTitle>Post this reply on {review.site.name}?</AlertDialogTitle>
          <AlertDialogDescription>It will be public under {review.reviewer}&apos;s review.</AlertDialogDescription>
        </AlertDialogHeader>
        <blockquote className="max-h-48 overflow-y-auto rounded-lg bg-muted px-3 py-2.5 text-sm whitespace-pre-wrap">
          {text.trim()}
        </blockquote>
        {isReplyFinal(review) && (
          <StatusNotice tone="warning">
            {review.site.name} doesn&apos;t allow replies to be changed or removed after they&apos;re posted.
          </StatusNotice>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Approve and post</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
