import { expect, test, type Page } from "@playwright/test";
import { makeReply, makeReview, SITES } from "../test/fixtures/reviews";
import { MockApi } from "./support/mock-api";

const recentDate = () => new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

function inboxReviews() {
  return [
    makeReview({ id: 1, reviewer: "Lauren P.", text: "Great value, great vibe." }),
    makeReview({
      id: 2,
      reviewer: "Ivy M.",
      site: SITES.doordash,
      text: "",
      date: recentDate(),
      rules: { maxLength: 280, replyWindowDays: 7, aiAvailable: false },
    }),
    makeReview({ id: 3, reviewer: "Carlos S.", rating: 4, reply: makeReply({ text: "Thanks Carlos!" }) }),
    makeReview({
      id: 4,
      reviewer: "Old Review",
      date: "2026-01-01T00:00:00Z",
      rules: { canReply: false, blockReason: "reply_window_closed" },
    }),
    makeReview({
      id: 5,
      reviewer: "Trevor S.",
      rating: 1,
      reply: makeReply({ text: "Sorry Trevor.", state: "failed", failureCode: "comments_disabled" }),
    }),
  ];
}

async function openInbox(page: Page, api = new MockApi(inboxReviews())) {
  await api.install(page);
  await page.goto("/");
  return api;
}

const reviewList = (page: Page) => page.getByRole("complementary", { name: "Reviews" });
const openReview = (page: Page, reviewer: string) => reviewList(page).getByRole("button", { name: reviewer }).click();
const editor = (page: Page) => page.getByPlaceholder("Write a reply, or let AI draft one for you to edit.");
const approveButton = (page: Page) => page.getByRole("main").getByRole("button", { name: "Approve and post" });
const dialog = (page: Page) => page.getByRole("alertdialog");

test.describe("inbox list", () => {
  test("lists reviews and filters them by reply state", async ({ page }) => {
    await openInbox(page);
    const list = reviewList(page);
    await expect(list.getByRole("listitem")).toHaveCount(5);

    await page.getByRole("tab", { name: "Needs reply" }).click();
    await expect(list.getByRole("listitem")).toHaveCount(2);
    await expect(list).toContainText("Lauren P.");
    await expect(list).toContainText("Ivy M.");

    await page.getByRole("tab", { name: "Replied" }).click();
    await expect(list.getByRole("listitem")).toHaveCount(2);
    await expect(list).toContainText("Carlos S.");
  });

  test("loads more pages on request", async ({ page }) => {
    const many = Array.from({ length: 5 }, (_, index) => makeReview({ id: 100 + index, reviewer: `Guest ${index}` }));
    await openInbox(page, new MockApi(many, { pageSize: 3 }));

    await expect(reviewList(page).getByRole("listitem")).toHaveCount(3);
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(reviewList(page).getByRole("listitem")).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Load more" })).toBeHidden();
  });
});

test.describe("drafting a reply", () => {
  test("fills the editor with an AI draft that stays editable", async ({ page }) => {
    const api = await openInbox(page);
    await openReview(page, "Lauren P.");

    await page.getByRole("combobox", { name: "Tone" }).click();
    await page.getByRole("option", { name: "Grateful" }).click();
    await page.getByRole("button", { name: "Draft with AI" }).click();

    await expect(editor(page)).toHaveValue("Thank you for the kind words, Lauren!");
    expect(api.callsTo("POST", /\/draft$/)[0].body).toEqual({ tone: "grateful" });

    await editor(page).fill("Thank you, Lauren. See you soon!");
    await expect(editor(page)).toHaveValue("Thank you, Lauren. See you soon!");
  });

  test("explains when an AI draft isn't available", async ({ page }) => {
    const api = new MockApi(inboxReviews());
    api.failDraft({ code: "ai_unavailable", message: "An AI draft isn't available for this review. Write the reply yourself." });
    await openInbox(page, api);
    await openReview(page, "Lauren P.");

    await page.getByRole("button", { name: "Draft with AI" }).click();

    await expect(page.getByRole("main").getByRole("alert")).toHaveText(/Write the reply yourself/);
    await expect(editor(page)).toHaveValue("");
  });

  test("hides AI drafting where the site doesn't offer it", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Ivy M.");
    await expect(page.getByRole("button", { name: "Draft with AI" })).toBeHidden();
  });

  test("turns off AI drafting for a review with only a star rating", async ({ page }) => {
    const api = await openInbox(page, new MockApi([makeReview({ id: 6, reviewer: "Wes T.", text: "" })]));
    await openReview(page, "Wes T.");

    await expect(page.getByRole("button", { name: "Draft with AI" })).toBeDisabled();
    await expect(page.getByRole("main")).toContainText("This review has no written text, so AI can't draft a reply.");
    expect(api.callsTo("POST", /\/draft$/)).toHaveLength(0);
  });
});

