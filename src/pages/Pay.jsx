import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { encodeFunctionData, parseAbi } from "viem";
import {
  apiJson, decodePayload, isAddress, ZERO, sharesDisplay, usd, hype, costBps, shortAddr,
  connectWallet, getEth, sendEthTx, waitForReceipt, walletError, explorerTx, explorerAddr,
  COMPOSITES_URL, REPO_URL, FLAGSHIPS, exactSharesStr,
} from "../lib.js";
import { Link } from "../App.jsx";
import QrCode from "../components/QrCode.jsx";
import { downloadReceiptPng } from "../receipt.js";

const transferAbi = parseAbi(["function transfer(address to, uint256 amount) returns (bool)"]);

// Explicit checkout state machine:
// idle -> requoting -> signing -> confirming -> paid | reverted | timed_out
// Or idle -> paid directly via zero-DB on-chain Transfer log verification (/api/status).
const INITIAL_TX = { phase: "idle", kind: "", hash: "", error: "", paidAt: null, verifiedFromLogs: false };

function txReducer(state, action) {
  switch (action.type) {
    case "START_REQUOTE":
      return { phase: "requoting", kind: action.kind, hash: "", error: "", paidAt: null, verifiedFromLogs: false };
    case "START_SIGN":
      return { phase: "signing", kind: action.kind, hash: "", error: "", paidAt: null, verifiedFromLogs: false };
    case "BROADCAST":
      return { phase: "confirming", kind: state.kind, hash: action.hash, error: "", paidAt: null, verifiedFromLogs: false };
    case "CONFIRMED":
      return { phase: "paid", kind: state.kind, hash: state.hash, error: "", paidAt: Date.now(), verifiedFromLogs: false };
    case "VERIFIED_ON_CHAIN":
      return { phase: "paid", kind: action.kind, hash: action.hash, error: "", paidAt: action.paidAt || null, verifiedFromLogs: true };
    case "REVERTED":
      return {
        phase: "reverted",
        kind: state.kind,
        hash: state.hash,
        error: "Transaction reverted on-chain. Nothing moved except gas.",
        paidAt: null,
        verifiedFromLogs: false,
      };
    case "TIMED_OUT":
      return {
        phase: "timed_out",
        kind: state.kind,
        hash: state.hash,
        error: "Confirmation timed out after 90s. Check the explorer link before retrying so you do not pay twice.",
        paidAt: null,
        verifiedFromLogs: false,
      };
    case "FAIL_BEFORE_SEND":
      return { phase: "idle", kind: "", hash: "", error: action.error, paidAt: null, verifiedFromLogs: false };
    case "CLEAR_ERROR":
      return state.phase === "idle" ? { ...state, error: "" } : state;
    case "RESET":
      return INITIAL_TX;
    default:
      return state;
  }
}

