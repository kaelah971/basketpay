// State-machine regression check against a live BasketPay URL.
// Verifies the hardened Home quote widget + Pay checkout reducer states (invalid amount, revert, disconnect lock, paid lock, reload guard).
import { chromium } from "playwright-core";

const BASE = (process.argv[2] || "https://basketpay.vercel.app").replace(/\/$/, "");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PAYER = "0x000000000000000000000000000000000000c0de";
const PAYEE = "0x000000000000000000000000000000000000bEEF";
const REVERT_HASH = "0x" + "22".repeat(32);
const OK_HASH = "0x" + "33".repeat(32);

const payload = { v: 1, c: "0xc76051ec06d24f434d8cca2929c90af32fee3a66", s: "1000000000000000000", y: "MEGACAP", m: "State machine test", t: PAYEE, u: 10.0, ts: Date.now() };
const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript((payer) => {
  window.__txMode = "revert";
  window.__sentTxs = [];
  window.ethereum = {
    on() {},
    removeListener() {},
    request: async ({ method, params }) => {
      if (method === "eth_requestAccounts") return [payer];
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
      if (method === "eth_sendTransaction") {
        window.__sentTxs.push({ mode: window.__txMode, tx: params[0] });
        return window.__txMode === "revert" ? ("0x" + "22".repeat(32)) : ("0x" + "33".repeat(32));
      }
      throw new Error("unsupported: " + method);
    },
  };
}, PAYER);

const page = await ctx.newPage();
const issues = [];
page.on("pageerror", (e) => issues.push("pageerror: " + String(e)));

await page.route("https://rpc.elysium.kinetiq.xyz/**", async (route) => {
  const body = route.request().postData() || "";
  if (body.includes("eth_getTransactionReceipt") && body.includes(REVERT_HASH)) {
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ jsonrpc: "2.0", id: 1, result: { status: "0x0", transactionHash: REVERT_HASH, blockNumber: "0x1", logs: [] } }) });
  }
  if (body.includes("eth_getTransactionReceipt") && body.includes(OK_HASH)) {
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ jsonrpc: "2.0", id: 1, result: { status: "0x1", transactionHash: OK_HASH, blockNumber: "0x1", logs: [] } }) });
  }
  return route.continue();
});

// 1. Home invalid amount -> explicit validation state, not zombie "Simulating route..."
await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".q-v:not(.dim)", { timeout: 30000 }).catch(() => {});
await page.locator("#usdAmt").fill("200000");
await page.waitForTimeout(500);
const invalidCard = await page.locator(".quote-card").innerText();
if (!/between \$1 and \$100,000/i.test(invalidCard)) issues.push("Home invalid amount missing guidance: " + invalidCard.slice(0, 120));
if (/Simulating/i.test(invalidCard)) issues.push("Home invalid amount still stuck in Simulating state");
console.log("1. Home invalid amount:", invalidCard.replace(/\n/g, " | ").slice(0, 140));

// 2. Pay page: revert -> clean reverted state, NO contradictory "confirming" or "Payment not sent"
await page.goto(BASE + "/pay/" + b64, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".pay-quote", { timeout: 40000 });
await page.locator("button:has-text('Connect wallet to pay')").click();
await page.waitForSelector("button:has-text('Pay with 1 MEGACAP')", { timeout: 15000 });
await page.locator("button:has-text('Pay with 1 MEGACAP')").click();
await page.waitForSelector(".tx-box.reverted", { timeout: 20000 });
const revText = await page.locator(".pay-card").innerText();
if (/Transaction sent, confirming/i.test(revText)) issues.push("Revert still shows confirming banner");
if (/Payment not sent/i.test(revText)) issues.push("Revert falsely says Payment not sent");
console.log("2. Revert state:", (await page.locator(".tx-box.reverted").innerText()).replace(/\n/g, " | "));

// 3. Pay with HYPE: Disconnect must be disabled during requote/send; then confirm paid & lock refresh
await page.evaluate(() => { window.__txMode = "ok"; });
await page.locator("button:has-text('Pay with HYPE')").click();
await page.waitForTimeout(100);
const discDisabled = await page.locator("button:has-text('Disconnect')").isDisabled().catch(() => true);
if (!discDisabled) issues.push("Disconnect button was NOT disabled during Pay with HYPE");
console.log("3. Disconnect disabled during flight:", discDisabled);

await page.waitForSelector(".tx-box.ok", { timeout: 45000 });
const refreshDisabled = await page.locator("button:has-text('Quote locked')").isDisabled();
if (!refreshDisabled) issues.push("Refresh quote button not locked after paid");
console.log("4. Paid state & quote locked:", refreshDisabled);

// 5. Reload paid invoice -> session duplicate-payment warning appears
await page.reload({ waitUntil: "networkidle" });
await page.waitForSelector(".ios-warn-banner", { timeout: 20000 });
const warnText = await page.locator(".ios-warn-banner").innerText();
if (!/Already paid in this browser session/i.test(warnText)) issues.push("Missing duplicate payment session warning on reload");
console.log("5. Reload duplicate-payment guard:", warnText.replace(/\n/g, " "));

await browser.close();
console.log("STATE MACHINE ISSUES:", issues.length ? issues : "none");
process.exit(issues.length ? 1 : 0);
