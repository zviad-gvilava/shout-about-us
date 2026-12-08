const REPLY_RULE_MESSAGES: Record<string, string> = {
  response_too_long: "This reply is longer than the review site allows.",
  response_too_short: "This reply is shorter than the review site allows.",
  response_contains_link: "Review sites don't accept links in replies. Remove the web address and try again.",
  response_contains_emoji: "This review site doesn't accept emoji in replies.",
  daily_reply_limit_reached: "This location has reached today's reply limit on this site. Try again tomorrow.",
  reply_window_closed: "The review site no longer accepts replies to this review.",
  reply_already_sent: "This site allows only one reply per review, and it has already been sent.",
  reply_rejected: "The review site refused the reply and won't accept another one for this review.",
  reply_empty: "Write a reply before approving.",
  reply_unchanged: "This reply is the same as the one already posted.",
  reply_in_progress: "This reply is already being posted.",
};

const POST_FAILURE_MESSAGES: Record<string, string> = {
  review_not_found: "The review no longer exists on the review site.",
  business_already_responded: "The review already has a reply on the review site.",
  response_window_expired: "The review site no longer accepts replies to this review.",
  comments_disabled: "Replies are turned off for this listing.",
  comments_not_allowed: "The review site doesn't allow replies to this review.",
  login_error: "The connection to this review site needs to be renewed.",
  publisher_login_failed: "We couldn't sign in to the review site to post the reply.",
  two_factor_authentication: "The review site asked for two-step verification. Reconnect the site.",
  access_revoked: "Access to this listing was removed. Reconnect the site.",
  business_not_claimed: "This listing isn't claimed by the business yet.",
  business_profile_issue: "The business profile on the review site has a problem.",
  business_name_invalid: "The review site rejected the name shown on the reply.",
  no_yelp_photo: "The review site needs a profile photo before replies can be posted.",
  permission_denied_generic: "The review site refused the reply.",
  location_error: "This listing needs to be reconnected.",
};

const GENERIC_MESSAGES: Record<string, string> = {
  not_connected: "Replies can't be posted until the business connects this review site.",
  allowance_used: "This plan's reply allowance is used up for this period.",
  ai_unavailable: "An AI draft isn't available for this review. Write the reply yourself.",
  ai_no_text: "This review has no written text, so AI can't draft a reply. Write one yourself.",
  not_found: "We couldn't find this review. Refresh the inbox and try again.",
  rate_limited: "Too many requests right now. Wait a moment and try again.",
  invalid_request: "Something in the request wasn't accepted. Check the reply and try again.",
  vendor_unavailable: "The review service isn't responding. Try again in a moment.",
  unexpected: "Something went wrong. Try again in a moment.",
  assistant_not_configured: "The assistant isn't set up yet. Follow the setup steps in the README.",
  assistant_signed_out: "The assistant can't sign in to Claude. Sign in again and restart the app.",
  assistant_busy: "The assistant is busy right now. Wait a moment and ask again.",
  assistant_budget_reached: "This chat reached its spending limit. Start a new chat to keep asking.",
  assistant_failed: "The assistant couldn't finish that answer. Try asking again.",
  question_empty: "Type a question first.",
};

const FALLBACK_POST_FAILURE = "The review site didn't accept this reply.";

export function errorMessage(code: string): string {
  return REPLY_RULE_MESSAGES[code] ?? GENERIC_MESSAGES[code] ?? GENERIC_MESSAGES.unexpected;
}

export function postFailureMessage(code: string | null): string {
  return (code && POST_FAILURE_MESSAGES[code]) || FALLBACK_POST_FAILURE;
}
