import React, { useEffect, useMemo, useRef, useState } from "react";
import { FLAGSHIPS, SAMPLE_INVOICE, apiJson, loadComposites, usd, hype, costBps, sharesDisplay, usdToSharesWei, REPO_URL } from "../lib.js";
import { go } from "../App.jsx";
import proof from "../../evidence/receipts/quotes-summary.json";
import sweep from "../../evidence/receipts/sweep-summary.json";
import sweepPre from "../../evidence/receipts/sweep-summary-pre-fix.json";
import adversarial from "../../evidence/receipts/adversarial.json";
import gas from "../../evidence/receipts/historical-gas.json";
import forward from "../../evidence/receipts/quotes-forward-summary.json";

const agg = proof.aggregates;
const fwdAgg = forward.aggregates;
const SIZE_ROWS = proof.cases.filter((c) => !c.error);
// Real single zap calls only (not the Multicall3 batch, not the sell) — two historical buys of MEGACAP and COMPUTE.
const singleBuys = gas.txs.filter((t) => t.kind === "buy" && t.to.toLowerCase() === "0x8d92c4691a737840c7555fc00fbbb84df5190490");
const gasLow = Math.min(...singleBuys.map((t) => t.feeUsd));
const gasHigh = Math.max(...singleBuys.map((t) => t.feeUsd));

