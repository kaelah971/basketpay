import React, { useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import Create from "./pages/Create.jsx";
import Pay from "./pages/Pay.jsx";
import { REPO_URL, COMPOSITES_URL } from "./lib.js";

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash || "#/");
  useEffect(() => {
    const on = () => { setHash(window.location.hash || "#/"); window.scrollTo({ top: 0, behavior: "instant" }); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

export function go(path) { window.location.hash = path; }

export function scrollHome(id) {
  const doScroll = () => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  if ((window.location.hash || "#/") !== "#/") {
    window.location.hash = "#/";
    setTimeout(doScroll, 120);
  } else doScroll();
}

export function Logo({ small }) {
  return (
    <span className={`logo ${small ? "logo-s" : ""}`}>
      <svg viewBox="0 0 64 64" width={small ? 26 : 32} height={small ? 26 : 32} aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#173f2e" />
        <path d="M14 26h36l-5 20a4 4 0 0 1-4 3H23a4 4 0 0 1-4-3l-5-20Z" fill="#e8c168" />
        <path d="M22 26c0-9 4.5-14 10-14s10 5 10 14" fill="none" stroke="#f4eee1" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M22 33h24M24 41h20M31 26l1 23M38 26l-1 23" fill="none" stroke="#173f2e" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
      </svg>
      <span className="logo-word">Basket<em>Pay</em></span>
    </span>
  );
}

export default function App() {
  const hash = useHash();
  const clean = hash.replace(/^#\/?/, "");
  const [seg, query] = clean.split("?");
  const parts = seg.split("/").filter(Boolean);
  let page = <Home />;
  if (parts[0] === "new") page = <Create query={new URLSearchParams(query || "")} />;
  else if (parts[0] === "pay" && parts[1]) page = <Pay key={parts[1]} payload={parts[1]} />;
  else if (parts[0] === "pay") page = <Pay payload="" />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="shell topbar-in">
          <a href="#/" className="brand" aria-label="BasketPay home"><Logo /></a>
          <nav className="topnav" aria-label="Main">
            <button type="button" className="navlink" onClick={() => scrollHome("how")}>How it works</button>
            <button type="button" className="navlink" onClick={() => scrollHome("quote")}>Live quote</button>
            <button type="button" className="navlink" onClick={() => scrollHome("proof")}>Proof</button>
            <a className="navlink" href={REPO_URL} target="_blank" rel="noreferrer">Code ↗</a>
          </nav>
          <a className="btn btn-small btn-ink" href="#/new">Create a payment link</a>
        </div>
      </header>

      <main>{page}</main>

      <footer className="footer">
        <div className="shell footer-in">
          <div className="footer-brand">
            <Logo small />
            <p>Get paid in a whole basket.<br />An entry for the Montra Holidays <strong>Composites</strong> track, 24–25 Dec 2026.</p>
          </div>
          <div className="footer-cols">
            <div>
              <h4>Montra</h4>
              <a href={COMPOSITES_URL} target="_blank" rel="noreferrer">Composites ↗</a>
              <a href="https://composites.montramarkets.xyz/docs" target="_blank" rel="noreferrer">Composites docs ↗</a>
              <a href="https://montramarkets.xyz/holidays" target="_blank" rel="noreferrer">Montra Holidays ↗</a>
            </div>
            <div>
              <h4>This project</h4>
              <a href={REPO_URL} target="_blank" rel="noreferrer">Source &amp; proof ↗</a>
              <a href="#/new">Create a link</a>
              <a href="https://elysium.kinetiq.xyz" target="_blank" rel="noreferrer">Elysium explorer ↗</a>
            </div>
          </div>
        </div>
        <div className="shell footer-fine">
          <span>Independent entry · not affiliated with or endorsed by Montra · nothing here is financial advice.</span>
          <span>Data by the Montra Public API and Elysium RPC (chain 99901). BasketPay takes no fee.</span>
        </div>
      </footer>
    </div>
  );
}
