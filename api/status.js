// GET /api/status?composite=0x...&to=0x...&sharesWei=...&since=<unixMs>
// Stateless on-chain payment verification: checks Elysium ERC-20 Transfer logs
// for an exact transfer/mint of `sharesWei` of `composite` to `to` after `since`.
import { RPC_URL, isAddress } from "../lib/montra.js";

const ZERO = "0x0000000000000000000000000000000000000000";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

async function rpc(method, params) {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Object.assign(new Error(`Elysium RPC HTTP ${res.status}`), { upstream: true, status: res.status });
  const json = await res.json();
  if (json.error) throw Object.assign(new Error(json.error.message || "RPC error"), { upstream: true });
  return json.result;
}

function padTopicAddress(addr) {
  return "0x" + addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}

function unpadTopicAddress(topic) {
  if (!topic || topic.length < 66) return ZERO;
  return "0x" + topic.slice(26).toLowerCase();
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "GET") { res.status(405).json({ error: "GET only" }); return; }

  try {
    const url = new URL(req.url, "http://local");
    const composite = (url.searchParams.get("composite") || "").toLowerCase();
    const to = (url.searchParams.get("to") || "").toLowerCase();
    const sharesWeiStr = (url.searchParams.get("sharesWei") || "").trim();
    const sinceRaw = url.searchParams.get("since");

    if (!isAddress(composite) || composite === ZERO) throw new Error("Invalid composite address");
    if (!isAddress(to) || to === ZERO) throw new Error("Invalid recipient address");
    if (!/^\d+$/.test(sharesWeiStr)) throw new Error("Invalid sharesWei");
    const expectedShares = BigInt(sharesWeiStr);
    if (expectedShares <= 0n || expectedShares > 10n ** 36n) throw new Error("sharesWei out of range");

    const sinceMs = sinceRaw && /^\d+$/.test(sinceRaw) ? Number(sinceRaw) : null;
    const sinceSec = sinceMs ? Math.floor(sinceMs / 1000) : null;

    const latestBlock = await rpc("eth_getBlockByNumber", ["latest", false]);
    const latestNum = parseInt(latestBlock.number, 16);
    const latestTs = parseInt(latestBlock.timestamp, 16);

    // Elysium produces ~7.7 blocks/sec (~0.13s/block). Use conservative 0.10s/block lower bound + 5,000-block safety margin.
    let blocksBack = 2_000_000;
    if (sinceSec != null) {
      const ageSec = Math.max(0, latestTs - sinceSec + 180);
      blocksBack = Math.min(8_000_000, Math.max(5000, Math.ceil(ageSec / 0.1) + 5000));
    }
    const fromBlockNum = Math.max(0, latestNum - blocksBack);

    const logs = await rpc("eth_getLogs", [{
      address: composite,
      topics: [TRANSFER_TOPIC, null, padTopicAddress(to)],
      fromBlock: "0x" + fromBlockNum.toString(16),
      toBlock: "latest",
    }]);

    // Match exact share transfer/mint, checking timestamp >= sinceSec - 60s grace window.
    const candidates = (logs || []).filter((l) => {
      try { return BigInt(l.data) === expectedShares; } catch { return false; }
    });

    for (const log of candidates) {
      const blk = await rpc("eth_getBlockByNumber", [log.blockNumber, false]);
      const blockTs = blk && blk.timestamp ? parseInt(blk.timestamp, 16) : null;
      if (sinceSec != null && blockTs != null && blockTs < sinceSec - 60) continue;

      const from = unpadTopicAddress(log.topics && log.topics[1]);
      res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
      res.status(200).json({
        paid: true,
        txHash: log.transactionHash,
        blockNumber: parseInt(log.blockNumber, 16),
        paidAt: blockTs != null ? blockTs * 1000 : null,
        from,
        method: from === ZERO ? "zap" : "transfer",
        checkedBlock: latestNum,
      });
      return;
    }

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ paid: false, checkedBlock: latestNum, scannedFromBlock: fromBlockNum });
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    const status = e && e.upstream ? (e.status === 429 ? 503 : 502) : 400;
    res.setHeader("Cache-Control", "no-store");
    res.status(status).json({ error: msg });
  }
}
