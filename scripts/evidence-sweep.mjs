// Coverage sweep (PROTOCOL.md C3): quote a $100 payment in every priced, zap-reachable composite.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { quotePayment, getCompositeDetail, api, RPC_URL } from "../lib/montra.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "evidence", "receipts", "sweep");
fs.mkdirSync(outDir, { recursive: true });
const deadlineUsd = 100;
const recipient = "0x000000000000000000000000000000000000dEaD";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

const runAt = new Date().toISOString();
const list = await api("/api/composites?limit=100&show=all");
const priced = list.composites.filter((c) => c.value && Number(c.value.usd) > 0);
const reachable = priced.filter((c) => !c.inKindOnly);
const skippedInKind = priced.filter((c) => c.inKindOnly);

const summary = {
  runAt, protocol: "PROTOCOL.md C3", invoiceUsd: deadlineUsd, recipient,
  totals: { listed: list.composites.length, priced: priced.length, zapReachable: reachable.length, inKindOnly: skippedInKind.length },
  attempted: 0, succeeded: 0, failed: 0, cases: [], inKindOnlyList: skippedInKind.map((c) => ({ symbol: c.symbol, address: c.address, valueUsd: c.value?.usd ?? null })),
};

for (const c of reachable) {
  const started = Date.now();
  try {
    const detail = await getCompositeDetail(c.address);
    const shareUsd = Number(detail.value?.usd);
    if (!shareUsd || shareUsd <= 0) throw new Error("no USD value");
    const sharesHuman = Math.floor((deadlineUsd / shareUsd) * 1e6) / 1e6;
    if (sharesHuman <= 0) throw new Error("share value too high for a $100 invoice");
    const sharesWei = (BigInt(Math.round(sharesHuman * 1e6)) * 10n ** 12n).toString();
    const q = await quotePayment({ composite: c.address, sharesWei, to: recipient, detail });
    const ok = q.announcedSpent.every((s, i) => BigInt(s) <= BigInt(q.legs[i].maxSpend)) && BigInt(q.spentWei) <= BigInt(q.maxWei);
    const row = {
      symbol: c.symbol, address: c.address, byMontra: !!c.byMontra, priceUsd: Number(c.pool?.price ?? 0) || null,
      sharesHuman, spentHype: Number(q.spentHype.toFixed(6)), maxHype: Number(q.maxHype.toFixed(6)),
      navUsd: Number(q.navUsd.toFixed(4)), spendUsd: Number(q.spendUsd.toFixed(4)), costBps: q.executionCostBps,
      boundedOk: ok, legs: q.legs.length, latencyMs: Date.now() - started,
    };
    summary.attempted += 1;
    if (ok) summary.succeeded += 1; else summary.failed += 1;
    summary.cases.push({ ...row, ok });
    fs.writeFileSync(path.join(outDir, `${c.address.toLowerCase()}.json`), JSON.stringify({ runAt, detailFingerprint: sha(JSON.stringify(detail)), quote: q }, null, 2));
    console.log(`${ok ? "OK  " : "FAIL"} ${c.symbol.padEnd(12)} $100 -> ${row.spentHype} HYPE, cost ${row.costBps} bps, legs ${q.legs.length} (${row.latencyMs}ms)`);
  } catch (e) {
    summary.attempted += 1; summary.failed += 1;
    summary.cases.push({ symbol: c.symbol, address: c.address, ok: false, error: String(e.message || e).slice(0, 300), latencyMs: Date.now() - started });
    fs.writeFileSync(path.join(outDir, `${c.address.toLowerCase()}.ERROR.json`), JSON.stringify({ runAt, symbol: c.symbol, address: c.address, error: String(e.message || e), rpc: e.rpc || null }, null, 2));
    console.log(`FAIL ${String(c.symbol).padEnd(12)} ${String(e.message || e).slice(0, 120)}`);
  }
  await sleep(250);
}

summary.successPct = summary.attempted ? Math.round((summary.succeeded / summary.attempted) * 1000) / 10 : 0;
summary.C3_pass = summary.attempted > 0 && summary.successPct >= 80;
const costs = summary.cases.filter((c) => c.ok && c.costBps != null).map((c) => c.costBps).sort((a, b) => a - b);
summary.costBps = costs.length ? { min: costs[0], median: costs[Math.floor(costs.length / 2)], max: costs[costs.length - 1] } : null;
fs.writeFileSync(path.join(ROOT, "evidence", "receipts", "sweep-summary.json"), JSON.stringify(summary, null, 2));
console.log("\nSWEEP", JSON.stringify({ totals: summary.totals, attempted: summary.attempted, succeeded: summary.succeeded, failed: summary.failed, successPct: summary.successPct, C3_pass: summary.C3_pass, costBps: summary.costBps }, null, 2));
