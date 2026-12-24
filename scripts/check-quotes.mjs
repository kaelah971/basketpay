// Verify BasketPay's evidence from the receipts alone (default), or re-check live thresholds (--live).
//   node scripts/check-quotes.mjs            -> recompute everything from evidence/receipts
//   node scripts/check-quotes.mjs --live     -> also re-quote the 12 frozen cases against live Elysium state
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = path.resolve(import.meta.dirname, "..");
const LIVE = process.argv.includes("--live");
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
// Receipt hashes were taken over LF bytes; normalise CRLF so a Windows git checkout still verifies.
const shaBuf = (buf) => sha(buf.toString("utf8").replace(/\r\n/g, "\n"));
const fail = [];
const ok = (cond, msg) => { if (!cond) fail.push(msg); };

const frozen = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence", "frozen-cases.json"), "utf8"));
const summary = JSON.parse(fs.readFileSync(path.join(ROOT, "evidence", "receipts", "quotes-summary.json"), "utf8"));
const med = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

console.log("== Graded quote set (12 frozen cases) ==");
ok(summary.cases.length === 12, `expected 12 cases, got ${summary.cases.length}`);
let bounded = 0;
const costs100 = [], allCosts = [];
for (const c of summary.cases) {
  const file = path.join(ROOT, c.receipt);
  ok(fs.existsSync(file), `missing receipt ${c.receipt}`);
  if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file);
  ok(shaBuf(raw) === c.receiptSha256, `sha256 mismatch for ${c.receipt}`);
  const r = JSON.parse(raw.toString("utf8"));
  const q = r.quote;
  // recompute arithmetic from first principles
  const nav = q.legs.reduce((a, l) => a + (Number(l.amountHuman) * Number(l.priceUsd)), 0);
  const spendUsd = q.spentHype * q.hypeUsd;
  const bps = Math.round(((spendUsd - nav) / nav) * 10000);
  const legsSpent = q.legs.reduce((a, l) => a + BigInt(l.spent), 0n);
  const legsMax = q.legs.reduce((a, l) => a + BigInt(l.maxSpend), 0n);
  const boundedOk = q.announcedSpent.every((s, i) => BigInt(s) <= BigInt(q.legs[i].maxSpend))
    && q.legs.every((l) => BigInt(l.spent) <= BigInt(l.maxSpend))
    && legsSpent === BigInt(q.spentWei) && legsMax === BigInt(q.maxWei)
    && q.tx.to.toLowerCase() === "0x8d92c4691a737840c7555fc00fbbb84df5190490"
    && BigInt(q.tx.value) === legsMax;
  ok(Math.abs(nav - c.navUsd) < 0.01, `${c.caseId}: navUsd mismatch ${nav} vs ${c.navUsd}`);
  ok(Math.abs(bps - c.costBps) <= 1, `${c.caseId}: costBps mismatch ${bps} vs ${c.costBps}`);
  ok(boundedOk === c.boundedOk, `${c.caseId}: boundedOk mismatch`);
  if (boundedOk) bounded++;
  allCosts.push(c.costBps);
  if (c.invoiceUsd === 100) costs100.push(c.costBps);
  console.log(`${c.caseId.padEnd(13)} shares=${String(c.sharesHuman).padEnd(9)} spent=${c.spentHype.toFixed(6)} HYPE nav=$${c.navUsd.toFixed(2)} cost=${c.costBps} bps boundedOk=${boundedOk}`);
}
const m100 = med(costs100), w100 = Math.max(...costs100);
ok(bounded === 12, `C1 failed: ${bounded}/12 bounded simulations`);
ok(m100 === summary.aggregates.medianCostBpsAt100, `median mismatch ${m100} vs ${summary.aggregates.medianCostBpsAt100}`);
ok(w100 === summary.aggregates.worstCostBpsAt100, `worst mismatch ${w100} vs ${summary.aggregates.worstCostBpsAt100}`);
ok(m100 <= frozen.thresholds.C2_medianAt100_maxBps, `C2 median > threshold: ${m100}`);
ok(w100 <= frozen.thresholds.C2_worstAt100_maxBps, `C2 worst > threshold: ${w100}`);
console.log(`C1: ${bounded}/12 bounded simulations succeeded (need 12/12)`);
console.log(`C2: $100 median ${m100} bps, worst ${w100} bps (thresholds ${frozen.thresholds.C2_medianAt100_maxBps}/${frozen.thresholds.C2_worstAt100_maxBps}); all-size range ${Math.min(...allCosts)}..+${Math.max(...allCosts)} bps`);

