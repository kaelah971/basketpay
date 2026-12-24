// Shared Montra Composites quote engine (Node 18+ / viem).
// Used by the Vercel function (api/quote.js), the CLI evidence scripts and tests.
import { createPublicClient, http, parseAbi, decodeAbiParameters, encodeFunctionData } from "viem";

export const CHAIN_ID = 99901;
export const RPC_URL = process.env.ELYSIUM_RPC || "https://rpc.elysium.kinetiq.xyz";
export const API_BASE = process.env.MONTRA_API || "https://api.montramarkets.xyz";

// Addresses from the contracts' own registry documentation (composites.montramarkets.xyz/docs/addresses).
export const ADDR = {
  registry: "0xF1E2FA75422F889e565F3142bdbf60B28dce2aa7",
  factory: "0x8263E6DA770ee872c48A57E934Fc633f519205ab",
  implementation: "0x8a9a58A362e829E5fb4c2f6e206ae86093AcA5d5",
  zap: "0x8D92c4691A737840C7555Fc00FbbB84df5190490",
  wrapped: "0xbA876237B0F021A6c6D852d6c26E107997cC5E81",
  poolManager: "0xE2e105d3F7209A9DA11f83cCf3E7398a753823F1",
  multicall3: "0xcA11bde05977b3631167028862bE2a173976CA11",
};

// The four composites Montra made and lists first on the launchpad as recommended quote assets.
// (Verified live in research: api.montramarkets.xyz/api/quotes lists ELON, BEDROCK, COMPUTE, MEGACAP as recommended.)
export const FLAGSHIPS = [
  { symbol: "MEGACAP", name: "Megacap", blurb: "US megacap tech basket", address: "0xc76051ec06d24f434d8cca2929c90af32fee3a66" },
  { symbol: "COMPUTE", name: "Compute", blurb: "AI & compute basket", address: "0x78dcc3cd151357faf207bdc126bef46ef5d01df1" },
  { symbol: "BEDROCK", name: "Bedrock", blurb: "HYPE / KNTQ / MONTRA basket", address: "0x78688be7f30a2c57614ea3ac62ad48bcc8c69806" },
  { symbol: "ELON", name: "Elon", blurb: "SpaceX + Tesla basket", address: "0x6b248cc3b33f9ca98bfe64fa2f46e18379c0caa4" },
];

export const factoryAbi = parseAbi([
  "function isComposite(address composite) view returns (bool)",
  "function indexOf(address composite) view returns (uint256)",
  "function count() view returns (uint256)",
  "function wrapped() view returns (address)",
  "function implementation() view returns (address)",
]);

export const compositeAbi = parseAbi([
  "function assets() view returns (address[])",
  "function claimMask() view returns (uint256)",
  "function previewMint(uint256 shares) view returns (uint256[])",
  "function previewRedeem(uint256 shares) view returns (uint256[])",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
  "function name() view returns (string)",
  "function balanceOf(address) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
]);

export const erc20Abi = parseAbi([
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
]);

// CompositeZapV3.zapIn — structs copied from composites.montramarkets.xyz/docs/integrate
export const zapAbi = parseAbi([
  "struct PoolKey { address currency0; address currency1; uint24 fee; int24 tickSpacing; address hooks; }",
  "struct Buy { address composite; uint256 shares; PoolKey[][] routes; uint256[] maxSpend; address to; uint256 deadline; }",
  "function zapIn(Buy b) payable returns (uint256[] spent)",
]);

export const ONE_SHARE = 10n ** 18n;
const ASKED = 10n ** 27n; // the site's own pricing probe value

export const client = createPublicClient({
  chain: { id: CHAIN_ID, name: "Elysium", nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 }, rpcUrls: { default: { http: [RPC_URL] } } },
  transport: http(RPC_URL, { timeout: 20000 }),
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rpc(method, params, tries = 3) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(RPC_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = Object.assign(new Error(`Elysium RPC HTTP ${res.status}`), { upstream: true, status: res.status });
        await sleep(1000 * (i + 1));
        continue;
      }
      if (!res.ok) {
        const err = new Error(`Elysium RPC HTTP ${res.status}`);
        err.upstream = true;
        err.status = res.status;
        throw err;
      }
      const json = await res.json();
      if (json.error) {
        const err = new Error(json.error.message || "rpc error");
        err.rpc = json.error;
        throw err;
      }
      return json.result;
    } catch (e) {
      lastErr = e;
      if (e && e.rpc) throw e; // deterministic RPC error (revert etc.)
      if (e && !e.upstream) e.upstream = true;
      await sleep(400 * (i + 1));
    }
  }
  throw lastErr;
}

