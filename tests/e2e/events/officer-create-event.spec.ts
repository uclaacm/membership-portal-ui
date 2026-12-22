// spec: tests/e2e/specs/officer-create-event.plan.md
// seed: tests/e2e/officer.seed.spec.ts
import type { APIRequestContext } from "@playwright/test";

import { test, expect, unique } from "../support/fixtures";
import { tokenFor } from "../support/auth";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatDateInput(date: Date) {
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`;
}

async function findEventByTitle(
  api: APIRequestContext,
  title: string,
): Promise<{ uuid: string; title: string } | undefined> {
  const listed = await api.get("/app/api/v1/event?limit=200", {
    headers: { Authorization: `Bearer ${tokenFor("admin")}` },
  });
  expect(listed.ok(), `event list failed (${listed.status()})`).toBe(true);
  const body = await listed.json();
  return (body.events ?? []).find((event: { title: string; uuid: string }) => event.title === title);
}

test.describe("Officer creates an event", () => {
  test("officer-creates-event-member-rsvps", async ({ page, loginAs, playwright, baseURL }) => {
    const title = unique("Officer create");
    const start = new Date(Date.now() + 26 * 60 * 60 * 1000);
    start.setMinutes(0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const attendanceCode = unique("code").replace(/\s/g, "-");
    let createdUuid: string | undefined;

    const api = await playwright.request.newContext({ baseURL });

    try {
      await test.step("officer opens the events page", async () => {
        await loginAs("officer");
        await page.goto("/events");
        await expect(page.getByRole("button", { name: "+ Add event" })).toBeVisible();
      });

      await test.step("officer creates a future Hack event through the form", async () => {
        await page.getByRole("button", { name: "+ Add event" }).click();
        await expect(page.getByRole("heading", { name: "Create Event" })).toBeVisible();

        await page.locator('input[name="title"]').fill(title);
        await page.locator('select[name="committee"]').selectOption("Hack");

        const dateInputs = page.locator("input.date-picker");
        await dateInputs.nth(0).click();
        await dateInputs.nth(0).fill(formatDateInput(start));
        await dateInputs.nth(0).press("Enter");
        await page.locator('input[name="startTime"]').fill(`${pad(start.getHours())}:${pad(start.getMinutes())}`);

        await dateInputs.nth(1).click();
        await dateInputs.nth(1).fill(formatDateInput(end));
        await dateInputs.nth(1).press("Enter");
        await page.locator('input[name="endTime"]').fill(`${pad(end.getHours())}:${pad(end.getMinutes())}`);

        await page.locator('input[name="location"]').fill("Boelter 3400");
        await page.locator('input[name="attendanceCode"]').fill(attendanceCode);
        await page.locator('input[name="attendancePoints"]').fill("10");
        await page.locator('textarea[name="description"]').fill("Synthetic e2e event created by a Hack officer.");

        await page.getByRole("button", { name: "Create Event", exact: true }).click();
        await expect(page.getByRole("heading", { name: "Create Event" })).toHaveCount(0);
        await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();

        const created = await findEventByTitle(api, title);
        createdUuid = created?.uuid;
        expect(createdUuid).toBeTruthy();
      });

      await test.step("member sees the event and RSVPs", async () => {
        await page.context().clearCookies();
        await loginAs("member");
        await page.goto("/events");

        const card = page.getByRole("article").filter({
          has: page.getByRole("heading", { name: title, exact: true }),
        });
        const rsvpButton = card.getByRole("button", { name: "RSVP", exact: true });
        const goingButton = card.getByRole("button", { name: "Going", exact: true });

        await expect(card).toBeVisible();
        await expect(rsvpButton).toBeVisible();

        const saved = page.waitForResponse(
          (response) =>
            response.request().method() === "POST"
            && (response.request().postData() ?? "").includes(createdUuid as string),
        );
        await rsvpButton.click();
        await expect(goingButton).toBeVisible();
        expect((await saved).ok()).toBe(true);

        await page.reload();
        await expect(goingButton).toBeVisible();
      });
    } finally {
      try {
        if (!createdUuid) {
          const created = await findEventByTitle(api, title).catch(() => undefined);
          createdUuid = created?.uuid;
        }
        if (createdUuid) {
          const deleted = await api.delete(`/app/api/v1/event/${createdUuid}`, {
            headers: { Authorization: `Bearer ${tokenFor("admin")}` },
          });
          expect(deleted.ok(), `event delete failed (${deleted.status()})`).toBe(true);
        }
      } finally {
        await api.dispose();
      }
    }
  });
});
