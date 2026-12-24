import React, { useEffect, useMemo, useRef, useState } from "react";
import { FLAGSHIPS, SAMPLE_INVOICE, apiJson, loadComposites, usd, hype, costBps, sharesDisplay, usdToSharesWei, REPO_URL } from "../lib.js";
import { Link, go } from "../App.jsx";
import proof from "../../evidence/receipts/quotes-summary.json";
import sweep from "../../evidence/receipts/sweep-summary.json";
import sweepPre from "../../evidence/receipts/sweep-summary-pre-fix.json";
import adversarial from "../../evidence/receipts/adversarial.json";
import gas from "../../evidence/receipts/historical-gas.json";
import forward from "../../evidence/receipts/quotes-forward-summary.json";

const agg = proof.aggregates;
const fwdAgg = forward.aggregates;
const SIZE_ROWS = proof.cases.filter((c) => !c.error);
const singleBuys = gas.txs.filter((t) => t.kind === "buy" && t.to.toLowerCase() === "0x8d92c4691a737840c7555fc00fbbb84df5190490");
const gasLow = Math.min(...singleBuys.map((t) => t.feeUsd));
const gasHigh = Math.max(...singleBuys.map((t) => t.feeUsd));

function FallbackWeights({ symbol }) {
  const w = {
    MEGACAP: [["wSPYx", 4000], ["wQQQx", 3000], ["wNVDAx", 3000]],
    COMPUTE: [["wNVDAx", 3200], ["EQSPCX", 2600], ["EQANT", 2300], ["EQMU", 1900]],
    BEDROCK: [["WHYPE", 5300], ["KNTQ", 2800], ["MONTRA", 1900]],
    ELON: [["EQSPCX", 5500], ["EQTSLA", 4500]],
  }[symbol] || [];
  return <CompositionBar legs={w.map(([s, bps]) => ({ symbol: s, weightBps: bps }))} />;
}

