// Front-end helpers: constants, formatting, compact payload encoding, wallet calls.
export const CHAIN_ID = 99901;
export const CHAIN_HEX = "0x1863d";
export const RPC_URL = "https://rpc.elysium.kinetiq.xyz";
export const EXPLORER = "https://elysium.kinetiq.xyz";
export const COMPOSITES_URL = "https://composites.montramarkets.xyz";
export const REPO_URL = "https://github.com/kaelah971/basketpay";
export const APP_URL = "https://basketpay.vercel.app";

// Clean route for the sample invoice (10.021038 MEGACAP, $100, memo, demo payee, payments disabled).
export const SAMPLE_INVOICE = "/demo";
export const SAMPLE_PAYLOAD = {
  v: 1,
  c: "0xc76051ec06d24f434d8cca2929c90af32fee3a66",
  s: "10021038000000000000",
  y: "MEGACAP",
  m: "Logo design, December 2026 (sample invoice)",
  t: "0x000000000000000000000000000000000000dEaD",
  u: 100,
  d: 1,
  ts: 1798137600000,
};

// Same four composites Montra made and lists first as recommended quote assets.
export const FLAGSHIPS = [
  { code: "M", symbol: "MEGACAP", name: "Megacap", blurb: "US megacap tech: SPY, QQQ and NVDA.", address: "0xc76051ec06d24f434d8cca2929c90af32fee3a66", tone: 0 },
  { code: "C", symbol: "COMPUTE", name: "Compute", blurb: "AI and compute: NVDA, AVGO, AMD and SpaceX.", address: "0x78dcc3cd151357faf207bdc126bef46ef5d01df1", tone: 1 },
  { code: "B", symbol: "BEDROCK", name: "Bedrock", blurb: "Elysium's base layer: HYPE, KNTQ and MONTRA.", address: "0x78688be7f30a2c57614ea3ac62ad48bcc8c69806", tone: 2 },
  { code: "E", symbol: "ELON", name: "Elon", blurb: "SpaceX and Tesla in one share.", address: "0x6b248cc3b33f9ca98bfe64fa2f46e18379c0caa4", tone: 3 },
];

export const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");
export const isAddress = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
export const ZERO = "0x0000000000000000000000000000000000000000";

export function usd(n, digits = 2) {
  if (n == null || Number.isNaN(Number(n))) return "-";
  return Number(n).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function hype(n, digits = 4) {
  if (n == null || Number.isNaN(Number(n))) return "-";
  return Number(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
export function costBps(bps) {
  if (bps == null) return "-";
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
export function exactSharesStr(weiStr) {
  const wei = BigInt(weiStr);
  const whole = wei / 10n ** 18n;
  const frac = (wei % 10n ** 18n).toString().padStart(18, "0").replace(/0+$/, "");
  return whole.toString() + (frac ? "." + frac : "");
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

function toBase64Url(bytes) {
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
function hexToBytes(hex) {
  const clean = hex.replace(/^0x/i, "");
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function bytesToHex(bytes) {
  return "0x" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Compact stateless v2 invoice link encoding (~55% shorter than JSON base64).
// Format: "2" + base64url(JSON array) with 1-letter flagship code & 20-byte payee packed in base64url.
export function encodePayload(obj) {
  const f = FLAGSHIPS.find((x) => x.address.toLowerCase() === String(obj.c || "").toLowerCase());
  const comp = f ? f.code : String(obj.c || "").replace(/^0x/i, "");
  const payeePacked = isAddress(obj.t) ? toBase64Url(hexToBytes(obj.t)) : String(obj.t || "");
  const tsSec = obj.ts ? Math.floor(Number(obj.ts) / 1000).toString(36) : "";
  const arr = [
    comp,
    exactSharesStr(obj.s),
    payeePacked,
    obj.u ?? "",
    obj.m || "",
    obj.g || "",
    f ? "" : (obj.y || ""),
    tsSec,
    obj.d ? 1 : 0,
  ];
  // trim trailing falsy/empty entries for shorter links
  while (arr.length > 4 && (arr[arr.length - 1] === "" || arr[arr.length - 1] === 0)) arr.pop();
  return "i_" + toBase64Url(new TextEncoder().encode(JSON.stringify(arr)));
}

// Decodes demo shortcut, compact v2 ("i_...") tokens, AND legacy v1 JSON base64url tokens.
export function decodePayload(str) {
  if (!str) return null;
  if (str === "demo" || str === "sample") return { ...SAMPLE_PAYLOAD };
  try {
    if (str.startsWith("i_")) {
      const arr = JSON.parse(new TextDecoder().decode(fromBase64Url(str.slice(2))));
      if (!Array.isArray(arr) || arr.length < 3) return null;
      const [comp, sharesStr, payeePacked, u, m, g, y, tsSec, d] = arr;
      const f = FLAGSHIPS.find((x) => x.code === comp);
      const c = f ? f.address : (/^[0-9a-fA-F]{40}$/.test(String(comp)) ? "0x" + comp : String(comp));
      let t = String(payeePacked || "");
      if (!isAddress(t)) {
        const pb = fromBase64Url(t);
        if (pb.length === 20) t = bytesToHex(pb);
      }
      const s = sharesToWei(String(sharesStr));
      return {
        v: 1,
        c,
        s,
        y: f ? f.symbol : (y || ""),
        m: m || "",
        t,
        u: u === "" || u == null ? undefined : Number(u),
        ...(g ? { g: String(g) } : {}),
        ...(d ? { d: 1 } : {}),
        ...(tsSec ? { ts: parseInt(String(tsSec), 36) * 1000 } : {}),
      };
    }
    const bytes = fromBase64Url(str);
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

export async function apiJson(path, opts = {}) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
  return j;
}

const COMPOSITES_TTL_MS = 60_000;
let compositesCache = null; // { promise, fetchedAt }
export function loadComposites({ force = false } = {}) {
  const now = Date.now();
  if (!force && compositesCache && now - compositesCache.fetchedAt < COMPOSITES_TTL_MS) {
    return compositesCache.promise;
  }
  const promise = apiJson("/api/composites").catch((e) => {
    if (compositesCache && compositesCache.promise === promise) compositesCache = null;
    throw e;
  });
  compositesCache = { promise, fetchedAt: now };
  return promise;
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

export async function waitForReceipt(hash, opts = {}) {
  const timeoutMs = typeof opts === "number" ? opts : (opts.timeoutMs ?? 90000);
  const signal = typeof opts === "object" && opts ? opts.signal : undefined;
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (signal && signal.aborted) return { status: "aborted", receipt: null };
    try {
      const r = await fetch(RPC_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }),
        signal,
      });
      if (r.ok) {
        const j = await r.json().catch(() => ({}));
        if (j && j.result) {
          return { status: j.result.status === "0x1" ? "confirmed" : "reverted", receipt: j.result };
        }
      }
    } catch (e) {
      if (signal && signal.aborted) return { status: "aborted", receipt: null };
      /* transient RPC error: retry until timeout */
    }
    await new Promise((resolve) => {
      const t = setTimeout(resolve, 2000);
      if (signal) signal.addEventListener("abort", () => { clearTimeout(t); resolve(); }, { once: true });
    });
  }
  return { status: "timed_out", receipt: null };
}

export function walletError(e) {
  if (!e) return "Something went wrong.";
  const code = e.code || (e.data && e.data.originalError && e.data.originalError.code);
  if (code === 4001 || e.code === "ACTION_REJECTED") return "You declined the request in your wallet.";
  return e.shortMessage || e.message || String(e);
}
