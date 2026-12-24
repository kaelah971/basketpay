import React, { useEffect, useMemo, useState } from "react";
import {
  FLAGSHIPS, REPO_URL, apiJson, isAddress, loadComposites,
  sharesDisplay, shortAddr, usd, usdToSharesWei, costBps, hype, encodePayload, ZERO,
} from "../lib.js";
import { Link } from "../App.jsx";
import QrCode from "../components/QrCode.jsx";

export default function Create({ query }) {
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState("");
  const [basket, setBasket] = useState(() => {
    const b = (query.get("b") || "MEGACAP").toUpperCase();
    const f = FLAGSHIPS.find((x) => x.symbol === b);
    return f ? f.address : FLAGSHIPS[0].address;
  });
  const [amount, setAmount] = useState(() => {
    const n = Number(query.get("usd") || 100);
    return n > 0 && n <= 100000 ? n : 100;
  });
  const [memo, setMemo] = useState("Design work, December 2026");
  const [payee, setPayee] = useState("");
  const [asGift, setAsGift] = useState(false);
  const [giftMsg, setGiftMsg] = useState("Happy holidays! A little slice of the basket.");
  const [err, setErr] = useState("");
  const [made, setMade] = useState(null);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(null);
  const [pvLoading, setPvLoading] = useState(false);
  const [pvErr, setPvErr] = useState("");

  const queryKey = query.toString();
  useEffect(() => {
    const b = (query.get("b") || "").toUpperCase();
    if (b) {
      const f = FLAGSHIPS.find((x) => x.symbol === b);
      if (f) setBasket(f.address);
    }
    const rawUsd = query.get("usd");
    if (rawUsd != null) {
      const n = Number(rawUsd);
      if (n > 0 && n <= 100000) setAmount(n);
    }
  }, [queryKey]);

  useEffect(() => {
    let live = true;
    loadComposites()
      .then((d) => { if (live) setList(d.composites); })
      .catch((e) => { if (live) setListErr(e.message || "Could not load composites"); });
    return () => { live = false; };
  }, []);

  const card = useMemo(
    () => (list || []).find((c) => c.address.toLowerCase() === basket.toLowerCase()),
    [list, basket]
  );
  const others = useMemo(
    () => (list || []).filter((c) => !c.byMontra && c.valueUsd && c.trusted && !c.inKindOnly && c.heldUsd >= 100).slice(0, 30),
    [list]
  );

  const amountValid = Number(amount) > 0 && Number(amount) <= 100000;
  const sharesWei = useMemo(() => {
    if (!card || !card.valueUsd || !amountValid) return null;
    try { return usdToSharesWei(amount, card.valueUsd); } catch { return null; }
  }, [card, amount, amountValid]);

  useEffect(() => {
    if (!sharesWei) { setPreview(null); setPvErr(""); setPvLoading(false); return; }
    const ctrl = new AbortController();
    setPvLoading(true);
    setPvErr("");
    const t = setTimeout(async () => {
      try {
        const q = await apiJson(
          `/api/quote?composite=${basket}&shares=${sharesDisplay(sharesWei)}`,
          { signal: ctrl.signal }
        );
        if (!ctrl.signal.aborted) { setPreview(q); setPvErr(""); }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setPreview(null);
        setPvErr(e.message || "Could not simulate quote");
      } finally {
        if (!ctrl.signal.aborted) setPvLoading(false);
      }
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [basket, sharesWei]);

  function pickBasket(addr) {
    setBasket(addr);
    setMade(null);
  }

  function makeLink(e) {
    e.preventDefault();
    setErr("");
    const t = payee.trim();
    if (!card) { setErr("Choose a composite first."); return; }
    if (!card.valueUsd) { setErr("This composite has no trusted USD value right now. Pick another."); return; }
    if (!isAddress(t) || t.toLowerCase() === ZERO) { setErr("Enter the wallet address you want to be paid at (0x…)."); return; }
    if (!(Number(amount) > 0) || Number(amount) > 100000) { setErr("Enter an invoice amount between $1 and $100,000."); return; }
    if (!sharesWei) { setErr("Amount is too small for this basket. Increase it."); return; }
    const payload = {
      v: 1, c: card.address, s: sharesWei, y: card.symbol,
      m: (memo || "").trim().slice(0, 160),
      t, u: Number(amount),
      ...(asGift ? { g: (giftMsg || "").trim().slice(0, 200) || "A gift for you." } : {}),
      ts: Date.now(),
    };
    const token = encodePayload(payload);
    const link = `${window.location.origin}/pay/${token}`;
    setMade({ link, token, payload, card, sharesWei });
    setCopied(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  async function copy() {
    if (!made) return;
    try { await navigator.clipboard.writeText(made.link); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { setErr("Copy failed. Select the link text and copy it manually."); }
  }

  async function shareLink() {
    if (!made || typeof navigator === "undefined" || !navigator.share) return;
    try {
      await navigator.share({
        title: `BasketPay invoice (${usd(made.payload.u)})`,
        text: `Pay ${sharesDisplay(made.sharesWei)} ${made.card.symbol} (${usd(made.payload.u)}) via BasketPay`,
        url: made.link,
      });
    } catch { /* user cancelled share sheet */ }
  }

  const validPayee = isAddress(payee.trim()) && payee.trim().toLowerCase() !== ZERO;

  return (
    <div className="ios-page">
      <div className="shell ios-shell">
        <div className="ios-topbar">
          <Link to="/" className="ios-back">
            <span className="ios-chev" aria-hidden="true">‹</span> Home
          </Link>
          <span className="ios-net-pill">Elysium · 99901</span>
        </div>

        <div className="ios-header">
          <h1 className="ios-title">Create a <em>payment link</em></h1>
          <p className="ios-subtitle">
            Fix your invoice in basket shares. Your client pays HYPE in one tap and shares mint straight to your wallet.
          </p>
        </div>

        {!made ? (
          <div className="ios-create-grid">
            <form className="ios-form-col" onSubmit={makeLink}>
              {/* Group 1: Basket picker */}
              <div className="ios-section">
                <div className="ios-section-title">1. Receive Basket</div>
                <div className="ios-basket-grid" role="tablist" aria-label="Basket">
                  {FLAGSHIPS.map((f) => {
                    const c = (list || []).find((x) => x.address.toLowerCase() === f.address.toLowerCase());
                    const active = basket === f.address.toLowerCase();
                    return (
                      <button
                        key={f.symbol}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={`ios-basket-tile ${active ? "on" : ""}`}
                        onClick={() => pickBasket(f.address.toLowerCase())}
                      >
                        <div className="ibt-top">
                          <b>{f.symbol}</b>
                          <span className={`ibt-radio ${active ? "on" : ""}`}>{active ? "✓" : ""}</span>
                        </div>
                        <span className="ibt-blurb">{f.blurb}</span>
                        <em className="ibt-price">{c?.valueUsd ? `${usd(c.valueUsd)} / share` : "…"}</em>
                      </button>
                    );
                  })}
                </div>

                {others.length > 0 && (
                  <div className="ios-group ios-other-group">
                    <label className="ios-row-select" htmlFor="other">
                      <span>More composites</span>
                      <select
                        id="other"
                        value={others.some((c) => c.address.toLowerCase() === basket) ? basket : ""}
                        onChange={(e) => e.target.value && pickBasket(e.target.value)}
                      >
                        <option value="">{others.length} available</option>
                        {others.map((c) => (
                          <option key={c.address} value={c.address.toLowerCase()}>
                            {c.symbol}: {c.name} · {usd(c.valueUsd)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
                {!card && list && <p className="ios-caption">Loading basket…</p>}
                {listErr && <p className="ios-err-inline">{listErr}</p>}
              </div>

              {/* Group 2: Invoice details (iOS grouped inset card) */}
              <div className="ios-section">
                <div className="ios-section-title">2. Invoice Details</div>
                <div className="ios-group">
                  <div className="ios-field-row ios-amt-field">
                    <div className="ios-field-head">
                      <label htmlFor="amt">Amount (USD)</label>
                      {card?.valueUsd && sharesWei && (
                        <span className="ios-shares-badge">
                          = {sharesDisplay(sharesWei)} {card.symbol}
                        </span>
                      )}
                    </div>
                    <div className="ios-big-amt">
                      <span>$</span>
                      <input
                        id="amt"
                        type="number"
                        min="1"
                        max="100000"
                        step="1"
                        value={amount}
                        onChange={(e) => { setAmount(e.target.value === "" ? "" : Number(e.target.value)); setMade(null); }}
                      />
                    </div>
                    <div className="ios-chip-row">
                      {[25, 50, 100, 500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`ios-pill-chip ${Number(amount) === v ? "on" : ""}`}
                          onClick={() => { setAmount(v); setMade(null); }}
                        >
                          ${v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ios-field-row">
                    <div className="ios-field-head">
                      <label htmlFor="payee">Pay to wallet</label>
                      {validPayee && <span className="ios-valid-pill">✓ Valid address</span>}
                    </div>
                    <input
                      id="payee"
                      className="ios-text-input mono"
                      type="text"
                      inputMode="text"
                      autoComplete="off"
                      spellCheck="false"
                      placeholder="0x… your Elysium wallet address"
                      value={payee}
                      onChange={(e) => { setPayee(e.target.value); setMade(null); }}
                    />
                  </div>

                  <div className="ios-field-row">
                    <div className="ios-field-head">
                      <label htmlFor="memo">Memo</label>
                      <span className="ios-opt">Shown on invoice</span>
                    </div>
                    <input
                      id="memo"
                      className="ios-text-input"
                      type="text"
                      maxLength={160}
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="Design work, December 2026"
                    />
                  </div>

                  <div className="ios-field-row ios-switch-row">
                    <div className="ios-switch-copy">
                      <b>Send as a Gift Card</b>
                      <span>Adds a festive card and note to the pay sheet</span>
                    </div>
                    <label className="ios-switch" aria-label="Make it a gift">
                      <input
                        type="checkbox"
                        checked={asGift}
                        onChange={(e) => { setAsGift(e.target.checked); setMade(null); }}
                      />
                      <span className="ios-slider" />
                    </label>
                  </div>

                  {asGift && (
                    <div className="ios-field-row ios-gift-reveal">
                      <label htmlFor="giftMsg" className="ios-small-lbl">Gift message</label>
                      <input
                        id="giftMsg"
                        type="text"
                        className="ios-text-input"
                        maxLength={200}
                        value={giftMsg}
                        onChange={(e) => setGiftMsg(e.target.value)}
                        placeholder="Happy holidays…"
                      />
                    </div>
                  )}
                </div>
                <p className="ios-caption">
                  Shares are fixed at today’s {card?.valueUsd ? usd(card.valueUsd) : "current"} per share. BasketPay never holds funds or asks for a key.
                </p>
              </div>

              {err && <div className="ios-alert-err" role="alert">{err}</div>}

              <button type="submit" className="btn btn-dark btn-ios-primary btn-block">
                Create Payment Link
              </button>
              <p className="ios-caption center">
                Free · No sign-up · Everything lives inside the link URL.
              </p>
            </form>

            {/* Sticky iOS Live Preview Column */}
            <aside className="ios-preview-col">
              <div className="ios-section-title">Live Settlement Preview</div>
              <div className="ios-sheet-card pv">
                <div className="ios-sheet-card-head">
                  <span>{asGift ? "🎁 Gift Preview" : "Invoice Preview"}</span>
                  <span className="ios-live-mini">
                    {pvLoading ? "Re-quoting…" : "Quote"}
                  </span>
                </div>

                <div className="ios-pv-hero">
                  <span className="ios-pv-k">You receive</span>
                  <strong className="ios-pv-val">
                    {sharesWei && card ? `${sharesDisplay(sharesWei)} ${card.symbol}` : "-"}
                  </strong>
                  <small>
                    {preview
                      ? `Redeemable for ${usd(preview.navUsd)}`
                      : (amount ? `Fixed at ${usd(amount)}` : "Enter an amount")}
                  </small>
                </div>

                <div className="ios-kv-list">
                  <div className="ios-kv">
                    <span>Client pays right now</span>
                    <b>
                      {preview ? `${hype(preview.spentHype)} HYPE` : (!amountValid ? "Enter $1 to $100,000" : pvErr ? "Unavailable" : "…")}
                      {preview && <small> ({usd(preview.spendUsd)})</small>}
                    </b>
                  </div>
                  <div className="ios-kv">
                    <span>All-in cost</span>
                    <b className={(preview?.executionCostBps ?? 0) > 50 ? "warn" : "good"}>
                      {preview ? costBps(preview.executionCostBps) : "-"}
                      {preview && <small> before gas</small>}
                    </b>
                  </div>
                  <div className="ios-kv">
                    <span>Recipient wallet</span>
                    <b className="mono">{validPayee ? shortAddr(payee.trim()) : "Enter 0x…"}</b>
                  </div>
                  <div className="ios-kv">
                    <span>Memo</span>
                    <b className="truncate">{memo || "Payment"}</b>
                  </div>
                </div>
                {pvErr && <p className="ios-err-inline">Preview quote failed: {pvErr}</p>}
              </div>

              <div className="ios-info-group">
                <div className="ios-info-item">
                  <strong>1-tap client checkout</strong>
                  <p>Client pays HYPE via Montra’s zap or transfers shares directly if they already hold {card?.symbol || "the basket"}.</p>
                </div>
                <div className="ios-info-item">
                  <strong>Zero custody</strong>
                  <p>Shares mint straight to your wallet. Redeem anytime on <a href="https://composites.montramarkets.xyz" target="_blank" rel="noreferrer">Composites ↗</a>.</p>
                </div>
                <div className="ios-info-item">
                  <strong>Verified on Elysium</strong>
                  <p>12/12 bounded mainnet simulations passed · 28.5 bps median at $100. <a href={REPO_URL} target="_blank" rel="noreferrer">Receipts ↗</a></p>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          /* iOS Share Sheet / Payment Link Ready */
          <div className="ios-made-wrap">
            <div className="ios-sheet-card made">
              <div className="ios-made-icon" aria-hidden="true">✓</div>
              <h2>Payment link ready</h2>
              <p className="ios-made-sub">
                Send this link to your client. When paid, <b>{sharesDisplay(made.sharesWei)} {made.card.symbol}</b>{" "}
                mints directly to <code className="mono">{shortAddr(made.payload.t)}</code>.
              </p>

              <div className="qr-stage">
                <div className="qr-frame">
                  <QrCode value={made.link} size={160} label="Scan to open payment link" />
                </div>
                <span className="qr-cap">Scan with a phone camera to open and pay</span>
              </div>

              <div className="link-box">
                <input readOnly value={made.link} onFocus={(e) => e.target.select()} aria-label="Payment link" />
                <button type="button" className="btn btn-dark btn-pill" onClick={copy}>
                  {copied ? "Copied ✓" : "Copy Link"}
                </button>
              </div>

              <div className="ios-made-actions">
                <Link className="btn btn-dark btn-ios-primary" to={`/pay/${made.token}`}>
                  Open Payment Page →
                </Link>
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <button type="button" className="btn btn-soft btn-ios-secondary" onClick={shareLink}>
                    Share
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-soft btn-ios-secondary"
                  onClick={() => { setMade(null); setErr(""); }}
                >
                  Edit Invoice
                </button>
              </div>

              {made.payload.g && (
                <div className="ios-gift-note">🎁 Gift card enabled: <em>“{made.payload.g}”</em></div>
              )}

              <details className="ios-disclosure">
                <summary>What is inside the link?</summary>
                <pre>{JSON.stringify(made.payload, null, 2)}</pre>
                <p className="ios-caption">
                  Only the composite address, share amount, your wallet address, dollar amount and memo. Nothing secret or stored on a server.
                </p>
              </details>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
