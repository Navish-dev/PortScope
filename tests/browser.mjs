import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:5173");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await page
    .getByRole("heading", { name: "192.168.56.101", exact: true })
    .waitFor();
  await click("Next page");
  assert.equal(await page.locator("tbody tr").count(), 2);
  await page.locator("select").selectOption("Remote access");
  assert.equal(await page.locator("tbody tr").count(), 5);
  const downloading = page.waitForEvent("download");
  await click("Export CSV");
  const csv = await readFile(await (await downloading).path(), "utf8");
  assert.equal(csv.split("\r\n").length, 13);
  await click("New scan");
  await page.locator("input[type=file]").setInputFiles("scan_report.txt");
  await page
    .locator(".eyebrow")
    .filter({ hasText: "Imported report" })
    .waitFor();
  await click("Compare");
  assert.equal(await page.locator(".differences b").last().textContent(), "12");
  await click("Swap records");
  await click("Monitor");
  await page.locator(".chart div").first().waitFor();
  await click("Pause");
  await click("Save snapshot");
  await click("New scan");
  await page.getByText("Scan this computer").click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await page.getByText("localhost", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("localhost", { exact: true }).waitFor();
  await page.getByRole("textbox").fill("5173");
  await click("5173");
  await page.getByLabel("Port note").fill("preview server");
  await page.getByLabel("Bookmark this port").check();
  await click("Save changes");
  await page.reload();
  await click("Bookmarked ports");
  await page.getByRole("textbox").fill("preview server");
  await click("Port map");
  await page.locator(".portmap").getByText("5173", { exact: false }).waitFor();
  await click("Compare");
  await page.locator(".differences").waitFor();
  await click("Scan history");
  await page.getByRole("button", {name:/Saved report/}).click();
  await page.setViewportSize({ width: 375, height: 812 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
