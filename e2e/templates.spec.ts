import { expect, test } from "@playwright/test";
import { DEMO_HOST, newPage, signIn } from "./helpers";

type Template = { id: string; slug: string; config: { ornament?: string } };

// Every template, as a guest sees it on a small phone: no errors, nothing off the side of the
// screen, the cover opens, and the names, the ornament and the reply form are all there. Uses the seeded demo wedding
// (Premium, so every template is allowed) and puts its template back afterwards.
test("every invitation template shows correctly", async ({ page, browser }) => {
  test.setTimeout(180_000);
  await signIn(page, DEMO_HOST);
  const { events } = await (await page.request.get("/api/events")).json();
  const wedding = events.find((e: { helperCode: string }) => e.helperCode === "123456");
  const { guests } = await (await page.request.get(`/api/events/${wedding.id}/guests`)).json();
  const token = guests.find((g: { walkIn: boolean }) => !g.walkIn).inviteToken as string;
  const { templates } = (await (await page.request.get("/api/templates")).json()) as { templates: Template[] };
  expect(templates.length).toBeGreaterThanOrEqual(30);

  const guest = await newPage(browser);
  await guest.setViewportSize({ width: 360, height: 760 });
  const errors: string[] = [];
  guest.on("pageerror", (e) => errors.push(e.message));
  try {
    for (const t of templates) {
      expect((await page.request.patch(`/api/events/${wedding.id}`, { data: { templateId: t.id } })).ok(), t.slug).toBe(true);
      await guest.goto(`/i/${token}`, { waitUntil: "networkidle" });
      expect(errors, `${t.slug}: page errors`).toEqual([]);
      // The invitation opens on a closed cover: open it as a guest would.
      await guest.getByRole("button", { name: /បើកលិខិតអញ្ជើញ|Open invitation/ }).click();
      await expect(guest.locator(".fixed.inset-0.z-50"), `${t.slug}: cover closes`).toHaveCount(0);
      const sideways = await guest.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(sideways, `${t.slug}: scrolls sideways`).toBeLessThanOrEqual(1);
      if (wedding.groomNameKm) await expect(guest.getByText(wedding.groomNameKm).first(), `${t.slug}: groom's name`).toBeVisible();
      if (t.config.ornament) await expect(guest.locator(`[data-testid=ornament-${t.config.ornament}]`).first(), `${t.slug}: ornament`).toBeVisible();
      await expect(guest.locator("form").first(), `${t.slug}: reply form`).toBeVisible();
    }
  } finally {
    await page.request.patch(`/api/events/${wedding.id}`, { data: { templateId: wedding.templateId } });
  }
});
