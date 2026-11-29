import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("stills", { recursive: true });

test("a Captain chat streams a reply through useChat", async ({ page }) => {
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Message" });
  await expect(field).toBeVisible();

  await field.fill("Add dark mode to the settings page");
  const sent = Date.now();
  await field.press("Enter");

  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log).toContainText("Add dark mode to the settings page");
  // the composer turns into a stop button while the reply streams
  await expect(page.getByRole("button", { name: "Stop" })).toBeVisible();
  // first streamed words, then the finished reply
  await expect(log).toContainText("On it.", { timeout: 30_000 });
  const firstToken = Date.now() - sent;
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible({ timeout: 30_000 });
  await expect(log).toContainText("set MORPH_API_KEY");

  await page.screenshot({ path: "stills/t3-chat.png" });
  writeFileSync("first-token.json", JSON.stringify({ firstTokenMs: firstToken }));
});
