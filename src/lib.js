// Front-end helpers: constants, formatting, payload encoding, wallet calls.
export const CHAIN_ID = 99901;
export const CHAIN_HEX = "0x1863d";
export const RPC_URL = "https://rpc.elysium.kinetiq.xyz";
export const EXPLORER = "https://elysium.kinetiq.xyz";
export const COMPOSITES_URL = "https://composites.montramarkets.xyz";
export const REPO_URL = "https://github.com/kaelah971/basketpay";
// A sample invoice (10.021038 MEGACAP, $100, memo, demo payee, payments disabled) for the judge path.
export const SAMPLE_INVOICE = "#/pay/eyJ2IjoxLCJjIjoiMHhjNzYwNTFlYzA2ZDI0ZjQzNGQ4Y2NhMjkyOWM5MGFmMzJmZWUzYTY2IiwicyI6IjEwMDIxMDM4MDAwMDAwMDAwMDAwIiwieSI6Ik1FR0FDQVAiLCJtIjoiTG9nbyBkZXNpZ24g4oCUIERlY2VtYmVyIDIwMjYgKHNhbXBsZSBpbnZvaWNlKSIsInQiOiIweDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMGRFYUQiLCJ1IjoxMDAsImQiOjEsInRzIjoxNzk4MTM3NjAwMDAwfQ";

// Same four composites Montra made and lists first as recommended quote assets.
export const FLAGSHIPS = [
  { symbol: "MEGACAP", name: "Megacap", blurb: "US megacap tech: SPY, QQQ and NVDA.", address: "0xc76051ec06d24f434d8cca2929c90af32fee3a66", tone: 0 },
  { symbol: "COMPUTE", name: "Compute", blurb: "AI and compute: NVDA, AVGO, AMD and SpaceX.", address: "0x78dcc3cd151357faf207bdc126bef46ef5d01df1", tone: 1 },
  { symbol: "BEDROCK", name: "Bedrock", blurb: "Elysium's base layer: HYPE, KNTQ and MONTRA.", address: "0x78688be7f30a2c57614ea3ac62ad48bcc8c69806", tone: 2 },
  { symbol: "ELON", name: "Elon", blurb: "SpaceX and Tesla in one share.", address: "0x6b248cc3b33f9ca98bfe64fa2f46e18379c0caa4", tone: 3 },
];

export const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const isAddress = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
export const ZERO = "0x0000000000000000000000000000000000000000";

export function usd(n, digits = 2) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function hype(n, digits = 4) {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function costBps(bps) {
  if (bps == null) return "—";
  const n = Math.round(bps);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} bps`;
}
export function sharesDisplay(weiStr) {
  try {
    const wei = BigInt(weiStr);
    const whole = wei / 10n ** 18n;
    let frac = (wei % 10n ** 18n).toString().padStart(18, "0").slice(0, 6).replace(/0+$/, "");
    return whole.toString() + (frac ? "." + frac : "");
  } catch { return "0"; }
}
// Parse a human decimal shares string to wei with 18 decimals (no float math).
export function sharesToWei(str) {
  const m = /^(\d+)(?:\.(\d{1,18}))?$/.exec(String(str).trim());
  if (!m) throw new Error("Invalid share amount");
  const frac = (m[2] || "").padEnd(18, "0");
  return (BigInt(m[1]) * 10n ** 18n + BigInt(frac)).toString();
}
// USD -> shares wei, rounded down to 6 decimal places of a share (same rule as the protocol).
export function usdToSharesWei(amountUsd, shareValueUsd) {
  const n = Number(amountUsd);
  const v = Number(shareValueUsd);
  if (!(n > 0) || !(v > 0)) throw new Error("Enter a positive amount");
  const micro = Math.floor((n / v) * 1e6);
  if (micro <= 0) throw new Error("Amount is too small for one share");
  return (BigInt(micro) * 10n ** 12n).toString();
}

// UTF-8 safe base64url for invoice links.
export function encodePayload(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodePayload(str) {
  try {
    const pad = "=".repeat((4 - (str.length % 4)) % 4);
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

export async function apiJson(path) {
  const r = await fetch(path);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

let compositesPromise = null;
export function loadComposites() {
  if (!compositesPromise) compositesPromise = apiJson("/api/composites").catch((e) => { compositesPromise = null; throw e; });
  return compositesPromise;
}
export function loadComposite(address) {
  return loadComposites().then((d) => (d.composites || []).find((c) => c.address.toLowerCase() === address.toLowerCase()) || null);
}

export function explorerTx(hash) { return `${EXPLORER}/tx/${hash}`; }
export function explorerAddr(addr) { return `${EXPLORER}/address/${addr}`; }

// ---------- wallet (EIP-1193 injected) ----------
export function getEth() {
  const eth = typeof window !== "undefined" ? window.ethereum : null;
  if (!eth) throw new Error("No browser wallet found. Open this page in MetaMask, Rabby or another EIP-1193 wallet.");
  return eth;
}

export async function ensureElysium(eth) {
  try {
    await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
  } catch (e) {
    const code = e && (e.code || (e.data && e.data.originalError && e.data.originalError.code));
    if (code === 4902 || (e && e.message && /unrecognized|not added|unknown chain/i.test(e.message))) {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: CHAIN_HEX,
          chainName: "Elysium",
          nativeCurrency: { name: "HYPE", symbol: "HYPE", decimals: 18 },
          rpcUrls: [RPC_URL],
          blockExplorerUrls: [EXPLORER],
        }],
      });
      await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_HEX }] });
    } else if (code === 4001) {
      throw new Error("You declined switching to Elysium.");
    } else {
      throw new Error((e && e.message) || "Could not switch your wallet to Elysium (chain 99901).");
    }
  }
}

export async function connectWallet(eth) {
  const accounts = await eth.request({ method: "eth_requestAccounts" });
  await ensureElysium(eth);
  if (!accounts || !accounts[0]) throw new Error("No account returned by the wallet.");
  return accounts[0];
}

export async function sendEthTx(eth, from, tx) {
  await ensureElysium(eth);
  const hash = await eth.request({
    method: "eth_sendTransaction",
    params: [{ from, to: tx.to, value: "0x" + BigInt(tx.value).toString(16), data: tx.data }],
  });
  return hash;
}

export async function waitForReceipt(hash, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(RPC_URL, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }),
      });
      const j = await r.json();
      if (j.result) return j.result;
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Timed out waiting for the transaction receipt. It may still land — check the explorer link.");
}

export function walletError(e) {
  if (!e) return "Something went wrong.";
  const code = e.code || (e.data && e.data.originalError && e.data.originalError.code);
  if (code === 4001 || e.code === "ACTION_REJECTED") return "You declined the request in your wallet.";
  return e.shortMessage || e.message || String(e);
}
