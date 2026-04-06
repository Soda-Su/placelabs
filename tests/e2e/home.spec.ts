import { test, expect } from "@playwright/test";

test("generates a structured plan in demo mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Generate plan" }).click();

  await expect(page.getByText("Path Plan")).toBeVisible();
  await expect(page.getByText("Next Action")).toBeVisible();
  await expect(page.getByText("Execution Controls")).toBeVisible();
});