export function CompositionBar({ legs }) {
  const total = legs.reduce((a, l) => a + (l.weightBps || 0), 0) || 1;
  return (
    <div className="comp">
      <div className="comp-bar" role="img" aria-label={"What one share holds: " + legs.map((l) => `${l.symbol} ${(l.weightBps / 100).toFixed(1)}%`).join(", ")}>
        {legs.map((l, i) => (
          <span key={l.address || l.symbol} className={`seg seg-${i % 5}`} style={{ width: `${(l.weightBps / total) * 100}%` }} title={`${l.symbol} ${(l.weightBps / 100).toFixed(1)}%`} />
        ))}
      </div>
      <div className="comp-legend">
        {legs.map((l, i) => (
          <span key={l.address || l.symbol}><i className={`dot seg-${i % 5}`} />{l.symbol} <b>{(l.weightBps / 100).toFixed(1)}%</b></span>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const [list, setList] = useState(null);
  const [listErr, setListErr] = useState(false);
  const [symbol, setSymbol] = useState("MEGACAP");
  const [amount, setAmount] = useState(100);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const reqRef = useRef(0);

  const loadList = (force = false) => {
    setListErr(false);
    loadComposites({ force })
      .then((d) => setList(d.composites))
      .catch(() => setListErr(true));
  };

  useEffect(() => {
    let live = true;
    loadComposites()
      .then((d) => { if (live) setList(d.composites); })
      .catch(() => { if (live) setListErr(true); });
    return () => { live = false; };
  }, []);

  const flagship = FLAGSHIPS.find((f) => f.symbol === symbol) || FLAGSHIPS[0];
  const card = useMemo(() => (list || []).find((c) => c.address.toLowerCase() === flagship.address.toLowerCase()), [list, flagship.address]);
  const shareValue = card && card.valueUsd ? card.valueUsd : null;

  const [debounced, setDebounced] = useState(amount);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(amount), 300);
    return () => clearTimeout(t);
  }, [amount]);

  const usdNum = Number(debounced);
  const amountInvalid = debounced === "" || !Number.isFinite(usdNum) || usdNum <= 0 || usdNum > 100000;

  useEffect(() => {
    if (!shareValue) return;
    if (amountInvalid) {
      reqRef.current += 1;
      setQuote(null);
      setErr("");
      setLoading(false);
      return;
    }
    let sharesWei;
    try { sharesWei = usdToSharesWei(usdNum, shareValue); } catch {
      reqRef.current += 1;
      setQuote(null);
      setErr("Amount is too small for this basket.");
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    const id = ++reqRef.current;
    setLoading(true);
    setErr("");
    (async () => {
      try {
        const q = await apiJson(
          `/api/quote?composite=${flagship.address}&shares=${sharesDisplay(sharesWei)}`,
          { signal: ctrl.signal }
        );
        if (!ctrl.signal.aborted && reqRef.current === id) { setQuote(q); setErr(""); }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        if (reqRef.current === id) { setQuote(null); setErr(e.message || "Quote failed"); }
      } finally {
        if (!ctrl.signal.aborted && reqRef.current === id) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [debounced, amountInvalid, usdNum, shareValue, flagship.address]);

  const activeQuote = quote && quote.composite?.address?.toLowerCase() === flagship.address.toLowerCase() ? quote : null;

  const otherCount = useMemo(
    () => (list || []).filter((c) => !c.byMontra && c.valueUsd && c.trusted && !c.inKindOnly && c.heldUsd >= 100).length,
    [list]
  );

  return (
    <div className="landing">
      {/* ---------------- HERO ---------------- */}
      <section className="hero">
        <div className="shell hero-center">
          <div className="status-pill">
            Montra Composites · Elysium
          </div>

          <h1 className="hero-title">
            Get paid in<br />
            a whole <em>basket.</em>
          </h1>

          <p className="hero-sub">
            Send a payment link for any dollar amount. Your client pays in HYPE, and your wallet
            receives a basket of stocks or tokens automatically in one step.
          </p>

          <div className="hero-actions">
            <Link className="btn btn-dark btn-pill btn-lg" to="/new">Create a Payment Link</Link>
            <Link className="btn btn-soft btn-pill btn-lg" to={SAMPLE_INVOICE}>Try Sample Invoice</Link>
          </div>

          <div className="trust-row">
            <div className="avatar-stack" aria-hidden="true">
              <span className="av av-1">S</span>
              <span className="av av-2">Q</span>
              <span className="av av-3">N</span>
              <span className="av av-4">H</span>
            </div>
            <p>
              <strong>MEGACAP, COMPUTE, BEDROCK &amp; ELON</strong> · Zero extra fees · Non-custodial
            </p>
          </div>

          {/* Centerpiece iOS-style floating Wallet Card */}
          <div className="hero-stage" aria-hidden="true">
            <div className="float-badge fb-left">
              <span className="fb-dot seg-0" /> wSPYx <b>40%</b>
            </div>
            <div className="float-badge fb-right">
              <span className="fb-dot seg-1" /> wNVDAx <b>30%</b>
            </div>
            <div className="float-badge fb-bottom">
              <span className="fb-dot seg-2" /> wQQQx <b>30%</b>
            </div>

            <div className="ios-hero-sheet">
              <div className="ios-sheet-handle" />
              <div className="ios-sheet-top">
                <div className="ios-sheet-brand">
                  <span className="ios-app-icon">
                    <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true">
                      <path d="M16 27h32l-4.5 19a4.5 4.5 0 0 1-4.4 3.5H24.9a4.5 4.5 0 0 1-4.4-3.5L16 27Z" fill="#ffffff" />
                      <path d="M23 27c0-8.2 4-13 9-13s9 4.8 9 13" fill="none" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" />
                      <circle cx="26" cy="37" r="2.6" fill="#111113" />
                      <circle cx="32" cy="37" r="2.6" fill="#007aff" />
                      <circle cx="38" cy="37" r="2.6" fill="#34c759" />
                    </svg>
                  </span>
                  <div>
                    <strong>BasketPay</strong>
                    <span>Elysium · Chain 99901</span>
                  </div>
                </div>
                <span className="ios-pill-green">1 signature</span>
              </div>

              <div className="ios-sheet-amount">
                <span>Invoice settled as</span>
                <strong>10.02 <em>MEGACAP</em></strong>
                <small>$100.00 · Design work, Dec 2026</small>
              </div>

              <div className="ios-sheet-rows">
                <div><span>Client sends</span><b>1.47 HYPE</b></div>
                <div><span>Lands directly in</span><code>0x9a4f…21c8</code></div>
                <div><span>Protocol</span><b>CompositeZapV3</b></div>
              </div>

              <div className="ios-sheet-footer">
                <span className="ios-check-pill">✓ Minted straight to your wallet</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- EDITORIAL STATEMENT ---------------- */}
      <section className="statement-band">
        <div className="shell">
          <p className="statement">
            <span>Invoice in dollars</span>
            <span className="inline-chip">
              <i className="ic-dot seg-0" />
              <b>$100</b>
              <small>MEGACAP</small>
            </span>
            <span>settled on-chain,</span>{" "}
            <br className="br-desktop" />
            <span>one signature</span>
            <span className="inline-chip">
              <i className="ic-dot seg-1" />
              <b>HYPE</b>
              <small>→ zapIn</small>
            </span>
            <span className="muted-span">no new contracts, zero custody,</span>{" "}
            <br className="br-desktop" />
            <span className="muted-span">and redeemable anytime</span>
            <span className="inline-chip">
              <i className="ic-dot seg-2" />
              <b>{sweep.succeeded}/{sweep.attempted}</b>
              <small>baskets</small>
            </span>
          </p>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS (Reference Split Cards) ---------------- */}
      <section className="section" id="how">
        <div className="shell">
          <div className="center-head">
            <h2>How it <em>Works</em></h2>
            <p>
              We’ve stripped basket payments down to what matters most: a thin, non-custodial interface
              over Montra’s official <code>CompositeZapV3</code>.
            </p>
          </div>

          <div className="process-stack">
            {/* Step 1 */}
            <article className="process-card">
              <div className="process-copy">
                <span className="step-circle">1</span>
                <h3>Create a Payment Link</h3>
                <p>
                  Pick a basket, set your dollar invoice, and paste your wallet address. The invoice fixes
                  exact basket shares right inside the URL, with no account and no server holding your money.
                </p>
                <div className="process-meta">Stateless link · ~20 seconds · Free</div>
              </div>
              <div className="process-visual">
                <div className="mock-chat">
                  <div className="chat-row">
                    <span className="chat-av a1">C</span>
                    <div className="bubble bubble-in">Ready to settle the December design invoice?</div>
                  </div>
                  <div className="chat-row">
                    <span className="chat-av a1">C</span>
                    <div className="bubble bubble-in">Send me your wallet or payment link.</div>
                  </div>
                  <div className="chat-row out">
                    <div className="bubble bubble-card">
                      <span className="bc-k">basketpay.vercel.app/pay/…</span>
                      <b>$100.00 → 10.02 MEGACAP</b>
                      <small>Tap to pay with HYPE · 1 signature</small>
                    </div>
                    <span className="chat-av a2">You</span>
                  </div>
                  <div className="chat-row">
                    <span className="chat-av a1">C</span>
                    <div className="bubble bubble-in">Done, paid in one tap!</div>
                  </div>
                </div>
              </div>
            </article>

            {/* Step 2 */}
            <article className="process-card">
              <div className="process-copy">
                <span className="step-circle">2</span>
                <h3>Client Pays in HYPE</h3>
                <p>
                  They open the link, see a live Elysium quote with a strict slippage cap, and sign once.
                  Montra’s zap buys each token along the best route, mints the shares to your wallet, and
                  refunds any unused HYPE in the same transaction.
                </p>
                <div className="process-meta">1 signature · +1% leg cap · 10-min deadline</div>
              </div>
              <div className="process-visual">
                <div className="mock-sheet">
                  <div className="ms-head">
                    <span className="ms-title">Pay Invoice</span>
                    <span className="ms-live">Elysium</span>
                  </div>
                  <div className="ms-hero">
                    <span>Payer sends</span>
                    <strong>1.4692 <small>HYPE</small></strong>
                    <em>≈ $100.49 · Cap 1.4839 HYPE</em>
                  </div>
                  <div className="ms-list">
                    <div><span>Route</span><b>CompositeZapV3.zapIn</b></div>
                    <div><span>All-in cost</span><b className="txt-green">+28.5 bps median</b></div>
                  </div>
                  <div className="ms-btn">Confirm with Wallet</div>
                </div>
              </div>
            </article>

            {/* Step 3 */}
            <article className="process-card">
              <div className="process-copy">
                <span className="step-circle">3</span>
                <h3>Shares Land in Your Wallet</h3>
                <p>
                  No escrow, no claiming, and no manual swaps. You hold a standard ERC-20 composite share
                  from the first block. Keep it, sell it, or redeem in kind on{" "}
                  <a href="https://composites.montramarkets.xyz" target="_blank" rel="noreferrer">
                    composites.montramarkets.xyz
                  </a>{" "}
                  anytime with zero protocol fee.
                </p>
                <div className="process-meta">Non-custodial · Always redeemable in kind</div>
              </div>
              <div className="process-visual">
                <div className="mock-wallet">
                  <div className="mw-notif">
                    <span className="mw-badge">✓</span>
                    <div>
                      <strong>Payment Received</strong>
                      <span>+10.021038 MEGACAP minted to 0x9a4f…21c8</span>
                    </div>
                  </div>
                  <div className="mw-card">
                    <div className="mw-card-top">
                      <span>Underlying Basket</span>
                      <b>$100.00 NAV</b>
                    </div>
                    <div className="mw-bar">
                      <span className="seg-0" style={{ width: "40%" }} />
                      <span className="seg-1" style={{ width: "30%" }} />
                      <span className="seg-2" style={{ width: "30%" }} />
                    </div>
                    <div className="mw-pills">
                      <span><i className="dot seg-0" />wSPYx 40%</span>
                      <span><i className="dot seg-1" />wQQQx 30%</span>
                      <span><i className="dot seg-2" />wNVDAx 30%</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ---------------- LIVE QUOTE ---------------- */}
      <section className="section" id="quote">
        <div className="shell">
          <div className="center-head">
            <span className="eyebrow-pill">On-chain quote</span>
            <h2>A $100 invoice, quoted <em>right now.</em></h2>
            <p>
              Every number below comes from a real <code>eth_call</code> simulation of Montra’s official zap
              against current Elysium state. Nothing is mocked and nothing is sent.
            </p>
          </div>

          <div className="quote-shell">
            <div className="quote-controls">
              <div className="ios-group-label">Get paid in</div>
              <div className="ios-seg" role="tablist" aria-label="Basket">
                {FLAGSHIPS.map((f) => (
                  <button
                    key={f.symbol}
                    type="button"
                    role="tab"
                    aria-selected={symbol === f.symbol}
                    className={`ios-seg-btn ${symbol === f.symbol ? "on" : ""}`}
                    onClick={() => setSymbol(f.symbol)}
                  >
                    {f.symbol}
                  </button>
                ))}
              </div>

              <div className="ios-input-group">
                <label className="ios-group-label" htmlFor="usdAmt">Invoice amount (USD)</label>
                <div className="ios-amt-box">
                  <span className="ios-amt-prefix">$</span>
                  <input
                    id="usdAmt"
                    type="number"
                    min="1"
                    max="100000"
                    step="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))}
                    className="ios-amt-input"
                  />
                </div>
                <div className="ios-chip-row">
                  {[25, 100, 500].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`ios-pill-chip ${Number(amount) === v ? "on" : ""}`}
                      onClick={() => setAmount(v)}
                    >
                      ${v}
                    </button>
                  ))}
                </div>
              </div>

              <p className="ctrl-note">
                <strong>{flagship.name}:</strong> {flagship.blurb}
              </p>
            </div>

            <div className="quote-card">
              {!shareValue && !listErr && <p className="muted">Reading the basket from the chain…</p>}
              {listErr && (
                <div className="q-invalid">
                  <p className="err">Could not reach the Montra API.</p>
                  <button type="button" className="btn btn-soft btn-pill" onClick={() => loadList(true)}>Retry</button>
                </div>
              )}
              {shareValue && amountInvalid && (
                <div className="q-invalid">
                  <p className="muted">Enter an invoice amount between <b>$1</b> and <b>$100,000</b> to simulate a live quote.</p>
                </div>
              )}
              {shareValue && !amountInvalid && !err && (
                <>
                  <div className="q-block">
                    <span className="q-k">Payer sends</span>
                    <span className={`q-v ${loading || !activeQuote ? "dim" : ""}`}>{activeQuote ? `${hype(activeQuote.spentHype)} HYPE` : "…"}</span>
                    <span className="q-sub">{activeQuote ? `≈ ${usd(activeQuote.spendUsd)} · wallet cap ${hype(activeQuote.maxHype)} HYPE` : `Simulating ${symbol} route…`}</span>
                  </div>

                  <div className="q-divider"><span>↓</span></div>

                  <div className="q-block">
                    <span className="q-k">You receive</span>
                    <span className={`q-v2 ${loading || !activeQuote ? "dim" : ""}`}>{activeQuote ? `${sharesDisplay(activeQuote.sharesWei)} ${activeQuote.composite.symbol}` : "…"}</span>
                    <span className="q-sub">{activeQuote ? `Redeemable for ${usd(activeQuote.navUsd)} of the underlying tokens` : ""}</span>
                  </div>

                  <div className="q-grid">
                    <div>
                      <span>All-in cost vs redeem</span>
                      <b className={(activeQuote?.executionCostBps ?? 0) > 50 ? "warn" : "good"}>
                        {activeQuote ? costBps(activeQuote.executionCostBps) : "-"}
                      </b>
                    </div>
                    <div><span>Network</span><b>Elysium · 99901</b></div>
                    <div><span>Quoted at block</span><b>{activeQuote?.asOfBlock ? Number(activeQuote.asOfBlock).toLocaleString("en-US") : "-"}</b></div>
                    <div><span>Trusted value</span><b>{activeQuote ? (activeQuote.trusted ? "Yes" : "No") : "-"}</b></div>
                  </div>

                  <div className="q-foot">
                    {loading || !activeQuote ? "Re-quoting…" : "Live eth_call simulation · pool fees included · gas excluded"}
                  </div>
                </>
              )}
              {err && <p className="err">Quote failed: {err}</p>}
              <div className="q-actions">
                <button
                  type="button"
                  className="btn btn-dark btn-pill btn-block"
                  onClick={() => go(`/new?b=${symbol}&usd=${amountInvalid ? 100 : usdNum}`)}
                >
                  Make this a payment link →
                </button>
              </div>
            </div>
          </div>

          <p className="section-footnote">
            Cost is what the zap charges in pool fees and price impact before gas. A negative cost means the route
            was briefly cheaper than redeem value. Quotes move; the pay page always re-quotes before signing.
          </p>
        </div>
      </section>

      {/* ---------------- BASKETS ---------------- */}
      <section className="section" id="baskets">
        <div className="shell">
          <div className="center-head">
            <h2>Made by Montra, <em>redeemable by you.</em></h2>
            <p>
              Montra’s four flagship composites, listed first as recommended quote assets.
              Weights drift with prices and nobody rebalances; one share always redeems for the fixed underlying tokens.
            </p>
          </div>

          <div className="baskets-grid">
            {FLAGSHIPS.map((f) => {
              const c = (list || []).find((x) => x.address.toLowerCase() === f.address.toLowerCase());
              return (
                <article key={f.symbol} className="basket-card">
                  <header>
                    <div>
                      <h3>{f.symbol}</h3>
                      <p className="basket-name">{f.name} · {f.blurb}</p>
                    </div>
                    <span className="pill-tag">Montra</span>
                  </header>
                  {c && c.legs && c.legs.length ? <CompositionBar legs={c.legs} /> : <FallbackWeights symbol={f.symbol} />}
                  <footer>
                    <span className="basket-price">{c?.valueUsd ? `${usd(c.valueUsd)} / share` : "-"}</span>
                    <span className="basket-holders">{c ? `${c.holders} holder${c.holders === 1 ? "" : "s"}` : ""}</span>
                  </footer>
                </article>
              );
            })}
          </div>

          {otherCount > 0 && (
            <p className="section-footnote">
              Any other composite is accepted too when it is priced, trusted, zap-reachable and holds at least $100, with{" "}
              {otherCount} more available inside the create form. Smaller baskets are excluded because $100 quotes cost +1.3% to +2,000%.
            </p>
          )}
        </div>
      </section>

      {/* ---------------- PROOF (Obsidian Bento Card) ---------------- */}
      <section className="section" id="proof">
        <div className="shell">
          <div className="proof-bento">
            <div className="proof-head">
              <div>
                <span className="eyebrow-pill dark">Proof, not promises</span>
                <h2>Measured on live Elysium state, <em>24 Dec 2026.</em></h2>
              </div>
              <p>
                Four flagship baskets × three invoice sizes: {agg.cases} simulations of the exact bounded{" "}
                <code>zapIn</code> call via <code>eth_call</code>. No funds moved. Receipts and one-command
                re-check live in the repo.
              </p>
            </div>

            <div className="proof-stats">
              <div className="proof-stat">
                <span className="proof-num">{agg.boundedSuccess}<small>/{agg.cases}</small></span>
                <span className="proof-lbl">bounded simulations succeeded</span>
                <span className="proof-sub">Every leg under its maxSpend; re-simulated with bounds and deadline.</span>
              </div>
              <div className="proof-stat">
                <span className="proof-num">{agg.medianCostBpsAt100}<small> bps</small></span>
                <span className="proof-lbl">median cost on a $100 invoice</span>
                <span className="proof-sub">Worst flagship: +{agg.worstCostBpsAt100} bps. Range $25–$500: {agg.costBpsRangeAll?.[0]} to +{agg.costBpsRangeAll?.[1]} bps.</span>
              </div>
              <div className="proof-stat">
                <span className="proof-num">0<small> contracts</small></span>
                <span className="proof-lbl">new contracts · zero custody</span>
                <span className="proof-sub">One call to CompositeZapV3; shares mint straight to the payee’s wallet.</span>
              </div>
            </div>

            <div className="proof-table-wrap">
              <table className="proof-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    {FLAGSHIPS.map((f) => <th key={f.symbol}>{f.symbol}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[25, 100, 500].map((amt) => (
                    <tr key={amt}>
                      <td>${amt}</td>
                      {FLAGSHIPS.map((f) => {
                        const c = SIZE_ROWS.find((x) => x.symbol === f.symbol && x.invoiceUsd === amt);
                        return <td key={f.symbol}>{c && c.boundedOk ? costBps(c.costBps) : "failed"}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="proof-fine">
              Forward pass 29 min later: <b>{fwdAgg.boundedSuccess}/{forward.cases.length}</b> bounded, $100 median{" "}
              {fwdAgg.medianCostBpsAt100} bps, worst {fwdAgg.worstCostBpsAt100} bps ({fwdAgg.costBpsRangeAll[0]} to +{fwdAgg.costBpsRangeAll[1]} bps).
              Coverage sweep: <b>{sweep.succeeded}/{sweep.attempted}</b> priced zap-reachable composites quoted a $100 invoice after the bound fix
              (first pass {sweepPre.succeeded}/{sweepPre.attempted}; failures and root cause in DEVLOG).
              Adversarial checks: <b>{adversarial.passed}/{adversarial.total}</b>. Gas on real historical zap buys:{" "}
              {singleBuys.map((t) => t.gasUsed.toLocaleString("en-US")).join(" and ")} gas (~{usd(gasLow, 3)}–{usd(gasHigh, 3)} at HYPE {usd(gas.hypeUsd)}).
              No transaction was broadcast by us. Full method in <code>PROTOCOL.md</code>; receipts in <code>evidence/</code>.{" "}
              <a href={REPO_URL} target="_blank" rel="noreferrer">README &amp; verify steps ↗</a>
            </p>
          </div>
        </div>
      </section>

      {/* ---------------- LIMITS + CTA ---------------- */}
      <section className="section" id="limits">
        <div className="shell bento-pair">
          <div className="limits-card">
            <span className="eyebrow-pill">What it can’t do yet</span>
            <h2>Honest limits, <em>written down.</em></h2>
            <p className="limits-intro">
              The evidence proves the call the wallet signs works today against mainnet state. The wallet checkout
              path is built and labelled <code>planned</code> until tested end-to-end with real funds.
            </p>
            <ul className="limits-list">
              <li><b>No real money moved yet.</b> All quotes are mainnet simulations. Wallet checkout and share transfers are built but untested with funded wallets.</li>
              <li><b>Payer needs HYPE on Elysium.</b> No card or fiat checkout; getting HYPE onto Elysium takes a bridge deposit first.</li>
              <li><b>Quotes move.</b> Every payment re-quotes and sends a per-asset cap (+1%, +0.5% on wrapped HYPE) with a 10-minute deadline; unused HYPE refunds to the payee.</li>
              <li><b>Small pools.</b> A $500 invoice moved quotes to +61…+77 bps on deeper-impact baskets. Larger invoices will have higher price impact.</li>
              <li><b>Underlying token risk.</b> Stock tokens follow issuer terms and US market hours; minting can pause if a leg pauses (redeeming still works).</li>
              <li><b>Independent entry.</b> Not affiliated with Montra and not audited separately. BasketPay takes zero fee.</li>
            </ul>
          </div>

          <div className="cta-bento">
            <span className="eyebrow-pill">Ready in 20 seconds</span>
            <h3>Invoice $100.<br />Get paid in <em>MEGACAP.</em></h3>
            <p>
              No sign-up, no database, and no wallet connection required just to generate your link.
            </p>
            <div className="cta-stack">
              <Link className="btn btn-dark btn-pill btn-lg btn-block" to="/new">Create a Payment Link</Link>
              <Link className="btn btn-soft btn-pill btn-lg btn-block" to={SAMPLE_INVOICE}>Inspect Sample Invoice →</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