function readPriorPayment(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function savePriorPayment(key, info) {
  try { sessionStorage.setItem(key, JSON.stringify(info)); } catch { /* ignore */ }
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

  const paidStorageKey = `bp_paid_${payload || ""}`;
  const [priorPaid, setPriorPaid] = useState(() => (!inv.error && !inv.d ? readPriorPayment(paidStorageKey) : null));

  // Quote freshness machine
  const [quote, setQuote] = useState(null);
  const [qErr, setQErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [flash, setFlash] = useState(false);
  const [showLegs, setShowLegs] = useState(false);
  const [nowSec, setNowSec] = useState(() => Math.floor(Date.now() / 1000));
  const reqId = useRef(0);
  const quoteAbortRef = useRef(null);
  const timersRef = useRef([]);

  // Wallet & explicit checkout reducer
  const [account, setAccount] = useState("");
  const accountRef = useRef("");
  const [connecting, setConnecting] = useState(false);
  const [wErr, setWErr] = useState("");
  const [tx, dispatch] = useReducer(txReducer, INITIAL_TX);
  const [copied, setCopied] = useState("");
  const receiptAbortRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => { accountRef.current = account; }, [account]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      quoteAbortRef.current?.abort();
      receiptAbortRef.current?.abort();
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  // Track wall-clock time so expired quotes (past 10-min deadline) are surfaced clearly.
  useEffect(() => {
    const t = setInterval(() => setNowSec(Math.floor(Date.now() / 1000)), 15000);
    return () => clearInterval(t);
  }, []);

  // Sync external wallet account / chain changes via EIP-1193 events.
  useEffect(() => {
    const eth = typeof window !== "undefined" ? window.ethereum : null;
    if (!eth || typeof eth.on !== "function") return undefined;
    const onAccounts = (accounts) => {
      const next = (accounts && accounts[0]) || "";
      setAccount(next);
      accountRef.current = next;
      if (!next && tx.phase === "idle") dispatch({ type: "CLEAR_ERROR" });
    };
    const onChain = () => {
      if (tx.phase === "idle") dispatch({ type: "CLEAR_ERROR" });
    };
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    return () => {
      if (typeof eth.removeListener === "function") {
        eth.removeListener("accountsChanged", onAccounts);
        eth.removeListener("chainChanged", onChain);
      }
    };
  }, [tx.phase]);

  const scheduleTimer = (fn, ms) => {
    const id = setTimeout(() => { if (mountedRef.current) fn(); }, ms);
    timersRef.current.push(id);
  };

  const fetchQuote = useCallback(async (quiet) => {
    if (inv.error) return null;
    quoteAbortRef.current?.abort();
    const ctrl = new AbortController();
    quoteAbortRef.current = ctrl;
    const id = ++reqId.current;
    if (!quiet) setLoading(true);
    try {
      const q = await apiJson(
        `/api/quote?composite=${inv.c}&shares=${exactSharesStr(inv.s)}&to=${inv.t}`,
        { signal: ctrl.signal }
      );
      if (mountedRef.current && reqId.current === id) {
        setQuote(q);
        setQErr("");
        setNowSec(Math.floor(Date.now() / 1000));
        if (quiet) {
          setFlash(true);
          scheduleTimer(() => setFlash(false), 700);
        }
      }
      return q;
    } catch (e) {
      if (ctrl.signal.aborted) return null;
      if (mountedRef.current && reqId.current === id) {
        setQErr(e.message || "Could not quote this payment");
      }
      return null;
    } finally {
      if (mountedRef.current && reqId.current === id) setLoading(false);
    }
  }, [inv]);

  useEffect(() => { fetchQuote(false); }, [fetchQuote]);
  useEffect(() => {
    const t = setInterval(() => {
      if (tx.phase === "idle") fetchQuote(true);
    }, 25000);
    return () => clearInterval(t);
  }, [fetchQuote, tx.phase]);

  // Zero-DB on-chain payment detection: checks Elysium Transfer logs so any device sees PAID automatically.
  useEffect(() => {
    if (inv.error || inv.d || tx.phase !== "idle") return undefined;
    let cancelled = false;
    const ctrl = new AbortController();
    const checkStatus = async () => {
      try {
        const qs = new URLSearchParams({ composite: inv.c, to: inv.t, sharesWei: inv.s });
        if (inv.ts) qs.set("since", String(inv.ts));
        const res = await apiJson(`/api/status?${qs.toString()}`, { signal: ctrl.signal });
        if (!cancelled && mountedRef.current && res && res.paid && res.txHash) {
          dispatch({
            type: "VERIFIED_ON_CHAIN",
            hash: res.txHash,
            kind: res.method === "transfer" ? "shares" : "hype",
            paidAt: res.paidAt,
          });
        }
      } catch { /* best-effort status check; ignore network errors */ }
    };
    checkStatus();
    const timer = setInterval(checkStatus, 25000);
    return () => {
      cancelled = true;
      ctrl.abort();
      clearInterval(timer);
    };
  }, [inv, tx.phase]);

  async function copyText(text, tag) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(tag);
      scheduleTimer(() => setCopied(""), 1500);
    } catch { /* ignore */ }
  }

  async function connect() {
    setWErr("");
    setConnecting(true);
    try {
      const eth = getEth();
      const acct = await connectWallet(eth);
      if (!mountedRef.current) return;
      accountRef.current = acct;
      setAccount(acct);
    } catch (e) {
      if (mountedRef.current) setWErr(walletError(e));
    } finally {
      if (mountedRef.current) setConnecting(false);
    }
  }

  function disconnect() {
    if (busy) return;
    accountRef.current = "";
    setAccount("");
    setWErr("");
    if (tx.phase !== "paid") dispatch({ type: "RESET" });
  }

  async function submitAndConfirm(buildTx, kind) {
    try {
      const eth = getEth();
      let activeAcct = accountRef.current;
      if (!activeAcct) {
        dispatch({ type: "FAIL_BEFORE_SEND", error: "Wallet disconnected before signing. Connect your wallet to continue." });
        return;
      }
      dispatch({ type: "START_SIGN", kind });
      const txPayload = buildTx();
      const hash = await sendEthTx(eth, activeAcct, txPayload);
      if (!mountedRef.current) return;

      dispatch({ type: "BROADCAST", hash });
      receiptAbortRef.current?.abort();
      const ctrl = new AbortController();
      receiptAbortRef.current = ctrl;

      const outcome = await waitForReceipt(hash, { timeoutMs: 90000, signal: ctrl.signal });
      if (!mountedRef.current || outcome.status === "aborted") return;

      if (outcome.status === "confirmed") {
        dispatch({ type: "CONFIRMED" });
        const info = { hash, kind, at: Date.now() };
        savePriorPayment(paidStorageKey, info);
        setPriorPaid(info);
      } else if (outcome.status === "reverted") {
        dispatch({ type: "REVERTED" });
      } else {
        dispatch({ type: "TIMED_OUT" });
      }
    } catch (e) {
      if (mountedRef.current) {
        dispatch({ type: "FAIL_BEFORE_SEND", error: walletError(e) });
      }
    }
  }

  async function payHype() {
    if (busy || tx.phase === "paid") return;
    dispatch({ type: "START_REQUOTE", kind: "hype" });
    let fresh;
    try {
      fresh = await fetchQuote(false);
      if (!mountedRef.current) return;
      if (!accountRef.current) {
        dispatch({ type: "FAIL_BEFORE_SEND", error: "Wallet disconnected while quoting. Reconnect to pay." });
        return;
      }
      if (!fresh || !fresh.tx) throw new Error("Could not get a fresh quote. Try again.");
    } catch (e) {
      if (mountedRef.current) {
        dispatch({ type: "FAIL_BEFORE_SEND", error: e.message || "Quote failed" });
      }
      return;
    }
    await submitAndConfirm(() => fresh.tx, "hype");
  }

  async function payShares() {
    if (busy || tx.phase === "paid") return;
    await submitAndConfirm(() => {
      const data = encodeFunctionData({ abi: transferAbi, functionName: "transfer", args: [inv.t, BigInt(inv.s)] });
      return { to: inv.c, value: "0", data };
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
  const busy = tx.phase === "requoting" || tx.phase === "signing" || tx.phase === "confirming";
  const isPaid = tx.phase === "paid";
  const canPay = !busy && !isPaid;
  const quoteExpired = !!(quote && quote.deadline && nowSec >= quote.deadline && !isPaid);
  const gift = !!inv.g;
  const demo = !!inv.d;
  const created = inv.ts ? new Date(inv.ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fullUrl = typeof window !== "undefined" ? window.location.href : "";
  const dappPath = typeof window !== "undefined" ? `${window.location.host}${window.location.pathname}${window.location.search}` : "";
  const metamaskUrl = dappPath ? `https://metamask.app.link/dapp/${dappPath}` : "";
  const coinbaseUrl = fullUrl ? `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(fullUrl)}` : "";
  const hasInjectedWallet = typeof window !== "undefined" && !!window.ethereum;
  const verifyCurl = `curl -s "${typeof window !== "undefined" ? window.location.origin : ""}/api/quote?composite=${inv.c}&shares=${exactSharesStr(inv.s)}&to=${inv.t}"`;
  const receiptSummary = `BasketPay Receipt | ${inv.m || "Payment"} | ${sharesDisplay(inv.s)} ${sym} to ${inv.t} | Elysium tx: ${tx.hash ? explorerTx(tx.hash) : "-"}`;

  const hypeBtnLabel = () => {
    if (tx.kind === "hype") {
      if (tx.phase === "requoting") return "Getting fresh quote…";
      if (tx.phase === "signing") return "Confirm in your wallet…";
      if (tx.phase === "confirming") return "Confirming on Elysium…";
    }
    return <>Pay with HYPE <small>· cap {hype(quote.maxHype)} HYPE</small></>;
  };

  const sharesBtnLabel = () => {
    if (tx.kind === "shares") {
      if (tx.phase === "signing") return "Confirm in your wallet…";
      if (tx.phase === "confirming") return "Confirming on Elysium…";
    }
    return <>Pay with {sharesDisplay(inv.s)} {sym} <small>· plain transfer</small></>;
  };

  return (
    <div className="ios-page pay-page">
      <div className="shell ios-shell">
        <div className="ios-topbar">
          <Link to="/" className="ios-back">
            <span className="ios-chev" aria-hidden="true">‹</span> BasketPay
          </Link>
          <span className="ios-net-pill">
            {demo ? "Sample Invoice · Live Quote" : "Elysium · 99901"}
          </span>
        </div>

        <div className="ios-pay-grid">
          {/* ---------- Left: iOS Wallet Pass / Invoice Card ---------- */}
          <div className="ios-pass-col">
            <div className={`invoice ios-pass ${gift ? "invoice-gift" : ""}`}>
              {gift && <div className="ios-gift-banner">🎁 A GIFT FOR YOU</div>}

              <div className="ios-pass-head">
                <span className="ios-pass-kicker">{gift ? "GIFT RECEIPT" : demo ? "SAMPLE INVOICE" : "INVOICE"}</span>
                <span className={`ios-status-badge ${isPaid ? "paid" : demo ? "sample" : ""}`}>
                  {isPaid ? "PAID" : demo ? "SAMPLE" : "UNPAID"}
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
                <span className="ios-live-mini">Elysium</span>
              </div>

              {priorPaid && !isPaid && (
                <div className="ios-warn-banner" role="status">
                  <b>Already paid in this browser session.</b>{" "}
                  Tx <a className="mono" href={explorerTx(priorPaid.hash)} target="_blank" rel="noreferrer">{shortAddr(priorPaid.hash)} ↗</a>.
                  Check the explorer before paying again to avoid a duplicate payment.
                </div>
              )}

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
                        <b>{quote.asOfBlock ? Number(quote.asOfBlock).toLocaleString("en-US") : "-"}</b>
                      </div>
                    </div>
                  </div>

                  {(qErr || quoteExpired) && !isPaid && (
                    <div className="ios-warn-banner" role="status">
                      {quoteExpired
                        ? <><b>Quote expired.</b> Refresh the quote before signing.</>
                        : <><b>Quote refresh failed:</b> {qErr}. Showing previous quote.</>}
                    </div>
                  )}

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
                              <td>{l.valueUsd == null ? "-" : usd(l.valueUsd)}</td>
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
                      disabled={loading || busy || isPaid}
                    >
                      {isPaid ? "Quote locked (paid)" : loading ? "Re-quoting…" : "↻ Refresh quote"}
                    </button>
                    <span>Simulated with <code>eth_call</code></span>
                  </div>

                  {/* ---------- Wallet / Action Buttons ---------- */}
                  {demo ? (
                    <div className="ios-demo-banner">
                      <b>This is a sample invoice.</b> The quote above is live on Elysium; payments are disabled on the sample.{" "}
                      <Link to="/new">Create your own payment link in 20 seconds →</Link>
                    </div>
                  ) : isPaid ? null : !account ? (
                    <div className="ios-action-stack">
                      <button
                        type="button"
                        className="btn btn-dark btn-ios-primary btn-block"
                        onClick={connect}
                        disabled={connecting}
                      >
                        {connecting ? "Connecting…" : "Connect wallet to pay"}
                      </button>
                      {!hasInjectedWallet && metamaskUrl && (
                        <div className="mobile-wallet-row">
                          <a className="btn btn-soft btn-ios-secondary" href={metamaskUrl} target="_blank" rel="noreferrer">
                            Open in MetaMask ↗
                          </a>
                          <a className="btn btn-soft btn-ios-secondary" href={coinbaseUrl} target="_blank" rel="noreferrer">
                            Coinbase Wallet ↗
                          </a>
                        </div>
                      )}
                      <p className="ios-caption center">
                        MetaMask, Rabby, Coinbase Wallet or any browser wallet. Auto-switches to Elysium (99901).
                      </p>
                      {wErr && <div className="ios-alert-err" role="alert">{wErr}</div>}
                    </div>
                  ) : (
                    <div className="ios-action-stack">
                      <div className="ios-connected-bar">
                        <span className="acct-chip">{shortAddr(account)}</span>
                        <button
                          type="button"
                          className="ios-link-btn"
                          onClick={disconnect}
                          disabled={busy}
                        >
                          Disconnect
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-dark btn-ios-primary btn-block"
                        onClick={payHype}
                        disabled={!canPay || loading}
                      >
                        {hypeBtnLabel()}
                      </button>

                      <div className="ios-or-divider"><span>or if you already hold {sym}</span></div>

                      <button
                        type="button"
                        className="btn btn-soft btn-ios-secondary btn-block"
                        onClick={payShares}
                        disabled={!canPay}
                      >
                        {sharesBtnLabel()}
                      </button>

                      <p className="ios-caption center">
                        Needs a small amount of HYPE for gas on Elysium. Paying in shares is a single ERC-20 transfer.
                      </p>
                    </div>
                  )}

                  {/* Explicit mutually-exclusive transaction outcome banners */}
                  {tx.phase === "idle" && tx.error && (
                    <div className="ios-alert-err" role="alert">
                      <b>Payment not sent.</b> {tx.error}
                    </div>
                  )}

                  {tx.phase === "confirming" && tx.hash && (
                    <div className="tx-box" role="status">
                      <span className="tx-k">Transaction sent, confirming…</span>
                      <a className="mono" href={explorerTx(tx.hash)} target="_blank" rel="noreferrer">{shortAddr(tx.hash)} ↗</a>
                    </div>
                  )}

                  {tx.phase === "reverted" && tx.hash && (
                    <div className="tx-box reverted" role="alert">
                      <span className="tx-k">Transaction reverted on-chain</span>
                      <a className="mono" href={explorerTx(tx.hash)} target="_blank" rel="noreferrer">{shortAddr(tx.hash)} ↗</a>
                      <p>{tx.error}</p>
                    </div>
                  )}

                  {tx.phase === "timed_out" && tx.hash && (
                    <div className="tx-box timed-out" role="alert">
                      <span className="tx-k">Confirmation timed out</span>
                      <a className="mono" href={explorerTx(tx.hash)} target="_blank" rel="noreferrer">{shortAddr(tx.hash)} ↗</a>
                      <p>{tx.error}</p>
                    </div>
                  )}

                  {tx.phase === "paid" && tx.hash && (
                    <>
                      <div className="tx-box ok" role="status">
                        <span className="tx-k">
                          {tx.verifiedFromLogs ? "Paid on-chain ✓ (verified from Elysium)" : "Paid on-chain ✓"}
                        </span>
                        <a className="mono" href={explorerTx(tx.hash)} target="_blank" rel="noreferrer">{shortAddr(tx.hash)} ↗</a>
                        <p>{sharesDisplay(inv.s)} {sym} {tx.kind === "shares" ? "transferred" : "minted"} to {shortAddr(inv.t)}.</p>
                        {tx.paidAt && (
                          <span className="tx-time">
                            {new Date(tx.paidAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC
                          </span>
                        )}
                      </div>
                      <div className="receipt-actions">
                        <button
                          type="button"
                          className="btn btn-soft btn-ios-secondary"
                          onClick={() => downloadReceiptPng({
                            memo: inv.m,
                            shares: sharesDisplay(inv.s),
                            symbol: sym,
                            usdAmount: inv.u ? usd(inv.u) : "",
                            payee: inv.t,
                            txHash: tx.hash,
                            method: tx.kind === "shares" ? "transfer" : "zap",
                            paidAt: tx.paidAt,
                          })}
                        >
                          Download Receipt (.png)
                        </button>
                        <button
                          type="button"
                          className="btn btn-soft btn-ios-secondary"
                          onClick={() => copyText(receiptSummary, "receipt")}
                        >
                          {copied === "receipt" ? "Copied ✓" : "Copy Summary"}
                        </button>
                      </div>
                      <Link className="btn btn-dark btn-ios-primary btn-block" to="/new">
                        Make your own payment link →
                      </Link>
                    </>
                  )}
                </>
              )}
            </div>

            {!isPaid && fullUrl && (
              <details className="ios-disclosure ios-verify-card">
                <summary>Pay from mobile (QR &amp; wallet links)</summary>
                <div className="qr-stage compact">
                  <div className="qr-frame">
                    <QrCode value={fullUrl} size={148} label="Invoice QR code" />
                  </div>
                  <span className="qr-cap">Scan with your phone camera or open directly in a mobile wallet</span>
                  <div className="mobile-wallet-row">
                    <a className="btn btn-soft btn-ios-secondary" href={metamaskUrl} target="_blank" rel="noreferrer">
                      Open in MetaMask ↗
                    </a>
                    <a className="btn btn-soft btn-ios-secondary" href={coinbaseUrl} target="_blank" rel="noreferrer">
                      Coinbase Wallet ↗
                    </a>
                  </div>
                </div>
              </details>
            )}

            <details className="ios-disclosure ios-verify-card">
              <summary>Verify this quote yourself</summary>
              <p className="ios-caption">
                Exact request this page makes: runs the same live Elysium simulation and returns the call your wallet signs.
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
