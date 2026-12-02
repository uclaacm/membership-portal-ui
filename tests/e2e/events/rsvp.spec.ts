// spec: tests/e2e/specs/rsvp.plan.md
// seed: tests/e2e/seed.spec.ts
import { test, expect, HOUR, unique } from "../support/fixtures";

test.describe("Member RSVP", () => {
  test("member-rsvps-keeps-it-and-cancels", async ({ page, loginAs, testData }) => {
    const event = await testData.createEvent({
      title: unique("RSVP event"),
      startDate: new Date(Date.now() + 24 * HOUR),
      endDate: new Date(Date.now() + 25 * HOUR),
    });
    await loginAs("member");

    const card = page.getByRole("article").filter({
      has: page.getByRole("heading", { name: event.title, exact: true }),
    });
    const rsvpButton = card.getByRole("button", { name: "RSVP", exact: true });
    const goingButton = card.getByRole("button", { name: "Going", exact: true });
    // The button flips before the server answers, so wait for the server's answer to this
    // event's RSVP or cancellation (the request carries the event's uuid).
    const serverSaves = () =>
      page.waitForResponse(
        (r) => r.request().method() === "POST" && (r.request().postData() ?? "").includes(event.uuid),
      );

    await test.step("open the events page", async () => {
      // Straight to /events: the home page lists the same events with the same buttons.
      await page.goto("/events");
      await expect(card).toBeVisible();
      await expect(rsvpButton).toBeVisible();
    });

    await test.step("RSVP", async () => {
      const saved = serverSaves();
      await rsvpButton.click();
      await expect(goingButton).toBeVisible();
      expect((await saved).ok()).toBe(true);
    });

    await test.step("the RSVP is still there after a reload", async () => {
      await page.reload();
      await expect(goingButton).toBeVisible();
    });

    await test.step("cancel the RSVP", async () => {
      const saved = serverSaves();
      await goingButton.click();
      await expect(rsvpButton).toBeVisible();
      expect((await saved).ok()).toBe(true);
    });

    await test.step("the cancellation is still there after a reload", async () => {
      await page.reload();
      await expect(rsvpButton).toBeVisible();
    });
  });
});