// -------- sweep --------
const sweepFile = path.join(ROOT, "evidence", "receipts", "sweep-summary.json");
if (fs.existsSync(sweepFile)) {
  const s = JSON.parse(fs.readFileSync(sweepFile, "utf8"));
  console.log(`\n== Coverage sweep (C3) ==`);
  console.log(`priced=${s.totals.priced} zapReachable=${s.totals.zapReachable} attempted=${s.attempted} succeeded=${s.succeeded} failed=${s.failed} (${s.successPct}%)`);
  ok(s.succeeded === s.cases.filter((c) => c.ok).length, "sweep succeeded count mismatch");
  ok(s.C3_pass === (s.successPct >= frozen.thresholds.C3_sweep_success_minPct), "sweep C3 flag mismatch");
  const sweepDir = path.join(ROOT, "evidence", "receipts", "sweep");
  for (const c of s.cases) {
    const f = path.join(sweepDir, `${c.address.toLowerCase()}.json`);
    const e = path.join(sweepDir, `${c.address.toLowerCase()}.ERROR.json`);
    ok(c.ok ? fs.existsSync(f) : fs.existsSync(e), `sweep receipt missing for ${c.symbol}`);
  }
} else {
  console.log("\n(sweep-summary.json not found yet — C3 not checked)");
}

// -------- adversarial --------
const advFile = path.join(ROOT, "evidence", "receipts", "adversarial.json");
if (fs.existsSync(advFile)) {
  const a = JSON.parse(fs.readFileSync(advFile, "utf8"));
  console.log(`\n== Adversarial tests ==\n${a.passed}/${a.total} passed`);
  ok(a.passed === a.total && a.allPassed, `adversarial failures: ${a.total - a.passed}`);
  for (const r of a.results) console.log(`  ${r.ok ? "PASS" : "FAIL"} ${r.name}: ${String(r.outcome).slice(0, 90)}`);
} else console.log("\n(adversarial.json not found yet)");

// -------- forward re-check pass (supplementary) --------
const fwdFile = path.join(ROOT, "evidence", "receipts", "quotes-forward-summary.json");
if (fs.existsSync(fwdFile)) {
  const f = JSON.parse(fs.readFileSync(fwdFile, "utf8"));
  const a = f.aggregates;
  console.log(`\n== Forward pass (${f.runAt}, engine v2) ==`);
  let okF = 0;
  for (const c of f.cases) {
    if (!c.boundedOk) { ok( false, `forward case failed: ${c.caseId}`); continue; }
    const raw = fs.readFileSync(path.join(ROOT, c.receipt));
    ok(shaBuf(raw) === c.receiptSha256, `forward sha mismatch ${c.caseId}`);
    const q = JSON.parse(raw.toString("utf8")).quote;
    const nav = q.legs.reduce((s, l) => s + Number(l.amountHuman) * Number(l.priceUsd), 0);
    const bps = Math.round(((q.spentHype * q.hypeUsd - nav) / nav) * 10000);
    ok(Math.abs(bps - c.costBps) <= 1, `forward bps mismatch ${c.caseId}`);
    ok(q.announcedSpent.every((s, i) => BigInt(s) <= BigInt(q.legs[i].maxSpend)), `forward bound violation ${c.caseId}`);
    okF++;
    console.log(`  FWD ${c.caseId.padEnd(13)} cost=${c.costBps} bps boundedOk=${c.boundedOk}`);
  }
  console.log(`  forward: ${okF}/12 bounded; $100 median ${a.medianCostBpsAt100} bps, worst ${a.worstCostBpsAt100} bps; range ${a.costBpsRangeAll?.[0]}..+${a.costBpsRangeAll?.[1]} bps; C2 thresholds hold: ${a.C2_pass}`);
  ok(okF === 12, `forward pass bounded ${okF}/12`);
  ok(a.C2_pass === true, "forward pass C2 thresholds failed");
} else console.log("\n(quotes-forward-summary.json not found — forward pass not checked)");

// -------- historical gas --------
const gasFile = path.join(ROOT, "evidence", "receipts", "historical-gas.json");
if (fs.existsSync(gasFile)) {
  const g = JSON.parse(fs.readFileSync(gasFile, "utf8"));
  const buys = g.txs.filter((t) => t.kind === "buy");
  console.log(`\n== Historical gas (real zap transactions, not ours) ==`);
  for (const t of g.txs) {
    const fee = (t.gasUsed * t.effectiveGasPrice) / 1e18;
    const okRow = t.status === "0x1" && Math.abs(fee - t.feeHype) < 1e-8 && Math.abs(fee * g.hypeUsd - t.feeUsd) < 0.001;
    ok(okRow, `gas receipt mismatch ${t.txHash.slice(0, 10)}`);
    console.log(`  ${t.symbol.padEnd(8)} ${t.kind.padEnd(5)} gas=${t.gasUsed.toLocaleString("en-US")} fee=${t.feeHype} HYPE ($${t.feeUsd}) ${okRow ? "ok" : "MISMATCH"}`);
  }
  ok(buys.length === 2 && buys.some((b) => b.gasUsed === 429629) && buys.some((b) => b.gasUsed === 805296), "expected two single zapIn buys (429,629 and 805,296 gas)");
} else console.log("\n(historical-gas.json not found)");

