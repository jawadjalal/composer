import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("stills", { recursive: true });

test("the Captain family: compose, plan, approve, swarm, tests, reply", async ({ page }) => {
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Message" });
  await expect(field).toBeVisible();

  await field.fill("Add passkeys to sign-in. Keep passwords as a fallback, and have @security review the session handling.");
  const sent = Date.now();
  await field.press("Enter");

  // the plan arrives as a transcript block, from the replayed Morph run
  const approve = page.getByRole("button", { name: /Approve and start 24 agents/ });
  await expect(approve).toBeVisible({ timeout: 30_000 });
  const firstBlock = Date.now() - sent;
  await page.screenshot({ path: "stills/t3-plan.png" });

  const axe = await new AxeBuilder({ page }).analyze();
  console.log(`AXE plan waiting: ${axe.violations.length} violations, ${axe.passes.length} rules passed`);
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);

  await approve.click();
  // the swarm, the tests, then the Captain's reply
  await expect(page.getByText(/94 tests/).first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: "stills/t3-done.png", fullPage: false });

  writeFileSync("first-token.json", JSON.stringify({ firstBlockMs: firstBlock }));
});
