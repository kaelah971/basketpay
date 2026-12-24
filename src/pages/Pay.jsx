import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { encodeFunctionData, parseAbi } from "viem";
import {
  apiJson, decodePayload, isAddress, ZERO, sharesDisplay, usd, hype, costBps, shortAddr,
  SAMPLE_INVOICE,
  connectWallet, getEth, sendEthTx, waitForReceipt, walletError, explorerTx, explorerAddr,
  COMPOSITES_URL, REPO_URL,
} from "../lib.js";
import { FLAGSHIPS } from "../lib.js";

const transferAbi = parseAbi(["function transfer(address to, uint256 amount) returns (bool)"]);
function exactShares(weiStr) {
  const wei = BigInt(weiStr);
  const whole = wei / 10n ** 18n;
  const frac = (wei % 10n ** 18n).toString().padStart(18, "0").replace(/0+$/, "");
  return whole.toString() + (frac ? "." + frac : "");
}

export default function Pay({ payload }) {
  const inv = useMemo(() => {
    const p = decodePayload(payload || "");
    if (!p || p.v !== 1) return { error: "This payment link is not valid. Ask the payee for a new one." };
    if (!isAddress(p.c) || !isAddress(p.t) || p.t.toLowerCase() === ZERO) return { error: "This payment link is missing a valid composite or payee address." };
    if (!/^\d+$/.test(String(p.s || "")) || BigInt(p.s) <= 0n) return { error: "This payment link has no valid share amount." };
    if (BigInt(p.s) > 10n ** 36n) return { error: "This payment link amount is too large." };
    return p;
  }, [payload]);

  const [quote, setQuote] = useState(null);
  const [qErr, setQErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState(false);
  const [showLegs, setShowLegs] = useState(false);
  const reqId = useRef(0);

  const [account, setAccount] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [wErr, setWErr] = useState("");
  const [payState, setPayState] = useState("idle"); // idle | sending | confirming | done
  const [payErr, setPayErr] = useState("");
  const [txHash, setTxHash] = useState("");
  const [paidWith, setPaidWith] = useState(""); // "hype" | "shares"
  const [copied, setCopied] = useState("");

  const fetchQuote = useCallback(async (quiet) => {
    if (inv.error) return null;
    const id = ++reqId.current;
    if (!quiet) setLoading(true);
    try {
      const q = await apiJson(`/api/quote?composite=${inv.c}&shares=${exactShares(inv.s)}&to=${inv.t}`);
      if (reqId.current === id) { setQuote(q); setQErr(""); if (quiet) { setFlash(true); setTimeout(() => setFlash(false), 700); } }
      return q;
    } catch (e) {
      if (reqId.current === id) setQErr(e.message || "Could not quote this payment");
      return null;
    } finally {
      if (reqId.current === id) setLoading(false);
    }
  }, [inv]);

  useEffect(() => { fetchQuote(false); }, [fetchQuote]);
  useEffect(() => {
    const t = setInterval(() => { if (payState === "idle") fetchQuote(true); }, 25000);
    return () => clearInterval(t);
  }, [fetchQuote, payState]);

  async function copyText(text, tag) {
    try { await navigator.clipboard.writeText(text); setCopied(tag); setTimeout(() => setCopied(""), 1500); } catch { /* ignore */ }
  }

  async function connect() {
    setWErr("");
    setConnecting(true);
    try {
      const eth = getEth();
      const acct = await connectWallet(eth);
      setAccount(acct);
    } catch (e) { setWErr(walletError(e)); }
    finally { setConnecting(false); }
  }

  async function runTx(fn, kind) {
    setPayErr(""); setPayState("sending"); setPaidWith(kind); setTxHash("");
    try {
      const eth = getEth();
      if (!account) { const a = await connectWallet(eth); setAccount(a); }
      const hash = await fn(eth);
      setTxHash(hash);
      setPayState("confirming");
      const receipt = await waitForReceipt(hash);
      if (receipt.status !== "0x1") throw new Error("The transaction landed but reverted on-chain. Nothing moved except gas.");
      setPayState("done");
    } catch (e) {
      setPayState("idle");
      setPayErr(walletError(e));
    }
  }

  async function payHype() {
    // Always sign a fresh quote: bounds + deadline must match current state.
    setPayErr(""); setPayState("sending"); setPaidWith("hype");
    let fresh;
    try {
      fresh = await fetchQuote(false);
      if (!fresh || !fresh.tx) throw new Error("Could not get a fresh quote. Try again.");
    } catch (e) { setPayState("idle"); setPayErr(e.message || "Quote failed"); return; }
    await runTx(async (eth) => {
      if (!account) throw new Error("Connect a wallet first.");
      return sendEthTx(eth, account, fresh.tx);
    }, "hype");
  }

  async function payShares() {
    setPayErr("");
    await runTx(async (eth) => {
      if (!account) throw new Error("Connect a wallet first.");
      const data = encodeFunctionData({ abi: transferAbi, functionName: "transfer", args: [inv.t, BigInt(inv.s)] });
      return sendEthTx(eth, account, { to: inv.c, value: "0", data });
    }, "shares");
  }

  if (inv.error) {
    return (
      <div className="page">
        <div className="shell page-narrow">
          <div className="card center-card">
            <h1 className="page-title">Link not valid</h1>
            <p className="page-lead">{inv.error}</p>
            <a className="btn btn-ink" href="#/">Back to BasketPay</a>
          </div>
        </div>
      </div>
    );
  }

  const sym = inv.y || quote?.composite?.symbol || "shares";
  const flagship = FLAGSHIPS.find((f) => f.address.toLowerCase() === inv.c.toLowerCase());
  const busy = payState === "sending" || payState === "confirming";
  const gift = !!inv.g;
  const demo = !!inv.d;
  const created = inv.ts ? new Date(inv.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  const verifyCurl = `curl -s "${typeof window !== "undefined" ? window.location.origin : ""}/api/quote?composite=${inv.c}&shares=${exactShares(inv.s)}&to=${inv.t}"`;

  return (
    <div className="page pay-page">
      <div className="shell pay-grid">
        {/* ---------- Invoice card ---------- */}
        <div>
          <p className="eyebrow"><a href="#/" className="crumb">← BasketPay</a></p>
          <div className={`invoice ${gift ? "invoice-gift" : ""}`}>
            {gift && <div className="gift-ribbon">🎁 A GIFT FOR YOU</div>}
            <div className="inv-head">
              <span className="inv-kicker">{gift ? "GIFT RECEIPT" : demo ? "SAMPLE INVOICE" : "INVOICE"}</span>
              <span className="inv-status">{demo ? "SAMPLE" : "UNPAID"}</span>
            </div>
            <p className="inv-memo">{inv.m || (gift ? "A holiday gift" : "Payment")}</p>
            {gift && <p className="gift-msg">“{inv.g}”</p>}
            <div className="inv-amount">
              <span className="inv-amount-k">{gift ? "Gift of" : "Amount due"}</span>
              <span className="inv-amount-v">{sharesDisplay(inv.s)} <em>{sym}</em></span>
              <span className="inv-amount-sub">fixed at {usd(inv.u)} when this link was made{quote ? <> · redeem value now <b>{usd(quote.navUsd)}</b></> : null}</span>
            </div>
            <div className="inv-rows">
              <div className="inv-row">
                <span>{gift ? "Delivered to" : "Pay to"}</span>
                <span className="inv-addr">
                  <a className="mono" href={explorerAddr(inv.t)} target="_blank" rel="noreferrer" title={inv.t}>{inv.t}</a>
                  <button type="button" className="copy-mini" onClick={() => copyText(inv.t, "addr")}>{copied === "addr" ? "copied" : "copy"}</button>
                </span>
              </div>
              <div className="inv-row">
                <span>Basket</span>
                <span><b>{flagship ? flagship.name : sym}</b> <span className="muted">· Montra composite</span></span>
              </div>
              {created && <div className="inv-row"><span>Issued</span><span>{created}</span></div>}
              {quote && <div className="inv-row"><span>Recipient receives</span><span><b>{sharesDisplay(quote.sharesWei)} {sym}</b> directly in their wallet</span></div>}
            </div>
            <div className="inv-perf" aria-hidden="true" />
            <div className="inv-foot">
              <span>Composited on Elysium</span>
              <span>No BasketPay fee</span>
            </div>
          </div>

          <p className="inv-note">
            A composite is one token that holds a fixed mix of other tokens and is redeemable for them in kind. The payee
            can redeem these shares any time on <a href={COMPOSITES_URL} target="_blank" rel="noreferrer">composites.montramarkets.xyz ↗</a>
          </p>
        </div>

        {/* ---------- Pay panel ---------- */}
        <div className="pay-panel">
          <div className="card pay-card">
            <div className="pay-head">
              <h2>{gift ? "Send this gift" : "Pay this invoice"}</h2>
              <span className="live-tag"><i className="live-dot" /> live on Elysium</span>
            </div>

            {qErr && !quote && (
              <div className="err-box">
                <b>Could not get a live quote.</b> {qErr}
                <button type="button" className="btn btn-small btn-ghost" onClick={() => fetchQuote(false)}>Retry</button>
              </div>
            )}
            {!quote && !qErr && <p className="muted">Simulating the payment on Elysium…</p>}

            {quote && (
              <>
                <div className={`pay-quote ${flash ? "flash" : ""}`}>
                  <div className="pq-main">
                    <span className="pq-k">Payer sends</span>
                    <span className="pq-v">{hype(quote.spentHype)} <small>HYPE</small></span>
                    <span className="pq-sub">≈ {usd(quote.spendUsd)} at HYPE {usd(quote.hypeUsd)}</span>
                  </div>
                  <div className="pq-side">
                    <div><span>Wallet cap</span><b>{hype(quote.maxHype)} HYPE</b></div>
                    <div><span>All-in cost</span><b className={quote.executionCostBps > 50 ? "warn" : "good"}>{costBps(quote.executionCostBps)}</b></div>
                    <div><span>Quote block</span><b>{quote.asOfBlock ? Number(quote.asOfBlock).toLocaleString("en-US") : "—"}</b></div>
                  </div>
                </div>
                <p className="cap-note">
                  Your wallet signs a cap of <b>{hype(quote.maxHype)} HYPE</b> (the quote plus a 1% per-token cushion, 0.5% on
                  wrapped HYPE). The zap spends <b>≈ {hype(quote.spentHype)} HYPE</b>; any unused HYPE is refunded to the
                  payee in the same transaction. The quote is valid for 10 minutes and refreshed right before you sign.
                </p>

                <button type="button" className="legs-toggle" onClick={() => setShowLegs((v) => !v)} aria-expanded={showLegs}>
                  {showLegs ? "Hide" : "Show"} what the payer's HYPE buys <span>{showLegs ? "▲" : "▼"}</span>
                </button>
                {showLegs && (
                  <div className="legs-table-wrap">
                    <table className="legs-table">
                      <thead><tr><th>Token inside</th><th>Minted for payee</th><th>HYPE spent</th><th>Value</th></tr></thead>
                      <tbody>
                        {quote.legs.map((l) => (
                          <tr key={l.address}>
                            <td><b>{l.symbol}</b></td>
                            <td>{Number(l.amountHuman).toLocaleString("en-US", { maximumFractionDigits: 8 })}</td>
                            <td>{hype(l.spentHype, 5)}</td>
                            <td>{l.valueUsd == null ? "—" : usd(l.valueUsd)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr><td>Total</td><td>{sharesDisplay(quote.sharesWei)} {sym}</td><td>{hype(quote.spentHype, 5)}</td><td>{usd(quote.navUsd)}</td></tr>
                      </tfoot>
                    </table>
                  </div>
                )}

                <div className="pay-meta">
                  <button type="button" className="link-btn" onClick={() => fetchQuote(false)} disabled={loading || busy}>{loading ? "Re-quoting…" : "↻ Refresh quote"}</button>
                  <span>Simulated with <code>eth_call</code> · nothing is sent until you sign</span>
                </div>

                {/* ---------- wallet / buttons ---------- */}
                {demo ? (
                  <div className="demo-box">
                    <b>This is a sample invoice.</b> The quote above is real and live; payments are disabled on the sample.
                    {" "}<a href="#/new">Create your own payment link in 20 seconds →</a>
                  </div>
                ) : !account ? (
                  <>
                    <button type="button" className="btn btn-ink btn-lg btn-block" onClick={connect} disabled={connecting}>
                      {connecting ? "Connecting…" : "Connect wallet to pay"}
                    </button>
                    <p className="hint center">MetaMask, Rabby, Coinbase Wallet or any browser wallet. BasketPay will switch it to Elysium (99901). No wallet? The quote above is real — watch it refresh.</p>
                    {wErr && <div className="err-box" role="alert">{wErr}</div>}
                  </>
                ) : payState === "done" ? null : (
                  <>
                    <div className="connected-row">
                      <span className="acct-chip"><i className="live-dot" /> {shortAddr(account)}</span>
                      <button type="button" className="link-btn" onClick={() => { setAccount(""); setPayErr(""); }}>disconnect</button>
                    </div>
                    <button type="button" className="btn btn-ink btn-lg btn-block" onClick={payHype} disabled={busy || loading}>
                      {busy && paidWith === "hype" ? (payState === "sending" ? "Confirm in your wallet…" : "Confirming on Elysium…") : <>Pay with HYPE <small>· cap {hype(quote.maxHype)} HYPE</small></>}
                    </button>
                    <div className="or-row"><span>or, if you already hold {sym}</span></div>
                    <button type="button" className="btn btn-ghost btn-block" onClick={payShares} disabled={busy}>
                      {busy && paidWith === "shares" ? (payState === "sending" ? "Confirm in your wallet…" : "Confirming on Elysium…") : <>Pay with {sharesDisplay(inv.s)} {sym} <small>· plain transfer, no swap</small></>}
                    </button>
                    <p className="hint center">Your wallet needs HYPE for gas on Elysium. Paying in shares sends them straight to the payee with one ERC-20 transfer.</p>
                  </>
                )}

                {payErr && <div className="err-box" role="alert"><b>Payment not sent.</b> {payErr}</div>}
                {txHash && (
                  <div className={`tx-box ${payState === "done" ? "ok" : ""}`}>
                    <span className="tx-k">{payState === "done" ? "Paid on-chain ✓" : "Transaction sent — confirming…"}</span>
                    <a className="mono" href={explorerTx(txHash)} target="_blank" rel="noreferrer">{shortAddr(txHash)} ↗</a>
                    {payState === "done" && <p>{sharesDisplay(inv.s)} {sym} {paidWith === "shares" ? "transferred" : "minted"} to {shortAddr(inv.t)}.</p>}
                  </div>
                )}
                {payState === "done" && (
                  <a className="btn btn-gold btn-block" href="#/">Make your own payment link →</a>
                )}
              </>
            )}
          </div>

          <details className="details verify-box">
            <summary>Verify this quote yourself</summary>
            <p className="hint">This is the exact request the pay page makes. It runs the same simulations against Elysium state and returns the call the wallet signs.</p>
            <pre>{verifyCurl}</pre>
            <p className="hint">Full method, receipts and re-check commands: <a href={REPO_URL} target="_blank" rel="noreferrer">repository ↗</a></p>
          </details>

          <p className="fineprint">
            BasketPay is an independent entry for the Montra Holidays Composites track and is not affiliated with or endorsed
            by Montra. Quotes are pool fees + price impact before gas; the basket's dollar value can move. Not financial advice.
          </p>
        </div>
      </div>
    </div>
  );
}