export async function api(path, tries = 2) {
  let lastErr;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(API_BASE + path, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = Object.assign(new Error(`Montra API ${res.status} on ${path}`), { upstream: true, status: res.status });
        await sleep(500 * (i + 1));
        continue;
      }
      if (!res.ok) {
        const err = new Error(`Montra API ${res.status} on ${path}`);
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } catch (e) {
      lastErr = e;
      if (e && e.status && e.status < 500 && e.status !== 429) throw e;
      if (e && !e.upstream) e.upstream = true;
      await sleep(400 * (i + 1));
    }
  }
  throw lastErr;
}

export async function getCompositeDetail(address) {
  return api(`/api/composites/${address.toLowerCase()}`);
}

export function isAddress(a) { return typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a); }

function over(amount, bps) { return (amount * (10000n + BigInt(bps)) + 9999n) / 10000n; }

function poolKeyFromHop(h) {
  return {
    currency0: h.currency0,
    currency1: h.currency1,
    fee: Number(h.fee),
    tickSpacing: Number(h.tickSpacing),
    hooks: h.hooks,
  };
}

// Build the zapIn path for every asset, in assets() order, from the API's on-chain route hints.
export function buildRoutes(assets, recipe) {
  const byPos = new Map((recipe || []).map((l) => [Number(l.position), l]));
  return assets.map((asset, i) => {
    const leg = byPos.get(i) || (recipe || []).find((l) => l.address.toLowerCase() === asset.toLowerCase());
    if (!leg) throw new Error(`No API leg for asset ${asset}`);
    if (asset.toLowerCase() === ADDR.wrapped.toLowerCase()) return { asset, path: [], leg };
    const hops = leg.route && leg.route.hops;
    if (!hops || hops.length === 0) throw new Error(`No zap route for ${leg.symbol || asset}`);
    return { asset, path: hops.map(poolKeyFromHop), leg };
  });
}

async function askZapIn({ composite, shares, routes, maxSpend, value, to, deadline, account }) {
  const data = encodeFunctionDataLocal("zapIn", [{ composite, shares, routes, maxSpend, to, deadline }]);
  const result = await rpc("eth_call", [
    { from: account, to: ADDR.zap, value: "0x" + value.toString(16), data },
    "latest",
    { [account]: { balance: "0x" + (value * 2n).toString(16) } },
  ]);
  return decodeAbiParameters([{ type: "uint256[]" }], result)[0];
}

export function encodeFunctionDataLocal(fn, args) {
  return encodeFunctionData({ abi: zapAbi, functionName: fn, args });
}

/** Low-level probe used by the adversarial tests: simulates a zapIn with caller-chosen bounds. */
export async function probeZapIn({ composite, shares, routes, maxSpend, value, to, deadline, account }) {
  return askZapIn({ composite, shares, routes, maxSpend, value, to, deadline, account });
}

/** Exports for tests: convert USD to shares and read base facts. */
export { over };

/**
 * Quote a zapIn payment: how much HYPE a payer must send for `to` to receive exactly `sharesWei` of `composite`.
 * Simulated against live Elysium state (eth_call with a balance override for the simulated payer).
 */
