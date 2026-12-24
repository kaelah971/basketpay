// Adversarial / fail-closed tests for the BasketPay quote engine (PROTOCOL.md table).
// Every case must refuse cleanly or revert with the expected error. No funds move.
import fs from "node:fs";
import path from "node:path";
import { quotePayment, getCompositeDetail, probeZapIn, buildRoutes, compositeAbi, client, ADDR, ONE_SHARE, api } from "../lib/montra.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const PROD = process.env.BP_URL || "https://basketpay-kaelah-s-projects.vercel.app";
const ZERO = "0x0000000000000000000000000000000000000000";
const DEAD = "0x000000000000000000000000000000000000dEaD";
const MEGACAP = "0xc76051ec06d24f434d8cca2929c90af32fee3a66";
const NON_COMPOSITE = "0x063f7cc5339f92a5fd7baf3d22233044fda1f327"; // MONTRA token, not a composite

const results = [];
const runAt = new Date().toISOString();
const record = (name, expect, outcome, ok, detail) => {
  results.push({ name, expect, ok, outcome: String(outcome).slice(0, 300), detail: detail || null });
  console.log(`${ok ? "PASS" : "FAIL"} ${name} -> ${String(outcome).slice(0, 130)}`);
};
const errText = (e) => (e && e.message ? e.message : String(e)) + (e && e.rpc ? " | " + JSON.stringify(e.rpc).slice(0, 240) : "");

// 1. Zero shares
try { await quotePayment({ composite: MEGACAP, sharesWei: "0", to: DEAD }); record("zero shares", "refused", "NO ERROR (bad)", false); }
catch (e) { record("zero shares", "refused", errText(e), /positive/i.test(e.message || "")); }

// 2. Non-composite address
try { await quotePayment({ composite: NON_COMPOSITE, sharesWei: ONE_SHARE.toString(), to: DEAD }); record("non-composite address", "refused", "NO ERROR (bad)", false); }
catch (e) { record("non-composite address", "refused", errText(e), /404|not.*composite|Montra API/i.test(e.message || "")); }

// 3. Recipient = zero address (the API and the chain both refuse a real payment to zero)
try {
  const q = await quotePayment({ composite: MEGACAP, sharesWei: ONE_SHARE.toString(), to: ZERO });
  record("recipient zero address (engine)", "refused by zap (BadRecipient)", `unexpectedly returned spent=${q.spentHype}`, false);
} catch (e) { record("recipient zero address (engine)", "refused by zap", errText(e), true); }
try {
  const r = await fetch(`${PROD}/api/quote?composite=${MEGACAP}&shares=1&to=${ZERO}`);
  const j = await r.json();
  record("recipient zero address (HTTP API)", "HTTP 400", `HTTP ${r.status}: ${j.error || JSON.stringify(j).slice(0, 120)}`, r.status === 400);
} catch (e) { record("recipient zero address (HTTP API)", "HTTP 400", errText(e), false); }

// 4. Unpriced / in-kind-only composite from the live list
let reachable = null, unpriced = null;
try {
  const list = await api("/api/composites?limit=100&show=all");
  reachable = list.composites.filter((c) => c.value && c.value.usd != null && !c.inKindOnly && c.byMontra).map((c) => c.address);
  unpriced = list.composites.find((c) => !c.value || c.value.usd == null) || list.composites.find((c) => c.inKindOnly);
} catch (e) { record("load composite list", "list loaded", errText(e), false); }
if (unpriced) {
  try { await quotePayment({ composite: unpriced.address, sharesWei: ONE_SHARE.toString(), to: DEAD }); record(`unpriced/no-route composite (${unpriced.symbol})`, "refused cleanly", "NO ERROR (bad)", false); }
  catch (e) { record(`unpriced/no-route composite (${unpriced.symbol})`, "refused cleanly", errText(e), true); }
} else record("unpriced/no-route composite", "refused cleanly", "no unpriced composite in list to test", false);

// 5. Missing API leg for an on-chain asset
try {
  const d = await getCompositeDetail(MEGACAP);
  const broken = { ...d, recipe: d.recipe.slice(1) };
  await quotePayment({ composite: MEGACAP, sharesWei: ONE_SHARE.toString(), to: DEAD, detail: broken });
  record("missing API leg", "refused, no partial quote", "NO ERROR (bad)", false);
} catch (e) { record("missing API leg", "refused, no partial quote", errText(e), /No API leg/i.test(e.message || "")); }

// 6. Bound violation: send a maxSpend below the zap's own quote -> must revert Slipped
try {
  const d = await getCompositeDetail(MEGACAP);
  const assets = await client.readContract({ address: MEGACAP, abi: compositeAbi, functionName: "assets" });
  const legs = buildRoutes(assets, d.recipe);
  const routes = legs.map((l) => l.path);
  const shares = ONE_SHARE;
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const payer = "0x000000000000000000000000000000000000bEEF";
  const unbounded = assets.map(() => (1n << 256n) - 1n);
  const ASKED = 10n ** 27n;
  const spent = await probeZapIn({ composite: MEGACAP, shares, routes, maxSpend: unbounded, value: ASKED, to: DEAD, deadline, account: payer });
  // starve the first non-wrapped leg by one base unit
  const maxSpend = spent.map((s, i) => (assets[i].toLowerCase() === ADDR.wrapped.toLowerCase() ? s : s - 1n));
  const value = maxSpend.reduce((a, b) => a + b, 0n);
  try {
    await probeZapIn({ composite: MEGACAP, shares, routes, maxSpend, value, to: DEAD, deadline, account: payer });
    record("bound violation (maxSpend below quote)", "revert Slipped", "NO REVERT (bad)", false);
  } catch (e) {
    const t = errText(e);
    record("bound violation (maxSpend below quote)", "revert Slipped", t, /Slipped|0x[0-9a-f]+/i.test(t));
  }
} catch (e) { record("bound violation (maxSpend below quote)", "revert Slipped", errText(e), false); }

// 7. HTTP API invalid inputs
const httpCases = [
  ["HTTP zero shares", `/api/quote?composite=${MEGACAP}&shares=0`],
  ["HTTP bad composite", `/api/quote?composite=${NON_COMPOSITE}&shares=1`],
  ["HTTP bad shares", `/api/quote?composite=${MEGACAP}&shares=abc`],
];
for (const [name, p] of httpCases) {
  try {
    const r = await fetch(PROD + p);
    const j = await r.json();
    record(name, "HTTP 400", `HTTP ${r.status}: ${j.error || "?"}`, r.status === 400);
  } catch (e) { record(name, "HTTP 400", errText(e), false); }
}

const passed = results.filter((r) => r.ok).length;
const out = { runAt, prod: PROD, passed, total: results.length, allPassed: passed === results.length, results };
fs.mkdirSync(path.join(ROOT, "evidence", "receipts"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "evidence", "receipts", "adversarial.json"), JSON.stringify(out, null, 2));
console.log(`\n${passed}/${results.length} adversarial checks passed`);
process.exit(out.allPassed ? 0 : 1);
