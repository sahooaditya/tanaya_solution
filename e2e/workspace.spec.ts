import { test, expect } from "@playwright/test";

test("organization changes persist through the frontend and API", async ({ page }) => {
  const name = `Browser Studio ${Date.now()}`;
  const updated = `${name} Updated`;
  await page.goto("/api-workspace");
  await page.getByRole("button", { name: "Add record" }).click();
  await page.getByLabel("Organization name").fill(name);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Record created.")).toBeVisible();
  await expect(page.getByText(name, { exact: true })).toBeVisible();

  await page.reload();
  const record = page.locator("article").filter({ hasText: name });
  await expect(record).toBeVisible();
  await record.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Organization name").fill(updated);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Record updated.")).toBeVisible();
  await page.reload();
  await expect(page.getByText(updated, { exact: true })).toBeVisible();

  await page.locator("article").filter({ hasText: updated }).getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("Record deleted.")).toBeVisible();
  await expect(page.getByText(updated, { exact: true })).toHaveCount(0);
});

test.describe("mobile navigation", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("opens the API workspace from the navigation menu", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("navigation", { name: "Workspace navigation" })
      .getByRole("link", { name: "API workspace" }).click();
    await expect(page).toHaveURL(/\/api-workspace/);
    await expect(page.getByRole("heading", { name: "API workspace" })).toBeVisible();
  });
});
