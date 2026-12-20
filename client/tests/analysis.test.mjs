// Run with node --test and Playwright on NODE_PATH against both local servers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

test("draft, catalogue, live model switching and reranking", async (t) => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  const field = (key) => page.locator('[name="workloads.0.' + key + '"]');
  const button = (name) => page.getByRole("button", { name, exact: true });
  const posts = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      request.url().endsWith("/api/analysis")
    ) {
      posts.push(request.postDataJSON());
    }
  });
  await page.goto("http://localhost:3000/analysis/new");
  await field("provider").selectOption("openai");
  await field("model").selectOption("openai/gpt-6.3-astra");
  await field("taskType").selectOption("chat");
  await field("qualityRequirement").selectOption("cheapest");
  await field("requestsPerMonth").fill("1000");
  await field("averageInputTokens").fill("1000");
  await field("averageOutputTokens").fill("200");
  await field("repeatedPrefixShare").fill("25");
  await field("batchEligibleShare").fill("0");
  await page.reload();
  assert.equal(await field("model").inputValue(), "openai/gpt-6.3-astra");
  assert.equal(await field("repeatedPrefixShare").inputValue(), "25");
  await button("Analyze workloads").click();
  await page.getByText("$16.00", { exact: true }).waitFor();
  assert.equal(posts.length, 1);
  assert.equal(posts[0].workloads[0].repeatedPrefixShare, 0.25);
  const first = (model) =>
    page.getByRole("heading", { name: "1. " + model }).waitFor();
  await first("GPT-6.1 Terra");
  await button("Lowest cost").click();
  await first("GPT-6 Luna");
  await button("Highest quality").click();
  await first("GPT-6.1 Terra");
  await button("Balanced").click();
  await page.getByRole("slider").press("End");
  await first("GPT-6 Luna");
  assert.equal(posts.at(-1).costWeight, 1);
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await field("requestsPerMonth").fill("2000");
  await button("Analyze workloads").click();
  await page.waitForURL("**/analysis/results");
  assert.equal(posts.at(-1).workloads[0].requestsPerMonth, 2000);
  await page.getByText("$32.00", { exact: true }).waitFor();
});
