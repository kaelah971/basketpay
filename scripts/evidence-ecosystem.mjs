// Demand / ecosystem snapshot from Montra's own public API (no keys), saved as a receipt.
import fs from "node:fs";
import path from "node:path";
import { api } from "../lib/montra.js";

const ROOT = path.resolve(import.meta.dirname, "..");
const fetchedAt = new Date().toISOString();
const list = await api("/api/composites?limit=100&show=all");
const quotes = await api("/api/quotes?limit=100");
const cs = list.composites;
const byMontra = cs.filter((c) => c.byMontra);
const priced = cs.filter((c) => c.value && c.value.usd != null);
const withPool = cs.filter((c) => c.pool);
const sum = (a) => a.reduce((x, y) => x + Number(y || 0), 0);
const compAddrs = new Set(cs.map((c) => c.address.toLowerCase()));
const compositeQuotes = (quotes.quotes || []).filter((q) => compAddrs.has(String(q.address).toLowerCase()));

const quotedLaunches = {};
for (const c of byMontra) {
  const t = await api(`/api/tokens?quote=${c.address}&limit=100`);
  quotedLaunches[c.symbol] = {
    address: c.address,
    count: t.total,
    tokens: (t.tokens || []).map((x) => ({ symbol: x.symbol, name: x.name, launchedAt: x.launchedAt, holders: x.holders, volume24hUsd: x.volume24hUsd ?? 0 })),
  };
}
const allQuoted = Object.values(quotedLaunches).flatMap((x) => x.tokens);

const out = {
  fetchedAt,
  source: "https://api.montramarkets.xyz",
  composites: {
    listed: cs.length, priced: priced.length, withPool: withPool.length,
    byMontraCount: byMontra.length,
    totals: { heldUsd: sum(cs.map((c) => c.heldUsd)), uniqueHolders: list.totals?.holders ?? null },
    byMontraHeldUsd: sum(byMontra.map((c) => c.heldUsd)),
    top: [...cs].sort((a, b) => (b.heldUsd || 0) - (a.heldUsd || 0)).slice(0, 6).map((c) => ({ symbol: c.symbol, heldUsd: c.heldUsd, holders: c.holders, premiumBps: c.pool?.premiumBps ?? null, depthHype: c.pool?.depthHype ? Number(c.pool.depthHype) / 1e18 : null })),
  },
  launchpadQuotes: {
    totalListed: quotes.total ?? (quotes.quotes || []).length,
    compositesListed: compositeQuotes.map((q) => ({ symbol: q.symbol, address: q.address, recommended: q.recommended, enabled: q.enabled, trusted: q.trusted, usd: q.usd, notes: q.notes })),
  },
  quotedLaunches: {
    total: allQuoted.length,
    withAny24hVolume: allQuoted.filter((t) => t.volume24hUsd > 0).length,
    withHolders: allQuoted.filter((t) => t.holders > 0).length,
    byQuote: quotedLaunches,
  },
};
fs.mkdirSync(path.join(ROOT, "evidence", "receipts"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "evidence", "receipts", "ecosystem-snapshot.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ composites: out.composites, launchpadQuotes: out.launchpadQuotes.compositesListed, quotedLaunches: { total: out.quotedLaunches.total, withAny24hVolume: out.quotedLaunches.withAny24hVolume, withHolders: out.quotedLaunches.withHolders } }, null, 2));
