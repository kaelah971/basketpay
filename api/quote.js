// GET /api/quote?composite=0x...&shares=<whole shares>&to=<recipient or omitted>
// Quotes a BasketPay payment against live Elysium state (eth_call simulations, no keys, no funds move).
import { parseUnits } from "viem";
import { quotePayment, isAddress, getCompositeDetail, ADDR } from "../lib/montra.js";

const ZERO = "0x0000000000000000000000000000000000000000";

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "GET") { res.status(405).json({ error: "GET only" }); return; }
  try {
    const url = new URL(req.url, "http://local");
    const composite = (url.searchParams.get("composite") || "").toLowerCase();
    const sharesStr = (url.searchParams.get("shares") || "").trim();
    const to = url.searchParams.get("to") || undefined;

    if (!isAddress(composite)) throw new Error("Invalid composite address");
    if (!/^\d+(\.\d{1,18})?$/.test(sharesStr)) throw new Error("shares must be a positive decimal number");
    const sharesWei = parseUnits(sharesStr, 18);
    if (sharesWei <= 0n) throw new Error("shares must be positive");
    if (sharesWei > 10n ** 30n) throw new Error("shares amount is too large");
    if (to !== undefined && (!isAddress(to) || to.toLowerCase() === ZERO)) throw new Error("Invalid recipient address");
    if (composite === ZERO) throw new Error("Invalid composite address");

    const detail = await getCompositeDetail(composite);
    const quote = await quotePayment({ composite, sharesWei: sharesWei.toString(), to: to || undefined, detail });
    quote.verified = { isComposite: true, factory: ADDR.factory, zap: ADDR.zap };
    res.status(200).json(quote);
  } catch (e) {
    const msg = String(e && e.message ? e.message : e);
    const rpcMsg = e && e.rpc && e.rpc.data ? ` (${String(e.rpc.data).slice(0, 140)})` : "";
    const status = e && e.upstream ? (e.status === 429 ? 503 : 502) : 400;
    res.status(status).json({ error: msg + rpcMsg });
  }
}
