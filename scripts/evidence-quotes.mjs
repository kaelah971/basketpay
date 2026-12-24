// Graded quote run for BasketPay protocol v1.
// Reads the frozen cases, quotes each against live Elysium state, writes receipts + summary.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { quotePayment, getCompositeDetail, RPC_URL, API_BASE } from "../lib/montra.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const frozen = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence", "frozen-cases.json"), "utf8"));
const receiptsDir = path.join(ROOT, "evidence", "receipts", "quotes");
fs.mkdirSync(receiptsDir, { recursive: true });

const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function blockNumber() {
  const res = await fetch(RPC_URL, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
  });
  const j = await res.json();
  return Number(BigInt(j.result));
}

const runAt = new Date().toISOString();
const runId = runAt.replace(/[:.]/g, "-");
const summary = { runId, runAt, protocol: "PROTOCOL.md v1", frozenSet: "evidence/frozen-cases.json", source: { rpc: RPC_URL, api: API_BASE }, cases: [], aggregates: {} };

for (const composite of frozen.flagships) {
  for (const usd of frozen.invoiceUsd) {
    const caseId = `${composite.symbol}-${usd}`;
    const started = Date.now();
    try {
      const detail = await getCompositeDetail(composite.address);
      const apiFingerprint = sha(JSON.stringify(detail));
      const shareValueUsd = Number(detail.value?.usd);
      if (!shareValueUsd || shareValueUsd <= 0) throw new Error("composite has no USD value from API");
      const sharesHuman = Math.floor((usd / shareValueUsd) * 1e6) / 1e6;
      const sharesWei = (BigInt(Math.round(sharesHuman * 1e6)) * 10n ** 12n).toString();
      const block = await blockNumber();
      const t0 = Date.now();
      const quote = await quotePayment({ composite: composite.address, sharesWei, to: frozen.recipient, detail });
      const latencyMs = Date.now() - t0;

      const sum = (a) => a.reduce((x, y) => x + y, 0n);
      const legsSpentSum = sum(quote.legs.map((l) => BigInt(l.spent)));
      const legsMaxSum = sum(quote.legs.map((l) => BigInt(l.maxSpend)));
      const boundedOk =
        quote.tx.to.toLowerCase() === "0x8d92c4691a737840c7555fc00fbbb84df5190490" &&
        legsSpentSum === BigInt(quote.spentWei) &&
        legsMaxSum === BigInt(quote.maxWei) &&
        quote.announcedSpent.every((s, i) => BigInt(s) <= BigInt(quote.legs[i].maxSpend)) &&
        quote.legs.every((l) => BigInt(l.spent) <= BigInt(l.maxSpend));

      const receipt = {
        caseId, runId, runAt, blockNumber: block, apiFingerprint, latencyMs,
        frozen: { usd, recipient: frozen.recipient, shareValueUsdAtQuote: detail.value?.usd, sharesHuman, sharesWei },
        boundedOk, quote,
      };
      const fileRel = `evidence/receipts/quotes/${caseId}.json`;
      fs.writeFileSync(path.join(ROOT, fileRel), JSON.stringify(receipt, null, 2));
      const fileSha = sha(fs.readFileSync(path.join(ROOT, fileRel)));

      summary.cases.push({
        caseId, symbol: composite.symbol, invoiceUsd: usd, sharesHuman, sharesWei,
        shareValueUsd: Number(detail.value?.usd?.toFixed(4)),
        hypeUsd: quote.hypeUsd, spentHype: Number(quote.spentHype.toFixed(6)), maxHype: Number(quote.maxHype.toFixed(6)),
        navUsd: Number(quote.navUsd.toFixed(4)), spendUsd: Number(quote.spendUsd.toFixed(4)),
        costBps: quote.executionCostBps, boundedOk, latencyMs, gasEstimate: quote.gasEstimate,
        receipt: fileRel, receiptSha256: fileSha,
      });
      console.log(`${caseId}: shares=${sharesHuman} spent=${quote.spentHype.toFixed(6)} HYPE ($${quote.spendUsd.toFixed(2)}) nav=$${quote.navUsd.toFixed(2)} cost=${quote.executionCostBps} bps boundedOk=${boundedOk} ${latencyMs}ms`);
    } catch (e) {
      const receipt = { caseId, runId, runAt, error: e.message, rpc: e.rpc || null };
      const fileRel = `evidence/receipts/quotes/${caseId}.ERROR.json`;
      fs.writeFileSync(path.join(ROOT, fileRel), JSON.stringify(receipt, null, 2));
      summary.cases.push({ caseId, symbol: composite.symbol, invoiceUsd: usd, error: e.message, boundedOk: false, receipt: fileRel });
      console.error(`${caseId}: FAILED ${e.message}`);
    }
    await sleep(300);
  }
}

const med = (arr) => {
  const a = [...arr].sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
const ok = summary.cases.filter((c) => c.boundedOk);
const at100 = ok.filter((c) => c.invoiceUsd === 100);
const costs100 = at100.map((c) => c.costBps);
const allCosts = ok.map((c) => c.costBps);
const lat = ok.map((c) => c.latencyMs);
summary.aggregates = {
  cases: summary.cases.length,
  boundedSuccess: ok.length,
  boundedSuccessRequired: "12/12",
  C1_pass: ok.length === 12 && summary.cases.length === 12,
  costAt100ByFlagship: Object.fromEntries(at100.map((c) => [c.symbol, c.costBps])),
  medianCostBpsAt100: med(costs100),
  worstCostBpsAt100: costs100.length ? Math.max(...costs100) : null,
  C2_pass: at100.length === 4 && med(costs100) <= 50 && Math.max(...costs100) <= 150,
  costBpsRangeAll: allCosts.length ? [Math.min(...allCosts), Math.max(...allCosts)] : null,
  medianCostBpsAll: med(allCosts),
  costBySize: Object.fromEntries(frozen.invoiceUsd.map((u) => [u, summary.cases.filter((c) => c.invoiceUsd === u).map((c) => ({ symbol: c.symbol, costBps: c.costBps, boundedOk: c.boundedOk }))])),
  latencyMs: { median: med(lat), max: lat.length ? Math.max(...lat) : null },
};
fs.writeFileSync(path.join(ROOT, "evidence", "receipts", "quotes-summary.json"), JSON.stringify(summary, null, 2));
console.log("\nAGGREGATES", JSON.stringify(summary.aggregates, null, 2));
