// spec: tests/e2e/specs/check-in.plan.md
// seed: tests/e2e/seed.spec.ts
import { test, expect, unique, type CreatedEvent } from "../support/fixtures";
import type { Page } from "@playwright/test";

const progressText = /^[\d,]+ pts · Level \d+$/;

// The member keeps points from earlier tests and runs, so tests compare against a starting value.
async function readPoints(page: Page): Promise<number> {
  const text = await page.getByText(progressText).textContent();
  return Number((text ?? "").split(" pts")[0].replace(/,/g, ""));
}

async function expectPoints(page: Page, expected: number) {
  await expect(page.getByText(progressText)).toHaveText(new RegExp(`^${expected.toLocaleString("en-US")} pts`));
}

function checkInCard(page: Page) {
  const codeField = page.getByRole("textbox", { name: "Enter check-in code" });
  const checkInButton = page.getByRole("button", { name: "Check in" });
  return {
    codeField,
    submit: async (code: string) => {
      await codeField.fill(code);
      await checkInButton.click();
    },
  };
}

const wrongCode = () => unique("wrong-code").replace(/\s/g, "-");

test.describe("Check in from the home page", () => {
  test("member-checks-in-with-correct-code", async ({ page, loginAs, testData }) => {
    const event: CreatedEvent = await testData.createEvent();
    await loginAs("member");
    const card = checkInCard(page);
    let startingPoints = 0;

    await test.step("open the home page and note the points", async () => {
      // A fake clock lets the test skip past the success message's 5 second timer.
      await page.clock.install();
      await page.goto("/home");
      startingPoints = await readPoints(page);
    });

    await test.step("check in with the event's code", async () => {
      await card.submit(event.attendanceCode);
      await expect(page.getByRole("status")).toHaveText(`Checked in — ${event.attendancePoints} points awarded.`);
      await expect(card.codeField).toHaveValue("");
    });

    await test.step("the progress card shows the new points right away", async () => {
      await expectPoints(page, startingPoints + event.attendancePoints);
    });

    await test.step("the same code can't be used twice", async () => {
      await card.submit(event.attendanceCode);
      await expect(page.getByRole("alert").filter({ hasText: "You have already attended this event!" })).toBeVisible();
    });

    await test.step("the error stays after the first message's 5 second timer ends", async () => {
      await page.clock.runFor(5_500);
      await expect(page.getByRole("alert").filter({ hasText: "You have already attended this event!" })).toBeVisible();
    });

    await test.step("no extra points after the second try", async () => {
      await page.reload();
      await expectPoints(page, startingPoints + event.attendancePoints);
    });
  });

  test("wrong-code-is-rejected", async ({ page, loginAs, testData }) => {
    const event = await testData.createEvent();
    await loginAs("member");
    const card = checkInCard(page);
    let startingPoints = 0;

    await test.step("open the home page and note the points", async () => {
      await page.goto("/home");
      startingPoints = await readPoints(page);
    });

    await test.step("a wrong code shows an error", async () => {
      await card.submit(wrongCode());
      await expect(page.getByRole("alert").filter({ hasText: "Oh no! That code didn't work." })).toBeVisible();
    });

    await test.step("no points were added", async () => {
      await page.reload();
      await expectPoints(page, startingPoints);
    });

    await test.step("the member was not checked in, so the correct code still works", async () => {
      await card.submit(event.attendanceCode);
      await expect(page.getByRole("status")).toHaveText(`Checked in — ${event.attendancePoints} points awarded.`);
    });
  });
});

test.describe("Check in from the events page", () => {
  test("member-checks-in-from-events-page", async ({ page, loginAs, testData }) => {
    const event = await testData.createEvent();
    await loginAs("member");
    const dialog = page.getByRole("dialog");
    const codeField = dialog.getByRole("textbox", { name: "Attendance code" });
    const submitButton = dialog.getByRole("button", { name: "Check in" });
    let startingPoints = 0;

    await test.step("note the points on the home page", async () => {
      await page.goto("/home");
      startingPoints = await readPoints(page);
    });

    await test.step("open the check-in dialog", async () => {
      await page.goto("/events");
      await page.getByRole("button", { name: "Check in" }).click();
      await expect(dialog).toBeVisible();
      await expect(submitButton).toBeDisabled();
    });

    await test.step("a wrong code shows an error", async () => {
      await codeField.fill(wrongCode());
      await submitButton.click();
      await expect(dialog.getByRole("alert")).toHaveText("Oh no! That code didn't work.");
    });

    await test.step("the correct code checks in", async () => {
      await codeField.fill(event.attendanceCode);
      await submitButton.click();
      await expect(dialog.getByRole("status")).toHaveText(`Checked in — ${event.attendancePoints} points added.`);
    });

    await test.step("the event's points were added", async () => {
      await page.goto("/home");
      await expectPoints(page, startingPoints + event.attendancePoints);
    });
  });
});
