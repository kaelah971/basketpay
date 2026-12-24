// Headless UI check + screenshots against a running BasketPay URL.
// Usage: node scripts/ui-check.mjs [baseUrl]
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const BASE = (process.argv[2] || "https://basketpay-kaelah-s-projects.vercel.app").replace(/\/$/, "");
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const outDir = path.resolve(import.meta.dirname, "..", "docs", "screens");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const issues = [];
const log = (...a) => console.log(...a);

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") issues.push(`console error: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => issues.push(`pageerror: ${String(e).slice(0, 200)}`));
  return page;
}

// -------- desktop --------
const page = await newPage({ width: 1440, height: 960 });
await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".q-v:not(.dim)", { timeout: 30000 }).catch(() => {});
await page.waitForFunction(() => !/…/.test(document.querySelector(".quote-card")?.innerText || ""), null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(600);
const heroText = await page.locator("h1").innerText();
log("hero:", heroText.replace(/\n/g, " "));
const qText = await page.locator(".quote-card").innerText();
log("quote widget snippet:", qText.replace(/\n/g, " | ").slice(0, 220));
if (/Quote failed/i.test(qText)) issues.push("home quote widget failed");
await page.screenshot({ path: path.join(outDir, "home-desktop.png"), fullPage: true });
await page.screenshot({ path: path.join(outDir, "home-hero.png") });
// scroll to proof and screenshot
await page.locator("#proof").scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(outDir, "home-proof.png") });

// -------- create page --------
await page.goto(BASE + "/#/new", { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
await page.locator("#amt").fill("100");
await page.locator("#memo").fill("Logo design — December 2026");
await page.locator("#payee").fill("0x000000000000000000000000000000000000dEaD");
await page.waitForTimeout(2500);
const pv = await page.locator(".pv").innerText().catch(() => "(no preview)");
log("create preview:", pv.replace(/\n/g, " | ").slice(0, 260));
await page.locator("button[type=submit]").click();
await page.waitForSelector(".link-box input");
const link = await page.locator(".link-box input").inputValue();
log("payment link length:", link.length, "->", link.slice(0, 90) + "…");
if (!link.includes("#/pay/")) issues.push("create did not produce a pay link");
await page.screenshot({ path: path.join(outDir, "create-desktop.png"), fullPage: true });

// -------- pay page --------
await page.goto(link, { waitUntil: "networkidle" });
await page.waitForSelector(".pay-quote", { timeout: 40000 });
await page.waitForTimeout(600);
const invText = await page.locator(".invoice").innerText();
const payText = await page.locator(".pay-card").innerText();
log("invoice snippet:", invText.replace(/\n/g, " | ").slice(0, 240));
log("pay snippet:", payText.replace(/\n/g, " | ").slice(0, 300));
if (!/MEGACAP/.test(invText)) issues.push("invoice missing symbol");
if (!/HYPE/.test(payText)) issues.push("pay panel missing HYPE quote");
await page.screenshot({ path: path.join(outDir, "pay-desktop.png"), fullPage: true });
// open legs table
await page.locator(".legs-toggle").click();
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(outDir, "pay-desktop-legs.png"), fullPage: true });

// -------- invalid link --------
await page.goto(BASE + "/#/pay/garbage", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
const invalidText = await page.locator("body").innerText();
log("invalid link handled:", /not valid/i.test(invalidText));

// -------- sample invoice (demo mode: no pay buttons) --------
const samplePayload = { v: 1, c: "0xc76051ec06d24f434d8cca2929c90af32fee3a66", s: "10021038000000000000", y: "MEGACAP", m: "Logo design — December 2026 (sample invoice)", t: "0x000000000000000000000000000000000000dEaD", u: 100, d: 1, ts: 1798137600000 };
const sampleB64 = Buffer.from(JSON.stringify(samplePayload), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
await page.goto(BASE + "/#/pay/" + sampleB64, { waitUntil: "networkidle" });
await page.waitForSelector(".pay-quote", { timeout: 40000 });
await page.waitForFunction(() => /10\.021038/.test(document.querySelector(".pay-card")?.innerText || ""), null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(600);
const sampleText = await page.locator(".pay-card").innerText();
log("sample invoice panel:", sampleText.replace(/\n/g, " | ").slice(0, 260));
if (!/sample invoice/i.test(sampleText)) issues.push("sample invoice missing demo note");
if (/Connect wallet to pay/i.test(sampleText)) issues.push("sample invoice still shows the pay button");
const sampleInvoice = await page.locator(".invoice").innerText();
if (!/10\.021038\s+MEGACAP/i.test(sampleInvoice)) issues.push("sample invoice amount missing or changed");
if (!/Recipient receives[\s\S]*10\.021038\s+MEGACAP/i.test(sampleInvoice)) issues.push("sample invoice recipient line missing");
if (/Re-quoting/.test(sampleText)) issues.push("sample invoice quote still loading");
await page.screenshot({ path: path.join(outDir, "pay-sample.png"), fullPage: true });

// -------- mobile home + pay --------
const m = await newPage({ width: 390, height: 844 });
await m.goto(BASE + "/", { waitUntil: "networkidle", timeout: 60000 });
await m.waitForTimeout(1500);
await m.screenshot({ path: path.join(outDir, "home-mobile.png"), fullPage: true });
const overflow = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
log("mobile home scrollWidth vs clientWidth:", overflow);
if (overflow.sw > overflow.cw + 1) issues.push(`mobile horizontal overflow on home: ${overflow.sw} > ${overflow.cw}`);
await m.goto(link, { waitUntil: "networkidle" });
await m.waitForSelector(".pay-quote", { timeout: 40000 });
await m.waitForTimeout(500);
await m.screenshot({ path: path.join(outDir, "pay-mobile.png"), fullPage: true });
const overflow2 = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
log("mobile pay scrollWidth vs clientWidth:", overflow2);
if (overflow2.sw > overflow2.cw + 1) issues.push(`mobile horizontal overflow on pay: ${overflow2.sw} > ${overflow2.cw}`);

await browser.close();
log("\nISSUES:", issues.length ? issues : "none");
process.exit(issues.length ? 1 : 0);
