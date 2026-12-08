import type { Page, Route } from "@playwright/test";
import type { AppError, Review } from "../../src/lib/reviews/types";

type JsonReply = { status?: number; body: unknown };
type AssistantLine = Record<string, unknown>;

/**
 * Answers the app's own /api calls in the browser, so the UI can be tested without the vendor or Claude.
 * Reviews are kept in memory: posting a reply marks it pending, and the next read shows it posted.
 */
export class MockApi {
  readonly calls: { method: string; path: string; body: unknown }[] = [];
  private reviews: Review[];
  private draftReply: JsonReply = { body: { id: 501, text: "Thank you for the kind words, Lauren!" } };
  private replyFailure: JsonReply | null = null;
  private assistantLines: AssistantLine[] = [];
  private readonly pageSize: number;

  constructor(reviews: Review[], options: { pageSize?: number } = {}) {
    this.reviews = reviews;
    this.pageSize = options.pageSize ?? 25;
  }

  async install(page: Page) {
    await page.route(/\/api\//, (route) => this.handle(route));
  }

  failDraft(error: AppError, status = 422) {
    this.draftReply = { status, body: { error } };
  }

  failReply(issues: AppError[]) {
    this.replyFailure = { status: 422, body: { error: issues[0], issues } };
  }

  answerAssistant(lines: AssistantLine[]) {
    this.assistantLines = lines;
  }

  callsTo(method: string, pattern: RegExp) {
    return this.calls.filter((call) => call.method === method && pattern.test(call.path));
  }

  private async handle(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    const body = request.postDataJSON() as unknown;
    this.calls.push({ method: request.method(), path: url.pathname, body });

    const [, , , idPart, action] = url.pathname.split("/");
    const id = Number(idPart);

    if (url.pathname === "/api/assistant") return this.fulfillStream(route);
    if (url.pathname === "/api/reviews") return this.fulfill(route, this.listPage(Number(url.searchParams.get("page")) || 1));
    if (action === "draft") return this.fulfill(route, this.draftReply);
    if (action === "reply") return this.fulfill(route, this.postReply(id, body as { text: string }));
    return this.fulfill(route, this.readReview(id));
  }

  private listPage(page: number): JsonReply {
    const start = (page - 1) * this.pageSize;
    const lastPage = Math.max(1, Math.ceil(this.reviews.length / this.pageSize));
    return { body: { reviews: this.reviews.slice(start, start + this.pageSize), page, lastPage } };
  }

  private readReview(id: number): JsonReply {
    const review = this.find(id);
    if (!review) return { status: 404, body: { error: { code: "not_found", message: "We couldn't find this review." } } };
    if (review.reply?.state === "pending") this.update({ ...review, reply: { ...review.reply, state: "posted" } });
    return { body: review };
  }

  private postReply(id: number, { text }: { text: string }): JsonReply {
    if (this.replyFailure) return this.replyFailure;
    const review = this.find(id)!;
    const posted: Review = {
      ...review,
      reply: { text, state: "pending", failureCode: null, date: "2026-12-08T12:00:00Z" },
      rules: { ...review.rules, canReply: false, blockReason: "reply_already_sent" },
    };
    this.update(posted);
    return { body: posted };
  }

  private find(id: number) {
    return this.reviews.find((review) => review.id === id);
  }

  private update(updated: Review) {
    this.reviews = this.reviews.map((review) => (review.id === updated.id ? updated : review));
  }

  private fulfill(route: Route, { status = 200, body }: JsonReply) {
    return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  }

  private fulfillStream(route: Route) {
    const body = this.assistantLines.map((line) => JSON.stringify(line)).join("\n") + "\n";
    return route.fulfill({ status: 200, contentType: "application/x-ndjson", body });
  }
}
