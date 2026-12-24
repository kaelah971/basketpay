// Mock-wallet UI check: exercises the connect → quote → eth_sendTransaction → receipt → "Paid" path
// with an injected EIP-1193 provider and an intercepted receipt. No real wallet, no funds, no broadcast.
// Usage: node scripts/ui-wallet-mock.mjs [baseUrl]
import { chromium } from "playwright-core";
import { toFunctionSelector } from "viem";
import fs from "node:fs";
import path from "node:path";

const BASE = (process.argv[2] || "https://basketpay-kaelah-s-projects.vercel.app").replace(/\/$/, "");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const outDir = path.resolve(import.meta.dirname, "..", "docs", "screens");
fs.mkdirSync(outDir, { recursive: true });
const PAYER = "0x000000000000000000000000000000000000c0de";
const PAYEE = "0x000000000000000000000000000000000000bEEF";
const FAKE_HASH = "0x" + "ab".repeat(32);
const ZAP_SELECTOR = toFunctionSelector("zapIn((address,uint256,(address,address,uint24,int24,address)[][],uint256[],address,uint256))");

const payload = { v: 1, c: "0xc76051ec06d24f434d8cca2929c90af32fee3a66", s: "1000000000000000000", y: "MEGACAP", m: "Mock wallet test — 1 MEGACAP", t: PAYEE, u: 10.0, d: 0, ts: Date.now() };
// d:0 is treated as not-demo; build without the key to match real links
delete payload.d;
const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 } });
await ctx.addInitScript((payer) => {
  window.__sentTxs = [];
  window.ethereum = {
    request: async ({ method, params }) => {
      if (method === "eth_requestAccounts") return [payer];
      if (method === "wallet_switchEthereumChain" || method === "wallet_addEthereumChain") return null;
      if (method === "eth_sendTransaction") { window.__sentTxs.push(params[0]); return "0x" + "ab".repeat(32); }
      throw new Error("mock wallet does not support " + method);
    },
  };
}, PAYER);
const page = await ctx.newPage();
const issues = [];
page.on("pageerror", (e) => issues.push("pageerror: " + String(e).slice(0, 160)));
page.on("console", (m) => { if (m.type() === "error") issues.push("console: " + m.text().slice(0, 160)); });
// Intercept only the receipt poll after the mock tx hash is returned.
await page.route("https://rpc.elysium.kinetiq.xyz/**", async (route) => {
  const body = route.request().postData() || "";
  if (body.includes("eth_getTransactionReceipt") && body.includes(FAKE_HASH)) {
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ jsonrpc: "2.0", id: 1, result: { status: "0x1", transactionHash: FAKE_HASH, blockNumber: "0x1", logs: [] } }) });
  }
  return route.continue();
});

await page.goto(BASE + "/#/pay/" + b64, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".pay-quote", { timeout: 40000 });
await page.waitForTimeout(800);
console.log("quote before connect:", (await page.locator(".pay-quote").innerText()).replace(/\n/g, " | ").slice(0, 180));
await page.locator("button:has-text('Connect wallet to pay')").click();
await page.waitForSelector("button:has-text('Pay with HYPE')", { timeout: 15000 });
console.log("connected:", await page.locator(".acct-chip").innerText());
await page.screenshot({ path: path.join(outDir, "pay-connected.png"), fullPage: true });
await page.locator("button:has-text('Pay with HYPE')").click();
await page.waitForSelector(".tx-box.ok", { timeout: 60000 });
await page.waitForTimeout(400);
console.log("result:", (await page.locator(".tx-box.ok").innerText()).replace(/\n/g, " | "));
const txs = await page.evaluate(() => window.__sentTxs);
if (txs.length !== 1) issues.push(`expected 1 eth_sendTransaction, got ${txs.length}`);
const tx = txs[0] || {};
console.log("sent tx:", JSON.stringify({ from: tx.from, to: tx.to, value: tx.value, dataLen: (tx.data || "").length, selector: (tx.data || "").slice(0, 10) }));
if ((tx.to || "").toLowerCase() !== "0x8d92c4691a737840c7555fc00fbbb84df5190490") issues.push("tx.to is not CompositeZapV3");
if (!(tx.value && BigInt(tx.value) > 0n)) issues.push("tx.value missing");
if ((tx.data || "").slice(0, 10) !== ZAP_SELECTOR) issues.push(`tx selector ${(tx.data || "").slice(0, 10)} != zapIn ${ZAP_SELECTOR}`);
const okText = await page.locator(".tx-box.ok").innerText();
if (!/Paid on-chain/.test(okText) || !/MEGACAP/.test(okText)) issues.push("success box missing expected text");
await page.screenshot({ path: path.join(outDir, "pay-paid-mock.png"), fullPage: true });
await browser.close();
console.log("zapIn selector:", ZAP_SELECTOR);
console.log("ISSUES:", issues.length ? issues : "none");
process.exit(issues.length ? 1 : 0);