// -------- ecosystem snapshot --------
const ecoFile = path.join(ROOT, "evidence", "receipts", "ecosystem-snapshot.json");
if (fs.existsSync(ecoFile)) {
  const e = JSON.parse(fs.readFileSync(ecoFile, "utf8"));
  const ql = Object.values(e.quotedLaunches.byQuote).flatMap((q) => q.tokens);
  const withVol = ql.filter((t) => (t.volume24hUsd || 0) > 0).length;
  console.log(`\n== Ecosystem snapshot (Montra API, ${e.fetchedAt}) ==`);
  console.log(`  composites listed ${e.composites.listed}, priced ${e.composites.priced}, withPool ${e.composites.withPool}, byMontraCount ${e.composites.byMontraCount}, uniqueHolders ${e.composites.totals.uniqueHolders}, heldUsd ${e.composites.totals.heldUsd.toFixed(2)}, byMontraHeldUsd ${e.composites.byMontraHeldUsd.toFixed(2)}`);
  console.log(`  quoted launches ${ql.length}, with any 24h volume ${withVol}, recommended composite quotes ${e.launchpadQuotes.compositesListed.filter((q) => q.recommended).length}`);
  ok(e.composites.listed === 53 && e.composites.priced === 52 && e.composites.byMontraCount === 4, "ecosystem composite counts changed");
  ok(ql.length === 9 && withVol === 0, "quoted launch counts changed");
  ok(Math.abs(e.composites.totals.heldUsd - 33568.43175976658) < 0.01 && Math.abs(e.composites.byMontraHeldUsd - 32863.29800649137) < 0.01, "ecosystem heldUsd mismatch");
  ok(e.launchpadQuotes.compositesListed.filter((q) => q.recommended).map((q) => q.symbol).sort().join(",") === "BEDROCK,COMPUTE,ELON,MEGACAP", "recommended composite quotes changed");
} else console.log("\n(ecosystem-snapshot.json not found)");

// -------- optional live re-check --------
if (LIVE) {
  console.log("\n== Live re-check of the 12 frozen cases (fresh quotes; numbers move) ==");
  const { quotePayment, getCompositeDetail } = await import("../lib/montra.js");
  let liveBounded = 0; const live100 = [];
  for (const comp of frozen.flagships) {
    for (const usd of frozen.invoiceUsd) {
      try {
        const detail = await getCompositeDetail(comp.address);
        const shareUsd = Number(detail.value?.usd);
        const sharesHuman = Math.floor((usd / shareUsd) * 1e6) / 1e6;
        const sharesWei = (BigInt(Math.round(sharesHuman * 1e6)) * 10n ** 12n).toString();
        const q = await quotePayment({ composite: comp.address, sharesWei, to: frozen.recipient, detail });
        const b = q.announcedSpent.every((s, i) => BigInt(s) <= BigInt(q.legs[i].maxSpend));
        if (b) liveBounded++;
        if (usd === 100) live100.push(q.executionCostBps);
        console.log(`LIVE ${comp.symbol}-${usd}: spent=${q.spentHype.toFixed(6)} HYPE cost=${q.executionCostBps} bps boundedOk=${b}`);
      } catch (e) { console.log(`LIVE ${comp.symbol}-${usd}: FAILED ${e.message}`); }
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  const lm = med(live100), lw = Math.max(...live100);
  console.log(`LIVE: ${liveBounded}/12 bounded; $100 median ${lm} bps, worst ${lw} bps`);
  ok(liveBounded === 12, `live re-check bounded ${liveBounded}/12`);
  ok(lm <= frozen.thresholds.C2_medianAt100_maxBps && lw <= frozen.thresholds.C2_worstAt100_maxBps, `live re-check cost outside thresholds (${lm}/${lw})`);
}

console.log("");
if (fail.length) { console.log(`VERIFY FAILED (${fail.length})`); for (const f of fail) console.log("  - " + f); process.exit(1); }
console.log("VERIFY OK — receipts reconcile, thresholds hold" + (LIVE ? " (including live re-check)" : ""));