function FallbackWeights({ symbol }) {
  const w = {
    MEGACAP: [["wSPYx", 40], ["wQQQx", 30], ["wNVDAx", 30]],
    COMPUTE: [["wNVDAx", 32], ["EQSPCX", 26], ["EQANT", 23], ["EQMU", 19]],
    BEDROCK: [["WHYPE", 53], ["KNTQ", 28], ["MONTRA", 19]],
    ELON: [["EQSPCX", 55], ["EQTSLA", 45]],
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

  useEffect(() => {
    let live = true;
    loadComposites().then((d) => { if (live) setList(d.composites); }).catch(() => { if (live) setListErr(true); });
    return () => { live = false; };
  }, []);

  const flagship = FLAGSHIPS.find((f) => f.symbol === symbol) || FLAGSHIPS[0];
  const card = useMemo(() => (list || []).find((c) => c.address.toLowerCase() === flagship.address.toLowerCase()), [list, flagship.address]);
  const shareValue = card && card.valueUsd ? card.valueUsd : null;

  const [debounced, setDebounced] = useState(amount);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(amount), 380);
    return () => clearTimeout(t);
  }, [amount]);

  useEffect(() => {
    if (!shareValue) return;
    const usdNum = Number(debounced);
    if (!(usdNum > 0) || usdNum > 100000) { setQuote(null); setErr(""); return; }
    let sharesWei;
    try { sharesWei = usdToSharesWei(usdNum, shareValue); } catch { setQuote(null); return; }
    const id = ++reqRef.current;
    setLoading(true); setErr("");
    const t = setTimeout(async () => {
      try {
        const q = await apiJson(`/api/quote?composite=${flagship.address}&shares=${sharesDisplay(sharesWei)}`);
        if (reqRef.current === id) { setQuote(q); setErr(""); }
      } catch (e) {
        if (reqRef.current === id) { setQuote(null); setErr(e.message || "Quote failed"); }
      } finally {
        if (reqRef.current === id) setLoading(false);
      }
    }, 60);
    return () => clearTimeout(t);
  }, [debounced, shareValue, flagship.address]);

  const weights = card && card.legs && card.legs.length ? card.legs : null;

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section className="hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow"><span className="tag-dot" /> Montra Holidays · Composites track</p>
            <h1>Get paid in<br /><em>a whole basket.</em></h1>
            <p className="lead">
              Invoice in dollars. Let your client pay in HYPE. The money lands in your wallet as a share of
              <strong> MEGACAP, COMPUTE, BEDROCK or ELON</strong> — one wallet signature, no new contracts, no custody.
            </p>
            <div className="hero-cta">
              <a className="btn btn-ink btn-lg" href="#/new">Create a payment link</a>
              <button type="button" className="btn btn-ghost btn-lg" onClick={() => document.getElementById("quote")?.scrollIntoView({ behavior: "smooth" })}>Try a live quote</button>
            </div>
            <a className="sample-link" href={SAMPLE_INVOICE}>or open a sample invoice — payments disabled, no wallet needed →</a>
            <ul className="hero-points">
              <li><b>1 signature</b> from the payer. HYPE in, shares out.</li>
              <li><b>Your wallet</b> holds the shares from the first block. No escrow.</li>
              <li><b>Redeem any time</b> for the tokens inside, at the contracts' own price.</li>
            </ul>
          </div>

          <div className="hero-card" aria-hidden="true">
            <div className="ticket">
              <div className="ticket-top">
                <span className="ticket-kicker">INVOICE · #001</span>
                <span className="ticket-status">UNPAID</span>
              </div>
              <p className="ticket-memo">Design work — December 2026</p>
              <div className="ticket-row"><span>Billed to</span><b>Acme Studio</b></div>
              <div className="ticket-row"><span>Amount</span><b>$100.00</b></div>
              <div className="ticket-rule" />
              <div className="ticket-row ticket-pay"><span>Pay in</span><b>HYPE → 10.02 MEGACAP</b></div>
              <div className="ticket-to"><span>Lands in your wallet</span><code>0x9a4f…21c8</code></div>
              <div className="ticket-stamp">paid in a basket</div>
            </div>
            <div className="hero-orbit o1">wSPYx</div>
            <div className="hero-orbit o2">wNVDAx</div>
            <div className="hero-orbit o3">wQQQx</div>
          </div>
        </div>
      </section>

      {/* ---------------- LIVE QUOTE ---------------- */}
      <section className="band" id="quote">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="eyebrow">Live, from the chain</p>
              <h2>A $100 invoice, quoted <em>right now.</em></h2>
            </div>
            <p className="section-note">
              Every number below comes from a real simulation (<code>eth_call</code>) of the official Montra zap against
              current Elysium state. Nothing is mocked and nothing is sent.
            </p>
          </div>

          <div className="quote-wrap">
            <div className="quote-controls">
              <label className="field-label">Get paid in</label>
              <div className="tabs" role="tablist" aria-label="Basket">
                {FLAGSHIPS.map((f) => (
                  <button key={f.symbol} type="button" role="tab" aria-selected={symbol === f.symbol} className={`tab ${symbol === f.symbol ? "on" : ""}`} onClick={() => setSymbol(f.symbol)}>
                    {f.symbol}
                  </button>
                ))}
              </div>
              <label className="field-label" htmlFor="usdAmt">Invoice amount (USD)</label>
              <div className="amt-row">
                <span className="amt-prefix">$</span>
                <input id="usdAmt" type="number" min="1" max="100000" step="1" value={amount} onChange={(e) => setAmount(e.target.value === "" ? "" : Number(e.target.value))} className="amt-input" />
              </div>
              <div className="chips">
                {[25, 100, 500].map((v) => (
                  <button key={v} type="button" className={`chip ${Number(amount) === v ? "on" : ""}`} onClick={() => setAmount(v)}>${v}</button>
                ))}
              </div>
              <p className="ctrl-note">{flagship.name} — {flagship.blurb}</p>
            </div>

            <div className="quote-card">
              {!shareValue && !listErr && <p className="muted">Reading the basket from the chain…</p>}
              {listErr && <p className="err">Could not reach the Montra API. Try refreshing.</p>}
              {shareValue && !err && (
                <>
                  <div className="q-line q-main">
                    <span className="q-k">Payer sends</span>
                    <span className={`q-v ${loading ? "dim" : ""}`}>{quote ? `${hype(quote.spentHype)} HYPE` : "…"}</span>
                    <span className="q-sub">{quote ? `≈ ${usd(quote.spendUsd)} · cap ${hype(quote.maxHype)} HYPE` : ""}</span>
                  </div>
                  <div className="q-arrow">↓</div>
                  <div className="q-line">
                    <span className="q-k">You receive</span>
                    <span className={`q-v2 ${loading ? "dim" : ""}`}>{quote ? `${sharesDisplay(quote.sharesWei)} ${quote.composite.symbol}` : "…"}</span>
                    <span className="q-sub">{quote ? `Redeemable for ${usd(quote.navUsd)} of the underlying tokens` : ""}</span>
                  </div>
                  <div className="q-grid">
                    <div><span>All-in cost vs redeem value</span><b className={(quote?.executionCostBps ?? 0) > 50 ? "warn" : "good"}>{quote ? costBps(quote.executionCostBps) : "—"}</b></div>
                    <div><span>Network</span><b>Elysium · 99901</b></div>
                    <div><span>Quoted at block</span><b>{quote?.asOfBlock ? Number(quote.asOfBlock).toLocaleString("en-US") : "—"}</b></div>
                    <div><span>Trusted value</span><b>{quote?.trusted ? "Yes" : "No"}</b></div>
                  </div>
                  <div className="q-foot">
                    <span className="live-dot" /> {loading ? "Re-quoting…" : "Live simulation · pool fees included · gas excluded"}
                  </div>
                </>
              )}
              {err && <p className="err">Quote failed: {err}</p>}
              <div className="q-actions">
                <button type="button" className="btn btn-ink" onClick={() => go(`#/new?b=${symbol}&usd=${Number(amount) || 100}`)}>Make this a payment link →</button>
              </div>
            </div>
          </div>
          <p className="fineprint">
            The cost is what the zap charges in pool fees and price impact before gas. A negative cost means the route was
            briefly cheaper than the basket's redeem value. Quotes move; the pay page re-quotes before you sign.
          </p>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section className="band band-alt" id="how">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="eyebrow">How it works</p>
              <h2>Three steps. <em>No new contracts.</em></h2>
            </div>
            <p className="section-note">
              BasketPay is a thin, non-custodial front end over the contracts Montra already deployed. The payment is one
              call to the official <code>CompositeZapV3</code>.
            </p>
          </div>
          <div className="steps">
            <div className="step">
              <span className="step-n">01</span>
              <h3>Make a link</h3>
              <p>Pick a basket, enter the invoice amount and paste the wallet you want to be paid at. Your invoice is fixed in shares of that basket — e.g. <b>10.021038 MEGACAP</b> — and the link carries everything; there is no account and no server holding your money.</p>
              <div className="mini mini-1"><span>#/pay/eyJ2Ijox…</span><i>copy</i></div>
            </div>
            <div className="step">
              <span className="step-n">02</span>
              <h3>Your client pays HYPE</h3>
              <p>They open the link, connect a wallet and sign once. The zap wraps their HYPE, swaps it along the best listed route into each token inside the basket, mints the exact shares and sends them <b>straight to your wallet</b>. Any unspent HYPE is refunded to you in the same transaction.</p>
              <div className="mini mini-2"><span>HYPE</span><i>→</i><span>zapIn</span><i>→</i><span>your wallet</span></div>
            </div>
            <div className="step">
              <span className="step-n">03</span>
              <h3>You hold the basket</h3>
              <p>You never have to buy the tokens yourself. Hold the shares, sell them in the composite's pool, or redeem them in kind on <a href="https://composites.montramarkets.xyz" target="_blank" rel="noreferrer">composites.montramarkets.xyz</a> for the tokens inside — any time, with no fee and nothing that can pause it.</p>
              <div className="mini mini-3"><span>10.02 MEGACAP</span><i>=</i><span>0.40 wSPYx</span><span>0.30 wQQQx</span><span>0.30 wNVDAx</span></div>
            </div>
          </div>
          <div className="callout">
            <b>Why a composite and not just a token?</b> A composite is one ERC-20 that holds a fixed mix of tokens and is
            minted and redeemed for them in kind. Getting paid in it means getting paid in a diversified basket you can
            still sell or redeem like any token. Remove composites and there is nothing for the zap to mint; the product
            stops existing. <a href="https://composites.montramarkets.xyz/docs" target="_blank" rel="noreferrer">Read the docs ↗</a>
          </div>
        </div>
      </section>

      {/* ---------------- BASKETS ---------------- */}
      <section className="band" id="baskets">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="eyebrow">The four baskets</p>
              <h2>Made by Montra, <em>redeemable by you.</em></h2>
            </div>
            <p className="section-note">
              These are Montra's own composites — the same four it lists first as recommended quote assets on its
              launchpad. Weights drift with prices and nobody rebalances; a share always holds the same fixed amounts.
            </p>
          </div>
          <div className="baskets">
            {FLAGSHIPS.map((f) => {
              const c = (list || []).find((x) => x.address.toLowerCase() === f.address.toLowerCase());
              return (
                <article key={f.symbol} className="basket-card">
                  <header>
                    <div>
                      <h3>{f.symbol}</h3>
                      <p className="basket-name">{f.name} · {f.blurb}</p>
                    </div>
                    <span className="pill">Montra</span>
                  </header>
                  {c && c.legs && c.legs.length ? <CompositionBar legs={c.legs} /> : <FallbackWeights symbol={f.symbol} />}
                  <footer>
                    <span>{c?.valueUsd ? `${usd(c.valueUsd)} per share` : "—"}</span>
                    <span>{c ? `${c.holders} holder${c.holders === 1 ? "" : "s"}` : ""}</span>
                  </footer>
                </article>
              );
            })}
          </div>
          {list && list.filter((c) => !c.byMontra && c.valueUsd && c.trusted && !c.inKindOnly && c.heldUsd >= 100).length > 0 && (
            <p className="fineprint center">
              Any other composite is accepted too when it is priced, trusted, zap-reachable and holds at least $100 — {list.filter((c) => !c.byMontra && c.valueUsd && c.trusted && !c.inKindOnly && c.heldUsd >= 100).length} more in the
              create form. Smaller baskets were left out: at $100 their quotes cost +1.3% to +2,000%. Anyone can make a composite; go by the address, not the name.
            </p>
          )}
        </div>
      </section>

      {/* ---------------- PROOF ---------------- */}
      <section className="band band-ink" id="proof">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="eyebrow light">Proof, not promises</p>
              <h2>Measured on live Elysium state, <em>24 Dec 2026.</em></h2>
            </div>
            <p className="section-note light">
              Four flagship baskets × three invoice sizes: {agg.cases} simulations of the exact bounded <code>zapIn</code> call.
              Simulated with <code>eth_call</code>; no funds moved. Receipts and re-check command are in the repo.
            </p>
          </div>
          <div className="proof-grid">
            <div className="proof-stat">
              <span className="proof-big">{agg.boundedSuccess}<small>/{agg.cases}</small></span>
              <span className="proof-lbl">bounded simulations succeeded</span>
              <span className="proof-sub">Every leg under its `maxSpend`; exact call re-simulated with bounds and deadline.</span>
            </div>
            <div className="proof-stat">
              <span className="proof-big">{agg.medianCostBpsAt100}<small> bps</small></span>
              <span className="proof-lbl">median all-in cost on a $100 invoice</span>
              <span className="proof-sub">Worst of the four: +{agg.worstCostBpsAt100} bps. Range across $25–$500: {agg.costBpsRangeAll?.[0]} to +{agg.costBpsRangeAll?.[1]} bps.</span>
            </div>
            <div className="proof-stat">
              <span className="proof-big">0<small> new contracts</small></span>
              <span className="proof-lbl">and custody: none</span>
              <span className="proof-sub">One call to the official CompositeZapV3; shares are minted to the payee's address directly.</span>
            </div>
          </div>
          <div className="proof-table-wrap">
            <table className="proof-table">
              <thead><tr><th>Invoice</th>{FLAGSHIPS.map((f) => <th key={f.symbol}>{f.symbol}</th>)}</tr></thead>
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
          <p className="fineprint light">
            Forward pass 29 min later: <b>{fwdAgg.boundedSuccess}/{forward.cases.length}</b> bounded, $100 median {fwdAgg.medianCostBpsAt100} bps, worst {fwdAgg.worstCostBpsAt100} bps ({fwdAgg.costBpsRangeAll[0]} to +{fwdAgg.costBpsRangeAll[1]} bps).
            Coverage sweep: <b>{sweep.succeeded}/{sweep.attempted}</b> priced zap-reachable composites quoted a $100 invoice after
            the bound fix (first pass {sweepPre.succeeded}/{sweepPre.attempted}; failures and root cause in DEVLOG).
            Adversarial checks: <b>{adversarial.passed}/{adversarial.total}</b>. Gas on real historical zap buys: {singleBuys.map((t) => t.gasUsed.toLocaleString("en-US")).join(" and ")} gas,
            about {usd(gasLow, 3)}–{usd(gasHigh, 3)} at HYPE {usd(gas.hypeUsd)}. No transaction was broadcast by us.
            Cost = (HYPE spent × HYPE/USD − redeem value of shares) ÷ redeem value, before gas. Redeem value is the previewed
            mint amounts at Montra API leg prices. ELON at $25 printed −3 bps, i.e. the zap was briefly cheaper than redeem
            value. Full method and thresholds written before the run in <code>PROTOCOL.md</code>; receipts in <code>evidence/</code>.
            {" "}<a href={REPO_URL} target="_blank" rel="noreferrer">README and verify steps ↗</a>
          </p>
        </div>
      </section>

      {/* ---------------- LIMITS + CTA ---------------- */}
      <section className="band" id="limits">
        <div className="shell two-col">
          <div>
            <p className="eyebrow">What it can't do yet</p>
            <h2>Honest limits, <em>written down.</em></h2>
            <p className="section-note left">The evidence proves the call the wallet signs works today against mainnet state. It does not prove a real wallet payment end to end — that path is built and labelled <code>planned</code> until a funded wallet tests it.</p>
            <ul className="limits">
              <li><b>No real money moved yet.</b> All quotes are mainnet simulations. The wallet checkout and the pay-with-shares path are built but not end-to-end tested with funds.</li>
              <li><b>The payer needs HYPE on Elysium.</b> There is no card or fiat checkout. Getting HYPE onto Elysium takes a bridge deposit first.</li>
              <li><b>Quotes move.</b> Every payment re-quotes and sends a per-asset cap (+1%, +0.5% on wrapped HYPE) with a 10-minute deadline; unused HYPE is refunded to the payee.</li>
              <li><b>Small pools.</b> A $500 invoice already moved quotes to +61…+77 bps on the deeper-impact baskets. Bigger invoices will cost more and move prices.</li>
              <li><b>Composites carry every risk of their tokens.</b> Stock tokens follow issuer terms and US market hours; minting can close if a token inside breaks (redeem still works, skipping it forfeits that slice).</li>
              <li><b>Not affiliated with Montra</b> and not audited as separate software. No BasketPay fee is charged; only pool fees and gas.</li>
            </ul>
          </div>
          <div className="cta-card">
            <p className="eyebrow">Send your first basket invoice</p>
            <h3>Invoice $100.<br />Get paid in <em>MEGACAP.</em></h3>
            <p>Create a link in about twenty seconds. No sign-up, no wallet connection needed to make the link — only to get paid.</p>
            <a className="btn btn-gold btn-lg" href="#/new">Create a payment link</a>
            <a className="btn btn-ghost btn-lg" href="#/pay/demo" onClick={(e) => { e.preventDefault(); go("#/new"); }}>or preview the live quote</a>
          </div>
        </div>
      </section>
    </div>
  );
}