export async function quotePayment({ composite, sharesWei, to, detail }) {
  const compositeAddr = composite.toLowerCase();
  if (!isAddress(compositeAddr)) throw new Error("bad composite address");
  if (to && !isAddress(to)) throw new Error("bad recipient address");
  const shares = BigInt(sharesWei);
  if (shares <= 0n) throw new Error("shares must be positive");
  const recipient = to || "0x000000000000000000000000000000000000bEEF";

  const d = detail || (await getCompositeDetail(compositeAddr));
  if (d.address.toLowerCase() !== compositeAddr) throw new Error("API returned a different composite");

  const [assets, isComp, claimMask] = await Promise.all([
    client.readContract({ address: compositeAddr, abi: compositeAbi, functionName: "assets" }),
    client.readContract({ address: ADDR.factory, abi: factoryAbi, functionName: "isComposite", args: [compositeAddr] }),
    client.readContract({ address: compositeAddr, abi: compositeAbi, functionName: "claimMask" }),
  ]);
  if (!isComp) throw new Error("Factory does not vouch for this composite");

  const legs = buildRoutes(assets, d.recipe);
  const routes = legs.map((l) => l.path);

  // What a mint pulls right now (base units per leg).
  const amountsIn = await client.readContract({ address: compositeAddr, abi: compositeAbi, functionName: "previewMint", args: [shares] });

  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const payer = "0x000000000000000000000000000000000000bEEF";
  const unbounded = assets.map(() => (1n << 256n) - 1n);

  // 1) The zap's own answer, unbounded, lent balance (docs/integrate).
  const spent = await askZapIn({
    composite: compositeAddr, shares, routes, maxSpend: unbounded, value: ASKED,
    to: recipient, deadline, account: payer,
  });

  // 2) Bounds from the zap's own quote: wrapped HYPE + 0.5% (1:1 wrap, may still differ from previewMint when a
  // claim leg's harvest lands before the mint reads), every swapped leg + 1% (the site's own margin).
  // Post-hoc fix (24 Dec 2026, after the sweep): using previewMint for the wrapped leg under-bounded composites
  // with reward legs, because previewMint alone leaves out rewards a mint harvests first.
  const maxSpend = assets.map((a, i) =>
    a.toLowerCase() === ADDR.wrapped.toLowerCase() ? over(spent[i], 50) : over(spent[i], 100)
  );
  const maxValue = maxSpend.reduce((a, b) => a + b, 0n);

  // 3) Re-simulate the exact call a wallet will send (bounds + deadline).
  const confirmed = await askZapIn({
    composite: compositeAddr, shares, routes, maxSpend, value: maxValue,
    to: recipient, deadline, account: payer,
  });

  // 4) The exact transaction payload the browser wallet sends.
  const buy = { composite: compositeAddr, shares, routes, maxSpend, to: recipient, deadline };
  const txData = encodeFunctionDataLocal("zapIn", [buy]);
  let gasEstimate = null;
  try {
    const g = await rpc("eth_estimateGas", [
      { from: payer, to: ADDR.zap, value: "0x" + maxValue.toString(16), data: txData },
      { [payer]: { balance: "0x" + (maxValue * 2n).toString(16) } },
    ]);
    gasEstimate = Number(BigInt(g));
  } catch { /* estimation is optional; the app asks the wallet to estimate */ }

  const legRows = legs.map((l, i) => {
    const dec = Number(l.leg.decimals ?? 18);
    const sym = l.leg.symbol || "?";
    const amountHuman = Number(amountsIn[i]) / 10 ** dec;
    const priceUsd = l.leg.usd == null ? null : Number(l.leg.usd);
    return {
      symbol: sym,
      address: l.asset,
      decimals: dec,
      amountsIn: amountsIn[i].toString(),
      amountHuman,
      spent: spent[i].toString(),
      spentHype: Number(spent[i]) / 1e18,
      maxSpend: maxSpend[i].toString(),
      maxSpendHype: Number(maxSpend[i]) / 1e18,
      priceUsd,
      valueUsd: priceUsd == null ? null : amountHuman * priceUsd,
      hops: l.path.length,
    };
  });

  const totalSpentWei = spent.reduce((a, b) => a + b, 0n);
  const totalMaxWei = maxSpend.reduce((a, b) => a + b, 0n);
  const spentHype = Number(totalSpentWei) / 1e18;
  const maxHype = Number(totalMaxWei) / 1e18;
  const hypeUsd = Number(d.hypeUsd ?? 0);
  const navUsd = legRows.reduce((a, r) => a + (r.valueUsd ?? 0), 0);
  const spendUsd = spentHype * hypeUsd;
  const shareValueUsd = Number(d.value?.usd ?? 0);

  return {
    composite: { address: compositeAddr, symbol: d.symbol, name: d.name, byMontra: d.byMontra, shareValueUsd },
    sharesWei: shares.toString(),
    sharesHuman: Number(shares) / 1e18,
    recipient,
    assets: assets.map((a) => a.toLowerCase()),
    legs: legRows,
    spentWei: totalSpentWei.toString(),
    maxWei: totalMaxWei.toString(),
    spentHype,
    maxHype,
    hypeUsd,
    navUsd,
    spendUsd,
    executionCostUsd: spendUsd - navUsd,
    executionCostBps: navUsd > 0 ? Math.round(((spendUsd - navUsd) / navUsd) * 10000) : null,
    trusted: d.value?.trusted ?? null,
    claimMask: claimMask.toString(),
    deadline: Number(deadline),
    quotedAt: Date.now(),
    tx: { to: ADDR.zap, value: maxValue.toString(), data: txData, chainId: CHAIN_ID },
    gasEstimate,
    asOfBlock: d.asOfBlock ?? null,
    announcedSpent: confirmed.map((x) => x.toString()),
    apiValueAt: d.value?.at ?? null,
    poolPremiumBps: d.pool?.premiumBps ?? null,
    poolDepthHype: d.pool?.depthHype ? Number(d.pool.depthHype) / 1e18 : null,
    source: { api: API_BASE, rpc: RPC_URL, factory: ADDR.factory, zap: ADDR.zap },
  };
}

/** Convert a USD amount to a whole-share amount (wei), using the composite's current USD value per share. */
export async function usdToSharesWei(composite, usd, detail) {
  const d = detail || (await getCompositeDetail(composite));
  const shareUsd = Number(d.value?.usd);
  if (!shareUsd || shareUsd <= 0) throw new Error("Composite has no trusted USD value");
  const whole = Number(usd) / shareUsd;
  // round down to 6 decimal places of a share (1e12 share-wei)
  const wei = BigInt(Math.floor(whole * 1e6)) * 10n ** 12n;
  return { sharesWei: wei, shareUsdAtQuote: shareUsd, at: d.value?.at ?? null };
}

export function humanShares(wei) {
  const n = Number(wei) / 1e18;
  return n.toLocaleString("en-US", { maximumFractionDigits: 6 });
}
