"use client";

import { LoaderCircle, Lock, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusNotice } from "@/components/review/StatusNotice";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useReplyComposer } from "@/hooks/useReplyComposer";
import { errorMessage } from "@/lib/reviews/messages";
import { aiDraftBlocker, isReplyFinal } from "@/lib/reviews/reply-rules";
import { TONES, type Review, type Tone } from "@/lib/reviews/types";
import { ApproveDialog } from "./ApproveDialog";
import { LengthMeter } from "./LengthMeter";

const ALWAYS_HIDDEN = ["reply_empty"];
const HIDDEN_UNTIL_EDITED = [...ALWAYS_HIDDEN, "reply_unchanged"];

const capitalize = (value: string) => value[0]!.toUpperCase() + value.slice(1);

export function ReplyComposer({ review, onPosted }: { review: Review; onPosted: (review: Review) => void }) {
  const composer = useReplyComposer(review, (posted) => {
    toast.success(`Reply sent to ${review.site.name}`, { description: "Publishing usually takes a few seconds." });
    onPosted(posted);
  });
  const [confirming, setConfirming] = useState(false);
  const draftBlocker = aiDraftBlocker(review);
  const draftDisabled = draftBlocker !== null || composer.drafting || composer.posting;
  const hidden = composer.edited ? ALWAYS_HIDDEN : HIDDEN_UNTIL_EDITED;
  const visibleIssues = [...composer.serverIssues, ...composer.issues].filter(
    (issue, index, all) => !hidden.includes(issue.code) && all.findIndex((other) => other.code === issue.code) === index,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{review.reply ? "Edit your reply" : "Your reply"}</CardTitle>
        {draftBlocker !== "ai_unavailable" && (
          <CardAction className="flex items-center gap-2">
            <Select value={composer.tone} disabled={draftDisabled} onValueChange={(value) => composer.setTone(value as Tone)}>
              <SelectTrigger size="sm" aria-label="Tone" className="w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TONES.map((tone) => (
                  <SelectItem key={tone} value={tone}>
                    {capitalize(tone)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={composer.draftWithAi} disabled={draftDisabled}>
              {composer.drafting ? <LoaderCircle className="animate-spin" /> : <Sparkles className="text-primary" />}
              {composer.drafting ? "Drafting…" : "Draft with AI"}
            </Button>
          </CardAction>
        )}
        {draftBlocker === "ai_no_text" && <CardDescription>{errorMessage(draftBlocker)}</CardDescription>}
      </CardHeader>

      <CardContent className="space-y-3">
        <Textarea
          value={composer.text}
          onChange={(event) => composer.editText(event.target.value)}
          disabled={composer.posting}
          placeholder="Write a reply, or let AI draft one for you to edit."
          className="min-h-32 resize-none text-sm leading-relaxed"
        />
        <LengthMeter text={composer.text} review={review} passesRules={composer.issues.length === 0} />
        {composer.requestError && <StatusNotice tone="danger">{composer.requestError.message}</StatusNotice>}
        {visibleIssues.map((issue) => (
          <StatusNotice key={issue.code} tone="warning">
            {issue.message}
          </StatusNotice>
        ))}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          {isReplyFinal(review) && (
            <>
              <Lock aria-hidden className="size-3.5" />
              {review.site.name} replies can&apos;t be edited later
            </>
          )}
        </span>
        <Button onClick={() => setConfirming(true)} disabled={!composer.canApprove}>
          {composer.posting ? <LoaderCircle className="animate-spin" /> : <Send />}
          {composer.posting ? "Posting…" : "Approve and post"}
        </Button>
      </CardFooter>

      <ApproveDialog
        open={confirming}
        review={review}
        text={composer.text}
        onOpenChange={setConfirming}
        onConfirm={() => void composer.approve()}
      />
    </Card>
  );
}
