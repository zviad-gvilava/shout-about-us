import { expect, test, type Page } from "@playwright/test";
import { makeReview } from "../test/fixtures/reviews";
import { MockApi } from "./support/mock-api";

async function openAssistant(page: Page, api: MockApi) {
  await api.install(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Ask the assistant" }).click();
  return page.getByRole("dialog", { name: "Assistant" });
}

test("answers an example question with a streamed reply", async ({ page }) => {
  const api = new MockApi([makeReview()]);
  api.answerAssistant([
    { type: "session", id: "sesn_test" },
    { type: "tool", name: "search" },
    { type: "text", text: "On DoorDash a reply can be " },
    { type: "text", text: "up to 230 characters." },
  ]);
  const panel = await openAssistant(page, api);

  await panel.getByRole("button", { name: "What's the reply limit on DoorDash?" }).click();

  await expect(panel.getByText("On DoorDash a reply can be up to 230 characters.")).toBeVisible();
  expect(api.callsTo("POST", /\/api\/assistant$/)[0].body).toEqual({
    question: "What's the reply limit on DoorDash?",
    sessionId: null,
  });
});

test("keeps the chat going in the same session and starts over on New chat", async ({ page }) => {
  const api = new MockApi([makeReview()]);
  api.answerAssistant([
    { type: "session", id: "sesn_keep" },
    { type: "text", text: "Answer." },
  ]);
  const panel = await openAssistant(page, api);
  const ask = async (question: string) => {
    await panel.getByRole("textbox", { name: "Question" }).fill(question);
    await panel.getByRole("button", { name: "Send" }).click();
  };

  await ask("First question");
  await expect(panel.getByText("Answer.")).toBeVisible();
  await ask("Second question");
  await expect(panel.getByText("Answer.")).toHaveCount(2);

  const bodies = api.callsTo("POST", /\/api\/assistant$/).map((call) => call.body);
  expect(bodies).toEqual([
    { question: "First question", sessionId: null },
    { question: "Second question", sessionId: "sesn_keep" },
  ]);

  await panel.getByRole("button", { name: "New chat" }).click();
  await expect(panel.getByText("Answer.")).toHaveCount(0);
  await ask("Fresh start");
  await expect.poll(() => api.callsTo("POST", /\/api\/assistant$/).at(-1)?.body).toEqual({
    question: "Fresh start",
    sessionId: null,
  });
});

test("shows a plain-language error", async ({ page }) => {
  const api = new MockApi([makeReview()]);
  api.answerAssistant([{ type: "error", message: "The assistant isn't set up yet. Follow the setup steps in the README." }]);
  const panel = await openAssistant(page, api);

  await panel.getByRole("button", { name: "Summarize this month's negative reviews" }).click();

  await expect(panel.getByText("The assistant isn't set up yet.", { exact: false })).toBeVisible();
});

test("keeps the conversation when the panel is closed and reopened", async ({ page }) => {
  const api = new MockApi([makeReview()]);
  api.answerAssistant([{ type: "text", text: "Still here." }]);
  const panel = await openAssistant(page, api);

  await panel.getByRole("button", { name: "Which reviews still need a reply?" }).click();
  await expect(panel.getByText("Still here.")).toBeVisible();

  await panel.getByRole("button", { name: "Close" }).click();
  await expect(panel).toBeHidden();
  await page.getByRole("button", { name: "Ask the assistant" }).click();
  await expect(panel.getByText("Still here.")).toBeVisible();
});

test("disables Send for an empty question", async ({ page }) => {
  const panel = await openAssistant(page, new MockApi([makeReview()]));
  await expect(panel.getByRole("button", { name: "Send" })).toBeDisabled();
});

test("formats the answer and sends on Enter", async ({ page }) => {
  const api = new MockApi([makeReview()]);
  api.answerAssistant([{ type: "text", text: "Rules:\n\n- **230** characters\n- No links" }]);
  const panel = await openAssistant(page, api);

  await panel.getByRole("textbox", { name: "Question" }).fill("DoorDash rules?");
  await panel.getByRole("textbox", { name: "Question" }).press("Enter");

  await expect(panel.getByRole("listitem")).toHaveCount(2);
  await expect(panel.locator("strong", { hasText: "230" })).toBeVisible();
  await expect(panel.getByText("**")).toHaveCount(0);
});
