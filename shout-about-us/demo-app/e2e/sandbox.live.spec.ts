import { expect, test } from "@playwright/test";

/**
 * Runs against the real vendor sandbox through the app's own API: nothing is mocked.
 * It posts one reply, so it only runs on request: npm run test:e2e:live
 */
test("posts a reply to a review that needs one", async ({ page }) => {
  await page.goto("/");
  const list = page.getByRole("complementary", { name: "Reviews" });
  await expect(list.getByRole("listitem").first()).toBeVisible({ timeout: 30_000 });

  await page.getByRole("tab", { name: "Needs reply" }).click();
  const candidates = list.getByRole("listitem");
  test.skip((await candidates.count()) === 0, "The sandbox has no reviews waiting for a reply right now.");
  await candidates.first().getByRole("button").click();

  const panel = page.getByRole("main");
  await panel.getByPlaceholder("Write a reply, or let AI draft one for you to edit.").fill(
    `Thank you for your review. We hope to see you again soon. (${Date.now()})`,
  );
  await panel.getByRole("button", { name: "Approve and post" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Approve and post" }).click();

  await expect(panel.getByText(/Posting…|Replied/).first()).toBeVisible({ timeout: 30_000 });
  await expect(panel.getByText("Replied")).toBeVisible({ timeout: 45_000 });
});
