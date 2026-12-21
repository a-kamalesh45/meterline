// Run with node --test and Playwright on NODE_PATH against both local servers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

test("draft, catalogue, live model switching and reranking", async (t) => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(30000);
  const field = (key) => page.locator('[name="workloads.0.' + key + '"]');
  const button = (name) => page.getByRole("button", { name, exact: true });
  const openDetails = async (selector) => {
    const summary = page.locator(selector + " > summary").first();
    await summary.waitFor();
    if (!(await summary.evaluate((el) => el.parentElement.open)))
      await summary.click();
  };
  const inspectPlan = async () => {
    await openDetails(".controls");
    await openDetails(".workload-plan");
    await openDetails(".workload-plan .disclosure.mt-5");
  };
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
  await page.getByRole("radio", { name: /Cheapest that works/ }).check();
  await field("requestsPerMonth").fill("1000");
  await field("averageInputTokens").fill("1000");
  await field("averageOutputTokens").fill("200");
  await openDetails(".advanced");
  await field("repeatedPrefixShare").fill("25");
  await field("batchEligibleShare").fill("25");
  await page.reload();
  assert.equal(await field("model").inputValue(), "openai/gpt-6.3-astra");
  assert.equal(await field("repeatedPrefixShare").inputValue(), "25");
  await button("Analyze workloads").click();
  await page.getByText("$16.00", { exact: true }).waitFor();
  await inspectPlan();
  await page.getByText("Combined plan · Full model switch").waitFor();
  await page.getByText("$0.14", { exact: true }).waitFor();
  await page.getByText("Monthly savings by contribution").waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: /Price-drop notifications/ })
      .isEnabled(),
    true,
  );
  assert.equal(posts.length, 1);
  assert.equal(posts[0].workloads[0].repeatedPrefixShare, 0.25);
  assert.equal(posts[0].workloads[0].batchEligibleShare, 0.25);
  await page.getByText(/750 standard .*250 batch requests/).waitFor();
  await page.getByText(/Retained 800 .*GPT-6.3 Astra/).waitFor();
  await page.getByText(/Routed 200 .*GPT-6 Luna/).waitFor();
  await page.getByText(/Save \$3\.16\/mo .*\$37\.92\/yr/).waitFor();
  const routing = page.getByRole("slider", { name: /Simpler requests/ });
  await routing.press("Home");
  await page.getByText("Routing · Off").waitFor();
  await routing.press("End");
  await page.getByText("Routing · Complete switch").waitFor();
  assert.equal(posts.at(-1).routingShare, 1);
  await page.getByText(/Save \$2\.00\/mo .*\$24\.00\/yr/).waitFor();
  const first = (model) =>
    page.getByRole("heading", { name: "1. " + model }).waitFor();
  await first("GPT-6.1 Terra");
  await button("Lowest cost").click();
  await first("GPT-6 Luna");
  await button("Highest quality").click();
  await first("GPT-6.1 Terra");
  await button("Balanced").click();
  await page.getByRole("slider", { name: "Cost weight" }).press("End");
  await first("GPT-6 Luna");
  assert.equal(posts.at(-1).costWeight, 1);
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await field("requestsPerMonth").fill("2000");
  await button("Analyze workloads").click();
  await page.waitForURL("**/analysis/results");
  assert.equal(posts.at(-1).workloads[0].requestsPerMonth, 2000);
  await page.getByText("$32.00", { exact: true }).waitFor();
  await inspectPlan();
  await page.getByText("Prompt caching · Ineligible").waitFor();
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await field("requestsPerMonth").fill("1000");
  await field("averageInputTokens").fill("4000");
  await openDetails(".advanced");
  await field("repeatedPrefixShare").fill("50");
  await button("Analyze workloads").click();
  await inspectPlan();
  await page.getByText("Prompt caching · Recommended").waitFor();
  await page.getByText(/Save \$11\.36\/mo/).waitFor();
  const hit = page.getByRole("slider", { name: /Cache hit rate/ });
  await hit.press("Home");
  await page.getByText("Prompt caching · Not economical").waitFor();
  await hit.press("End");
  await page.getByText(/Save \$15\.20\/mo/).waitFor();
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await field("requestsPerMonth").fill("100000");
  await button("Analyze workloads").click();
  await page.getByText("Explore committed capacity with Meterline").waitFor();
  assert.equal(
    await page.getByRole("button", { name: /Request a call/ }).isEnabled(),
    true,
  );
});
