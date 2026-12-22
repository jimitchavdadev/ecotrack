import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const pwTestPath = (() => {
  try {
    return require.resolve("@playwright/test");
  } catch {
    return "/home/zoro/Roger/Projects/All-Stack/Environment/airsense/frontend/node_modules/@playwright/test";
  }
})();
const { expect, test } = require(pwTestPath);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, "../../test-results/e2e");

test.describe("EcoTrack Full-Stack E2E", () => {
  test("complete carbon accounting lifecycle, exports, and responsive views", async ({ page }) => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const consoleErrors = [];
    const pageErrors = [];
    const badResponses = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) badResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/", { waitUntil: "networkidle" });

    // 1. Initial load & KPI verification
    await expect(page.getByRole("heading", { name: /EcoTrack/i })).toBeVisible();
    await expect(page.getByText("35.338 tCO2e")).toBeVisible();
    await expect(page.getByText("HQ Campus")).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-public.png"), fullPage: true });

    // 2. Unauthenticated export guard
    await page.getByRole("button", { name: "Export PDF Report" }).click();
    await expect(page.getByRole("status")).toContainText("Sign in to export");

    // 3. Register new user, reload persistence, sign out, sign in as seeded auditor
    const uname = `e2euser_${Date.now()}`;
    await page.getByRole("button", { name: "Create Account" }).click();
    const regForm = page.getByRole("form", { name: "Registration Form" });
    await regForm.getByLabel("Username").fill(uname);
    await regForm.getByLabel("Email (optional)").fill(`${uname}@example.com`);
    await regForm.getByLabel("Password").fill("SecurePass123!");
    await regForm.getByRole("button", { name: "Register Account" }).click();
    await expect(page.getByTestId("auth-user-badge")).toContainText(uname);

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByTestId("auth-user-badge")).toContainText(uname);
    await page.getByRole("button", { name: "Sign Out" }).click();

    await page.getByRole("button", { name: "Sign In" }).click();
    const loginForm = page.getByRole("form", { name: "Sign In Form" });
    await loginForm.getByLabel("Username").fill("auditor");
    await loginForm.getByLabel("Password").fill("AuditPass123!");
    await loginForm.getByRole("button", { name: "Submit Sign In" }).click();
    await expect(page.getByTestId("auth-user-badge")).toContainText("auditor");

    // 4. Manual activity logging + filter + reload persistence
    await page.getByRole("button", { name: "+ Log Activity" }).click();
    const actForm = page.getByRole("form", { name: "Log Activity Form" });
    await actForm.getByLabel("Facility").fill("Solar Annex E2E");
    await actForm.getByLabel("Quantity").fill("2000");
    await actForm.getByLabel("Evidence Ref").fill("e2e-meter.pdf");
    await actForm.getByRole("button", { name: "Save Activity" }).click();
    await expect(page.getByText("Solar Annex E2E")).toBeVisible();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("Solar Annex E2E")).toBeVisible();

    // 5. CSV file upload import
    const csvPath = path.join(SCREENSHOT_DIR, "upload-sample.csv");
    fs.writeFileSync(csvPath, "facility,category,quantity,evidence_ref\nDepot East,Natural Gas,100,csv-e2e.pdf\n");
    await page.getByRole("button", { name: "Import CSV" }).click();
    const csvForm = page.getByRole("form", { name: "Import CSV Form" });
    await csvForm.locator('input[type="file"]').setInputFiles(csvPath);
    await csvForm.getByRole("button", { name: /Upload & Import/i }).click();
    await expect(page.getByText("Depot East")).toBeVisible();

    // 6. Filtering and cleanup delete
    await page.getByLabel("Search activities").fill("Solar Annex");
    await expect(page.getByText("Solar Annex E2E")).toBeVisible();
    await expect(page.getByText("Depot East")).toBeHidden();
    await page.getByLabel("Search activities").fill("");
    await page.getByRole("button", { name: "Delete activity Solar Annex E2E" }).click();
    await expect(page.getByText("Solar Annex E2E")).toBeHidden();

    // 7. Scenario modeling & DB persistence
    await page.getByLabel("Scenario Name").fill("E2E Net-Zero Plan");
    await page.getByRole("button", { name: "Calculate & Save Scenario" }).click();
    await expect(page.getByText("E2E Net-Zero Plan", { exact: true })).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText("E2E Net-Zero Plan", { exact: true })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "desktop-authenticated.png"), fullPage: true });
    await page.getByRole("button", { name: "Delete scenario E2E Net-Zero Plan" }).click();
    await expect(page.getByText("E2E Net-Zero Plan", { exact: true })).toBeHidden();

    // 8. Emission Factors & New Period modals
    await page.getByRole("button", { name: /Emission Factors/i }).click();
    await expect(page.getByRole("dialog", { name: "Emission Factors Registry" })).toBeVisible();
    await page.getByRole("button", { name: "Close" }).click();

    await page.getByRole("button", { name: "+ New Period" }).click();
    const periodDialog = page.getByRole("dialog", { name: "Create Reporting Period" });
    await periodDialog.getByLabel("Period Name").fill(`FY2026-Q2-${Date.now()}`);
    await periodDialog.getByRole("button", { name: "Create Period" }).click();
    await expect(page.getByText("0 tCO2e").first()).toBeVisible();
    await page.getByLabel("Reporting Period").selectOption({ index: 0 });
    await expect(page.getByText("HQ Campus")).toBeVisible();

    // 9. Real CSV & PDF downloads
    const [csvDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    expect(csvDownload.suggestedFilename()).toMatch(/\.csv$/);
    const csvDownloadedPath = await csvDownload.path();
    expect(fs.readFileSync(csvDownloadedPath, "utf-8")).toContain("HQ Campus");

    const [pdfDownload] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export PDF Report" }).click(),
    ]);
    expect(pdfDownload.suggestedFilename()).toMatch(/\.pdf$/);
    const pdfDownloadedPath = await pdfDownload.path();
    expect(fs.readFileSync(pdfDownloadedPath).subarray(0, 5).toString()).toBe("%PDF-");

    // 10. Responsive viewports check (Tablet 768px & Mobile 375px)
    for (const vp of [{ name: "tablet", width: 768, height: 1024 }, { name: "mobile", width: 375, height: 812 }]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      expect(overflow, `Horizontal overflow on ${vp.name}`).toBe(false);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${vp.name}.png`), fullPage: true });
    }

    expect(consoleErrors, `Console errors: ${consoleErrors.join("; ")}`).toEqual([]);
    expect(pageErrors, `Page errors: ${pageErrors.join("; ")}`).toEqual([]);
    expect(badResponses, `5xx responses: ${badResponses.join("; ")}`).toEqual([]);
  });
});
