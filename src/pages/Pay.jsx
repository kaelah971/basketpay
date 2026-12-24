import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { encodeFunctionData, parseAbi } from "viem";
import {
  apiJson, decodePayload, isAddress, ZERO, sharesDisplay, usd, hype, costBps, shortAddr,
  connectWallet, getEth, sendEthTx, waitForReceipt, walletError, explorerTx, explorerAddr,
  COMPOSITES_URL, REPO_URL, FLAGSHIPS, exactSharesStr,
} from "../lib.js";
import { Link } from "../App.jsx";

const transferAbi = parseAbi(["function transfer(address to, uint256 amount) returns (bool)"]);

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
      const q = await apiJson(`/api/quote?composite=${inv.c}&shares=${exactSharesStr(inv.s)}&to=${inv.t}`);
      if (reqId.current === id) {
        setQuote(q);
        setQErr("");
        if (quiet) { setFlash(true); setTimeout(() => setFlash(false), 700); }
      }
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
      <div className="ios-page">
        <div className="shell ios-shell ios-narrow">
          <div className="ios-sheet-card center-card">
            <span className="ios-err-icon" aria-hidden="true">!</span>
            <h1 className="ios-title">Link not valid</h1>
            <p className="ios-subtitle">{inv.error}</p>
            <Link className="btn btn-dark btn-pill" to="/">Back to BasketPay</Link>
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
  const verifyCurl = `curl -s "${typeof window !== "undefined" ? window.location.origin : ""}/api/quote?composite=${inv.c}&shares=${exactSharesStr(inv.s)}&to=${inv.t}"`;

  return (
    <div className="ios-page pay-page">
      <div className="shell ios-shell">
        <div className="ios-topbar">
          <Link to="/" className="ios-back">
            <span className="ios-chev" aria-hidden="true">‹</span> BasketPay
          </Link>
          <span className="ios-net-pill">
            <i className="status-dot" /> {demo ? "Sample Invoice · Live Quote" : "Elysium · 99901"}
          </span>
        </div>

        <div className="ios-pay-grid">
          {/* ---------- Left: iOS Wallet Pass / Invoice Card ---------- */}
          <div className="ios-pass-col">
            <div className={`invoice ios-pass ${gift ? "invoice-gift" : ""}`}>
              {gift && <div className="ios-gift-banner">🎁 A GIFT FOR YOU</div>}

              <div className="ios-pass-head">
                <span className="ios-pass-kicker">{gift ? "GIFT RECEIPT" : demo ? "SAMPLE INVOICE" : "INVOICE"}</span>
                <span className={`ios-status-badge ${payState === "done" ? "paid" : demo ? "sample" : ""}`}>
                  {payState === "done" ? "PAID" : demo ? "SAMPLE" : "UNPAID"}
                </span>
              </div>

              <h1 className="ios-pass-memo">{inv.m || (gift ? "A holiday gift" : "Payment")}</h1>
              {gift && <p className="ios-gift-quote">“{inv.g}”</p>}

              <div className="ios-pass-amount">
                <span className="ios-pass-amt-k">{gift ? "Gift of" : "Amount due"}</span>
                <span className="ios-pass-amt-v">
                  {sharesDisplay(inv.s)} <em>{sym}</em>
                </span>
                <span className="ios-pass-amt-sub">
                  fixed at {usd(inv.u)} when created
                  {quote ? <> · redeem value now <b>{usd(quote.navUsd)}</b></> : null}
                </span>
              </div>

              <div className="ios-kv-list pass-kv">
                <div className="ios-kv">
                  <span>{gift ? "Delivered to" : "Pay to"}</span>
                  <span className="ios-addr-wrap">
                    <a className="mono" href={explorerAddr(inv.t)} target="_blank" rel="noreferrer" title={inv.t}>
                      {shortAddr(inv.t)}
                    </a>
                    <button type="button" className="ios-mini-btn" onClick={() => copyText(inv.t, "addr")}>
                      {copied === "addr" ? "Copied" : "Copy"}
                    </button>
                  </span>
                </div>
                <div className="ios-kv">
                  <span>Basket</span>
                  <span><b>{flagship ? flagship.name : sym}</b> <small className="muted">· Montra composite</small></span>
                </div>
                {created && (
                  <div className="ios-kv">
                    <span>Issued</span>
                    <b>{created}</b>
                  </div>
                )}
                {quote && (
                  <div className="ios-kv">
                    <span>Recipient receives</span>
                    <span><b>{sharesDisplay(quote.sharesWei)} {sym}</b> directly in wallet</span>
                  </div>
                )}
              </div>

              <div className="ios-pass-foot">
                <span>Composited on Elysium</span>
                <span>0% BasketPay fee</span>
              </div>
            </div>

            <p className="ios-caption">
              A composite is one token holding a fixed basket of underlying tokens, redeemable in kind anytime on{" "}
              <a href={COMPOSITES_URL} target="_blank" rel="noreferrer">composites.montramarkets.xyz ↗</a>
            </p>
          </div>

          {/* ---------- Right: Apple Pay-Style Checkout Sheet ---------- */}
          <div className="ios-pay-col">
            <div className="ios-sheet-card pay-card">
              <div className="ios-pay-head">
                <h2>{gift ? "Send this gift" : "Pay this invoice"}</h2>
                <span className="ios-live-mini"><i className="status-dot" /> live on Elysium</span>
              </div>

              {qErr && !quote && (
                <div className="ios-alert-err">
                  <b>Could not get a live quote.</b> {qErr}
                  <button type="button" className="btn btn-soft btn-pill" onClick={() => fetchQuote(false)}>Retry</button>
                </div>
              )}

              {!quote && !qErr && (
                <div className="ios-loading-box">
                  <span className="ios-spinner" aria-hidden="true" />
                  <span>Simulating payment on Elysium…</span>
                </div>
              )}

              {quote && (
                <>
                  <div className={`pay-quote ios-dark-quote ${flash ? "flash" : ""}`}>
                    <div className="pq-main">
                      <span className="pq-k">Payer sends</span>
                      <span className="pq-v">{hype(quote.spentHype)} <small>HYPE</small></span>
                      <span className="pq-sub">≈ {usd(quote.spendUsd)} at HYPE {usd(quote.hypeUsd)}</span>
                    </div>
                    <div className="pq-metrics">
                      <div>
                        <span>Wallet cap</span>
                        <b>{hype(quote.maxHype)} HYPE</b>
                      </div>
                      <div>
                        <span>All-in cost</span>
                        <b className={quote.executionCostBps > 50 ? "warn" : "good"}>{costBps(quote.executionCostBps)}</b>
                      </div>
                      <div>
                        <span>Quote block</span>
                        <b>{quote.asOfBlock ? Number(quote.asOfBlock).toLocaleString("en-US") : "—"}</b>
                      </div>
                    </div>
                  </div>

                  <p className="ios-cap-note">
                    Your wallet signs a cap of <b>{hype(quote.maxHype)} HYPE</b> (quote + 1% per-token cushion, 0.5% on wrapped HYPE).
                    The zap spends <b>≈ {hype(quote.spentHype)} HYPE</b> and refunds unused HYPE to the payee in the same transaction.
                    Valid for 10 minutes; refreshed right before signing.
                  </p>

                  <button
                    type="button"
                    className="legs-toggle ios-disclosure-btn"
                    onClick={() => setShowLegs((v) => !v)}
                    aria-expanded={showLegs}
                  >
                    <span>{showLegs ? "Hide" : "Show"} what the payer’s HYPE buys</span>
                    <span className={`ios-chev-rot ${showLegs ? "open" : ""}`}>⌄</span>
                  </button>

                  {showLegs && (
                    <div className="ios-legs-wrap">
                      <table className="ios-legs-table">
                        <thead>
                          <tr><th>Token</th><th>Minted</th><th>HYPE</th><th>Value</th></tr>
                        </thead>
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
                          <tr>
                            <td>Total</td>
                            <td>{sharesDisplay(quote.sharesWei)} {sym}</td>
                            <td>{hype(quote.spentHype, 5)}</td>
                            <td>{usd(quote.navUsd)}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}

                  <div className="ios-refresh-row">
                    <button
                      type="button"
                      className="ios-link-btn"
                      onClick={() => fetchQuote(false)}
                      disabled={loading || busy}
                    >
                      {loading ? "Re-quoting…" : "↻ Refresh quote"}
                    </button>
                    <span>Simulated with <code>eth_call</code></span>
                  </div>

                  {/* ---------- Wallet / Action Buttons ---------- */}
                  {demo ? (
                    <div className="ios-demo-banner">
                      <b>This is a sample invoice.</b> The quote above is live on Elysium; payments are disabled on the sample.{" "}
                      <Link to="/new">Create your own payment link in 20 seconds →</Link>
                    </div>
                  ) : !account ? (
                    <div className="ios-action-stack">
                      <button
                        type="button"
                        className="btn btn-dark btn-ios-primary btn-block"
                        onClick={connect}
                        disabled={connecting}
                      >
                        {connecting ? "Connecting…" : "Connect wallet to pay"}
                      </button>
                      <p className="ios-caption center">
                        MetaMask, Rabby, Coinbase Wallet or any browser wallet. Auto-switches to Elysium (99901).
                      </p>
                      {wErr && <div className="ios-alert-err" role="alert">{wErr}</div>}
                    </div>
                  ) : payState === "done" ? null : (
                    <div className="ios-action-stack">
                      <div className="ios-connected-bar">
                        <span className="acct-chip"><i className="status-dot" /> {shortAddr(account)}</span>
                        <button type="button" className="ios-link-btn" onClick={() => { setAccount(""); setPayErr(""); }}>
                          Disconnect
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-dark btn-ios-primary btn-block"
                        onClick={payHype}
                        disabled={busy || loading}
                      >
                        {busy && paidWith === "hype"
                          ? (payState === "sending" ? "Confirm in your wallet…" : "Confirming on Elysium…")
                          : <>Pay with HYPE <small>· cap {hype(quote.maxHype)} HYPE</small></>}
                      </button>

                      <div className="ios-or-divider"><span>or if you already hold {sym}</span></div>

                      <button
                        type="button"
                        className="btn btn-soft btn-ios-secondary btn-block"
                        onClick={payShares}
                        disabled={busy}
                      >
                        {busy && paidWith === "shares"
                          ? (payState === "sending" ? "Confirm in your wallet…" : "Confirming on Elysium…")
                          : <>Pay with {sharesDisplay(inv.s)} {sym} <small>· plain transfer</small></>}
                      </button>

                      <p className="ios-caption center">
                        Needs a small amount of HYPE for gas on Elysium. Paying in shares is a single ERC-20 transfer.
                      </p>
                    </div>
                  )}

                  {payErr && <div className="ios-alert-err" role="alert"><b>Payment not sent.</b> {payErr}</div>}

                  {txHash && (
                    <div className={`tx-box ${payState === "done" ? "ok" : ""}`}>
                      <span className="tx-k">{payState === "done" ? "Paid on-chain ✓" : "Transaction sent — confirming…"}</span>
                      <a className="mono" href={explorerTx(txHash)} target="_blank" rel="noreferrer">{shortAddr(txHash)} ↗</a>
                      {payState === "done" && (
                        <p>{sharesDisplay(inv.s)} {sym} {paidWith === "shares" ? "transferred" : "minted"} to {shortAddr(inv.t)}.</p>
                      )}
                    </div>
                  )}

                  {payState === "done" && (
                    <Link className="btn btn-dark btn-ios-primary btn-block" to="/new">
                      Make your own payment link →
                    </Link>
                  )}
                </>
              )}
            </div>

            <details className="ios-disclosure ios-verify-card">
              <summary>Verify this quote yourself</summary>
              <p className="ios-caption">
                Exact request this page makes — runs the same live Elysium simulation and returns the call your wallet signs.
              </p>
              <pre>{verifyCurl}</pre>
              <p className="ios-caption">
                Method, receipts and re-check commands: <a href={REPO_URL} target="_blank" rel="noreferrer">GitHub repository ↗</a>
              </p>
            </details>

            <p className="ios-caption">
              Independent entry for the Montra Holidays Composites track; not affiliated with or endorsed by Montra.
              Quotes include pool fees &amp; price impact before gas; not financial advice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
