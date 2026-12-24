import React, { useEffect, useMemo, useState } from "react";
import { FLAGSHIPS, REPO_URL, SAMPLE_INVOICE, apiJson, isAddress, loadComposites, sharesDisplay, shortAddr, usd, usdToSharesWei, costBps, hype, encodePayload, ZERO } from "../lib.js";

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
  const [memo, setMemo] = useState("Design work — December 2026");
  const [payee, setPayee] = useState("");
  const [asGift, setAsGift] = useState(false);
  const [giftMsg, setGiftMsg] = useState("Happy holidays — a little slice of the basket.");
  const [err, setErr] = useState("");
  const [made, setMade] = useState(null);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(null);
  const [pvLoading, setPvLoading] = useState(false);

  useEffect(() => {
    let live = true;
    loadComposites().then((d) => { if (live) setList(d.composites); }).catch((e) => { if (live) setListErr(e.message || "Could not load composites"); });
    return () => { live = false; };
  }, []);

  const card = useMemo(() => (list || []).find((c) => c.address.toLowerCase() === basket.toLowerCase()), [list, basket]);
  // Other composites are offered only when priced, trusted, zap-reachable and holding at least $100 of value.
  // (In the 47-composite $100 sweep, smaller baskets quoted at +130 to +201,783 bps — not fair to offer as invoices.)
  const others = useMemo(() => (list || []).filter((c) => !c.byMontra && c.valueUsd && c.trusted && !c.inKindOnly && c.heldUsd >= 100).slice(0, 30), [list]);

  // shares are fixed when the link is made, at the current share value
  const sharesWei = useMemo(() => {
    if (!card || !card.valueUsd || !(Number(amount) > 0)) return null;
    try { return usdToSharesWei(amount, card.valueUsd); } catch { return null; }
  }, [card, amount]);

  // live preview of what the payer will send (simulated)
  useEffect(() => {
    if (!sharesWei) { setPreview(null); return; }
    let cancelled = false;
    setPvLoading(true);
    const t = setTimeout(async () => {
      try {
        const q = await apiJson(`/api/quote?composite=${basket}&shares=${sharesDisplay(sharesWei)}`);
        if (!cancelled) setPreview(q);
      } catch { if (!cancelled) setPreview(null); }
      finally { if (!cancelled) setPvLoading(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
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
    if (!card.valueUsd) { setErr("This composite has no trusted USD value right now — pick another."); return; }
    if (!isAddress(t) || t.toLowerCase() === ZERO) { setErr("Enter the wallet address you want to be paid at (0x…)."); return; }
    if (!(Number(amount) > 0) || Number(amount) > 100000) { setErr("Enter an invoice amount between $1 and $100,000."); return; }
    if (!sharesWei) { setErr("Amount is too small for this basket — increase it."); return; }
    const payload = {
      v: 1, c: card.address, s: sharesWei, y: card.symbol,
      m: (memo || "").trim().slice(0, 160),
      t, u: Number(amount),
      ...(asGift ? { g: (giftMsg || "").trim().slice(0, 200) || "A gift for you." } : {}),
      ts: Date.now(),
    };
    const link = `${window.location.origin}${window.location.pathname}#/pay/${encodePayload(payload)}`;
    setMade({ link, payload, card, sharesWei });
    setCopied(false);
  }

  async function copy() {
    if (!made) return;
    try { await navigator.clipboard.writeText(made.link); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { setErr("Copy failed — select the link text and copy it manually."); }
  }

  return (
    <div className="page">
      <div className="shell page-narrow">
        <p className="eyebrow"><a href="#/" className="crumb">← Home</a></p>
        <h1 className="page-title">Create a <em>payment link.</em></h1>
        <p className="page-lead">
          Pick the basket you want to be paid in and the wallet that should receive it. Your invoice is fixed in shares of
          that basket; the client pays HYPE and the shares are minted straight to you.
        </p>

        {!made && (
          <form className="card form" onSubmit={makeLink}>
            <div className="form-block">
              <label className="field-label">You get paid in</label>
              <div className="tabs tabs-4" role="tablist" aria-label="Basket">
                {FLAGSHIPS.map((f) => {
                  const c = (list || []).find((x) => x.address.toLowerCase() === f.address.toLowerCase());
                  return (
                    <button key={f.symbol} type="button" role="tab" aria-selected={basket === f.address.toLowerCase()} className={`tab tab-card ${basket === f.address.toLowerCase() ? "on" : ""}`} onClick={() => pickBasket(f.address.toLowerCase())}>
                      <b>{f.symbol}</b>
                      <span>{f.blurb}</span>
                      <em>{c?.valueUsd ? `${usd(c.valueUsd)} / share` : "…"}</em>
                    </button>
                  );
                })}
              </div>
              {others.length > 0 && (
                <div className="other-row">
                  <label htmlFor="other" className="small-label">Or another zap-reachable composite</label>
                  <select id="other" value={others.some((c) => c.address.toLowerCase() === basket) ? basket : ""} onChange={(e) => e.target.value && pickBasket(e.target.value)}>
                    <option value="">Choose… ({others.length} available)</option>
                    {others.map((c) => (
                      <option key={c.address} value={c.address.toLowerCase()}>{c.symbol} — {c.name} · {usd(c.valueUsd)} / share</option>
                    ))}
                  </select>
                  <p className="hint">Other composites appear only when priced, trusted, zap-reachable and holding at least $100 — smaller baskets took +1.3% to +2,000% to quote at $100 in our sweep.</p>
                </div>
              )}
              {!card && list && <p className="hint">Loading basket…</p>}
              {listErr && <p className="err">{listErr}</p>}
            </div>

            <div className="form-row">
              <div className="form-block">
                <label className="field-label" htmlFor="amt">Invoice amount (USD)</label>
                <div className="amt-row small">
                  <span className="amt-prefix">$</span>
                  <input id="amt" type="number" min="1" max="100000" step="1" value={amount} onChange={(e) => { setAmount(e.target.value === "" ? "" : Number(e.target.value)); setMade(null); }} />
                </div>
                <p className="hint">
                  {card?.valueUsd && sharesWei ? <>Fixes <b>{sharesDisplay(sharesWei)} {card.symbol}</b> at today's {usd(card.valueUsd)} per share. The dollar value of those shares moves with the basket until it is paid.</> : "Enter an amount."}
                </p>
              </div>
              <div className="form-block">
                <label className="field-label" htmlFor="payee">Pay to this wallet</label>
                <input id="payee" className="mono-input" type="text" inputMode="text" autoComplete="off" spellCheck="false" placeholder="0x… your wallet address" value={payee} onChange={(e) => { setPayee(e.target.value); setMade(null); }} />
                <p className="hint">Use a wallet you control on Elysium (chain 99901). BasketPay never holds it or asks for a key.</p>
              </div>
            </div>

            <div className="form-block">
              <label className="field-label" htmlFor="memo">What is it for? <span className="opt">shown on the invoice</span></label>
              <input id="memo" type="text" maxLength={160} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Design work — December 2026" />
            </div>

            <div className="gift-box">
              <label className="check">
                <input type="checkbox" checked={asGift} onChange={(e) => { setAsGift(e.target.checked); setMade(null); }} />
                <span><b>Make it a gift</b> — adds a card and message to the pay page. The payment works exactly the same.</span>
              </label>
              {asGift && (
                <input type="text" className="gift-input" maxLength={200} value={giftMsg} onChange={(e) => setGiftMsg(e.target.value)} placeholder="Happy holidays…" aria-label="Gift message" />
              )}
            </div>

            {preview && card && (
              <div className="pv">
                <div>
                  <span className="pv-k">Client pays right now</span>
                  <b>{hype(preview.spentHype)} HYPE <small>({usd(preview.spendUsd)})</small></b>
                </div>
                <div>
                  <span className="pv-k">You receive</span>
                  <b>{sharesDisplay(preview.sharesWei)} {preview.composite.symbol} <small>redeemable for {usd(preview.navUsd)}</small></b>
                </div>
                <div>
                  <span className="pv-k">All-in cost</span>
                  <b>{costBps(preview.executionCostBps)} <small>before gas · live simulation</small></b>
                </div>
                {pvLoading && <span className="pv-load">re-quoting…</span>}
              </div>
            )}

            {err && <p className="err form-err" role="alert">{err}</p>}
            <div className="form-submit">
              <button type="submit" className="btn btn-ink btn-lg">Create payment link</button>
              <span className="hint">Free. No sign-up. The link lives in the URL; nothing is uploaded.</span>
            </div>
          </form>
        )}

        {made && (
          <div className="card made">
            <div className="made-head">
              <span className="made-check">✓</span>
              <div>
                <h2>Your payment link is ready.</h2>
                <p>Send it to your client. When they pay, <b>{sharesDisplay(made.sharesWei)} {made.card.symbol}</b> are minted straight to {shortAddr(made.payload.t)}.</p>
              </div>
            </div>
            <div className="link-box">
              <input readOnly value={made.link} onFocus={(e) => e.target.select()} aria-label="Payment link" />
              <button type="button" className="btn btn-ink" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
            <div className="made-actions">
              <a className="btn btn-gold" href={`#/pay/${encodePayload(made.payload)}`}>Open the payment page →</a>
              <button type="button" className="btn btn-ghost" onClick={() => { setMade(null); setErr(""); }}>Edit invoice</button>
            </div>
            {made.payload.g && (
              <p className="hint">🎁 Gift card enabled: <em>“{made.payload.g}”</em></p>
            )}
            <details className="details">
              <summary>What is inside the link?</summary>
              <pre>{JSON.stringify(made.payload, null, 2)}</pre>
              <p className="hint">Only the composite address, the share amount, your wallet address, the amount and the memo. Nothing secret — treat the link like an invoice you would email.</p>
            </details>
          </div>
        )}

        <div className="explain-row">
          <div>
            <h3>When your client opens it</h3>
            <p>They see the invoice, the live quote in HYPE, and two ways to pay: <b>pay with HYPE</b> (one zap call, shares minted to you) or, if they already hold the basket, <b>pay in shares</b> (a plain token transfer). No account, no email, no BasketPay custody.</p>
          </div>
          <div>
            <h3>What you do afterwards</h3>
            <p>Nothing. The shares sit in your wallet as a normal ERC-20. Redeem them for the tokens inside on the <a href="https://composites.montramarkets.xyz" target="_blank" rel="noreferrer">Composites site</a> or sell them in the composite's pool whenever you like.</p>
          </div>
          <div>
            <h3>Proof it works</h3>
            <p>12 of 12 bounded mainnet simulations passed at $25, $100 and $500. Median all-in cost on a $100 invoice was 28.5 bps over redeem value. <a href={REPO_URL} target="_blank" rel="noreferrer">Read the receipts ↗</a></p>
          </div>
        </div>
      </div>
    </div>
  );
}
