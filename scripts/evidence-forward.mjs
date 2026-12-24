// Forward re-check pass: same 12 frozen invoice cases, fresh time, engine v2.
// The graded receipts (engine v1, 18:18 UTC) stay untouched; this pass is supplementary.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { quotePayment, getCompositeDetail, RPC_URL } from "../lib/montra.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const frozen = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence", "frozen-cases.json"), "utf8"));
const outDir = path.join(ROOT, "evidence", "receipts", "forward");
fs.mkdirSync(outDir, { recursive: true });
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const runAt = new Date().toISOString();
const summary = { runAt, protocol: "PROTOCOL.md post-hoc forward pass", engine: "v2 (all bounds from zap spent quote)", cases: [], aggregates: {} };

for (const composite of frozen.flagships) {
  for (const usd of frozen.invoiceUsd) {
    const caseId = `${composite.symbol}-${usd}`;
    try {
      const detail = await getCompositeDetail(composite.address);
      const apiFingerprint = sha(JSON.stringify(detail));
      const shareValueUsd = Number(detail.value?.usd);
      const sharesHuman = Math.floor((usd / shareValueUsd) * 1e6) / 1e6;
      const sharesWei = (BigInt(Math.round(sharesHuman * 1e6)) * 10n ** 12n).toString();
      const t0 = Date.now();
      const q = await quotePayment({ composite: composite.address, sharesWei, to: frozen.recipient, detail });
      const latencyMs = Date.now() - t0;
      const boundedOk = q.announcedSpent.every((s, i) => BigInt(s) <= BigInt(q.legs[i].maxSpend)) && q.legs.every((l) => BigInt(l.spent) <= BigInt(l.maxSpend));
      const receipt = { caseId, runAt, apiFingerprint, frozen: { usd, shareValueUsdAtQuote: detail.value?.usd, sharesHuman }, boundedOk, quote: q };
      const rel = `evidence/receipts/forward/${caseId}.json`;
      fs.writeFileSync(path.join(ROOT, rel), JSON.stringify(receipt, null, 2));
      summary.cases.push({ caseId, symbol: composite.symbol, invoiceUsd: usd, sharesHuman, spentHype: Number(q.spentHype.toFixed(6)), navUsd: Number(q.navUsd.toFixed(4)), spendUsd: Number(q.spendUsd.toFixed(4)), costBps: q.executionCostBps, boundedOk, latencyMs, receipt: rel, receiptSha256: sha(fs.readFileSync(path.join(ROOT, rel))) });
      console.log(`FWD ${caseId.padEnd(13)} shares=${sharesHuman} spent=${q.spentHype.toFixed(6)} HYPE nav=$${q.navUsd.toFixed(2)} cost=${q.executionCostBps} bps boundedOk=${boundedOk} (${latencyMs}ms)`);
    } catch (e) {
      summary.cases.push({ caseId, symbol: composite.symbol, invoiceUsd: usd, boundedOk: false, error: String(e.message || e).slice(0, 300) });
      console.log(`FWD ${caseId}: FAILED ${e.message}`);
    }
    await sleep(300);
  }
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const ok = summary.cases.filter((c) => c.boundedOk);
const c100 = ok.filter((c) => c.invoiceUsd === 100).map((c) => c.costBps);
const all = ok.map((c) => c.costBps);
summary.aggregates = {
  cases: summary.cases.length, boundedSuccess: ok.length,
  costAt100ByFlagship: Object.fromEntries(ok.filter((c) => c.invoiceUsd === 100).map((c) => [c.symbol, c.costBps])),
  medianCostBpsAt100: med(c100), worstCostBpsAt100: c100.length ? Math.max(...c100) : null,
  costBpsRangeAll: all.length ? [Math.min(...all), Math.max(...all)] : null,
  C2_pass: c100.length === 4 && med(c100) <= frozen.thresholds.C2_medianAt100_maxBps && Math.max(...c100) <= frozen.thresholds.C2_worstAt100_maxBps,
};
fs.writeFileSync(path.join(ROOT, "evidence", "receipts", "quotes-forward-summary.json"), JSON.stringify(summary, null, 2));
console.log("FWD AGG", JSON.stringify(summary.aggregates));
