import { quotePayment, getCompositeDetail, FLAGSHIPS, ONE_SHARE, ADDR } from "../lib/montra.js";

const addr = process.argv[2] || FLAGSHIPS[0].address;
const shares = process.argv[3] ? BigInt(process.argv[3]) : ONE_SHARE;
try {
  const d = await getCompositeDetail(addr);
  const q = await quotePayment({ composite: addr, sharesWei: shares, to: "0x000000000000000000000000000000000000dEaD", detail: d });
  console.log(JSON.stringify(q, null, 2));
} catch (e) {
  console.error("FAILED:", e.message, e.rpc ? JSON.stringify(e.rpc).slice(0, 600) : e.stack);
  process.exit(1);
}