test.describe("reply rules while typing", () => {
  test("blocks a reply with a link", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Lauren P.");

    await editor(page).fill("See our menu at harbortable.com");

    await expect(page.getByText("Review sites don't accept links in replies.")).toBeVisible();
    await expect(approveButton(page)).toBeDisabled();

    await editor(page).fill("See you soon!");
    await expect(approveButton(page)).toBeEnabled();
  });

  test("counts characters against the site's limit and shows days left", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Ivy M.");

    await expect(page.getByText(/\d+ days? left to reply/)).toBeVisible();
    await editor(page).fill("a".repeat(281));

    await expect(page.getByText("281 / 280 characters")).toHaveClass(/text-destructive/);
    await expect(page.getByText("This reply is longer than the review site allows.")).toBeVisible();
    await expect(approveButton(page)).toBeDisabled();
  });

  test("keeps Approve off until there is text", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Lauren P.");
    await expect(approveButton(page)).toBeDisabled();
  });
});

test.describe("approving a reply", () => {
  test("posts nothing when the confirmation is cancelled", async ({ page }) => {
    const api = await openInbox(page);
    await openReview(page, "Lauren P.");
    await editor(page).fill("Thank you, Lauren!");

    await approveButton(page).click();
    await expect(dialog(page)).toContainText("Thank you, Lauren!");
    await dialog(page).getByRole("button", { name: "Cancel" }).click();

    await expect(dialog(page)).toBeHidden();
    expect(api.callsTo("POST", /\/reply$/)).toHaveLength(0);
  });

  test("posts after confirmation and shows the reply going live", async ({ page }) => {
    const api = await openInbox(page);
    await openReview(page, "Lauren P.");
    await editor(page).fill("  Thank you, Lauren!  ");

    await approveButton(page).click();
    await dialog(page).getByRole("button", { name: "Approve and post" }).click();

    expect(api.callsTo("POST", /\/reply$/)[0]?.body).toEqual({ text: "Thank you, Lauren!", aiDraftId: null });
    const panel = page.getByRole("main");
    await expect(panel.getByText("Posting…")).toBeVisible();
    await expect(panel.getByText("The review site is publishing this reply.")).toBeVisible();

    await expect(page.getByText("Reply sent to Google")).toBeVisible();
    await expect(panel.getByText("Replied")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Reply is live on Google")).toBeVisible();
    await expect(panel.getByText("This site allows only one reply per review")).toBeVisible();
    await expect(editor(page)).toBeHidden();
  });

  test("sends the AI draft id with an edited AI reply", async ({ page }) => {
    const api = await openInbox(page);
    await openReview(page, "Lauren P.");
    await page.getByRole("button", { name: "Draft with AI" }).click();
    await expect(editor(page)).not.toHaveValue("");
    await editor(page).fill("Thank you so much, Lauren!");

    await approveButton(page).click();
    await dialog(page).getByRole("button", { name: "Approve and post" }).click();

    await expect.poll(() => api.callsTo("POST", /\/reply$/)[0]?.body).toEqual({
      text: "Thank you so much, Lauren!",
      aiDraftId: 501,
    });
  });

  test("warns that replies on some sites can't be changed later", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Ivy M.");
    await editor(page).fill("Thanks for the five stars, Ivy.");

    await approveButton(page).click();

    await expect(dialog(page)).toContainText("DoorDash doesn't allow replies to be changed or removed");
  });

  test("shows the server's reasons when it refuses the reply", async ({ page }) => {
    const api = new MockApi(inboxReviews());
    api.failReply([{ code: "daily_reply_limit_reached", message: "This location has reached today's reply limit on this site." }]);
    await openInbox(page, api);
    await openReview(page, "Lauren P.");
    await editor(page).fill("Thank you!");

    await approveButton(page).click();
    await dialog(page).getByRole("button", { name: "Approve and post" }).click();

    await expect(page.getByText("This location has reached today's reply limit on this site.")).toBeVisible();
    await expect(editor(page)).toHaveValue("Thank you!");
  });
});

test.describe("blocked and failed replies", () => {
  test("shows why a reply isn't possible and hides the editor", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Old Review");

    await expect(page.getByText("The review site no longer accepts replies to this review.")).toBeVisible();
    await expect(editor(page)).toBeHidden();
  });

  test("explains a reply the review site rejected and lets the user try again", async ({ page }) => {
    await openInbox(page);
    await openReview(page, "Trevor S.");

    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Replies are turned off for this listing.");
    await expect(editor(page)).toHaveValue("Sorry Trevor.");
  });
});

test.describe("layout and theme", () => {
  test("switches between light and dark and remembers the choice", async ({ page }) => {
    await openInbox(page);
    const html = page.locator("html");

    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Dark" }).click();
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(html).toHaveClass(/dark/);

    await page.getByRole("button", { name: "Change theme" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("shows the list and the review one at a time on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openInbox(page);

    await openReview(page, "Lauren P.");
    await expect(reviewList(page)).toBeHidden();
    await expect(editor(page)).toBeVisible();

    await page.getByRole("button", { name: "All reviews" }).click();
    await expect(reviewList(page)).toBeVisible();
  });

  test("shows an empty state when no review matches the filter", async ({ page }) => {
    await openInbox(page, new MockApi([makeReview({ id: 9, reply: makeReply() })]));
    await page.getByRole("tab", { name: "Needs reply" }).click();
    await expect(page.getByText("You're all caught up")).toBeVisible();
  });
});
