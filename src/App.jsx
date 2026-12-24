import React, { useEffect, useState } from "react";
import Home from "./pages/Home.jsx";
import Create from "./pages/Create.jsx";
import Pay from "./pages/Pay.jsx";
import { REPO_URL, COMPOSITES_URL } from "./lib.js";

function readRoute() {
  if (typeof window === "undefined") return "/";
  const h = window.location.hash;
  if (h && h.startsWith("#/")) return h.slice(1);
  return (window.location.pathname || "/") + (window.location.search || "");
}

function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const sync = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("bp:nav", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("bp:nav", sync);
    };
  }, []);
  return route;
}

export function go(path) {
  const clean = path.startsWith("#/") ? path.slice(1) : (path.startsWith("/") ? path : "/" + path);
  if (window.location.pathname + window.location.search === clean && !window.location.hash) return;
  window.history.pushState({}, "", clean);
  window.dispatchEvent(new Event("bp:nav"));
}

export function Link({ to, className, children, onClick, ...rest }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (onClick) onClick(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function scrollHome(id) {
  const tryScroll = (attempts = 0) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (attempts < 15) requestAnimationFrame(() => tryScroll(attempts + 1));
  };
  const current = readRoute().split("?")[0];
  if (current !== "/" && current !== "") {
    go("/");
    requestAnimationFrame(() => tryScroll(0));
  } else tryScroll(0);
}

export function Logo({ light, small }) {
  return (
    <span className={`logo ${light ? "logo-light" : ""} ${small ? "logo-s" : ""}`}>
      <svg viewBox="0 0 64 64" width={small ? 22 : 24} height={small ? 22 : 24} aria-hidden="true">
        <rect width="64" height="64" rx="18" fill={light ? "#ffffff" : "#111113"} />
        <path d="M16 27h32l-4.5 19a4.5 4.5 0 0 1-4.4 3.5H24.9a4.5 4.5 0 0 1-4.4-3.5L16 27Z" fill={light ? "#111113" : "#ffffff"} />
        <path d="M23 27c0-8.2 4-13 9-13s9 4.8 9 13" fill="none" stroke={light ? "#111113" : "#ffffff"} strokeWidth="3.8" strokeLinecap="round" />
        <circle cx="26" cy="37" r="2.6" fill={light ? "#ffffff" : "#111113"} />
        <circle cx="32" cy="37" r="2.6" fill="#007aff" />
        <circle cx="38" cy="37" r="2.6" fill="#34c759" />
      </svg>
      <span className="logo-word">Basket<em>Pay</em></span>
    </span>
  );
}

export default function App() {
  const route = useRoute();
  const [seg, query] = route.replace(/^\/+/, "").split("?");
  const parts = seg.split("/").filter(Boolean);

  const isAppView = parts[0] === "new" || parts[0] === "pay" || parts[0] === "demo" || parts[0] === "sample";

  let page = <Home />;
  if (parts[0] === "new") page = <Create query={new URLSearchParams(query || "")} />;
  else if (parts[0] === "demo" || parts[0] === "sample") page = <Pay key="demo" payload="demo" />;
  else if (parts[0] === "pay" && parts[1]) page = <Pay key={parts[1]} payload={parts[1]} />;
  else if (parts[0] === "pay") page = <Pay payload="" />;

  return (
    <div className={`app ${isAppView ? "app-ios" : "app-landing"}`}>
      <header className="nav-wrap">
        <div className="pill-nav">
          <Link to="/" className="brand" aria-label="BasketPay home">
            <Logo light />
          </Link>
          <nav className="pill-links" aria-label="Main">
            <button type="button" className="pill-link" onClick={() => scrollHome("how")}>Process</button>
            <button type="button" className="pill-link" onClick={() => scrollHome("quote")}>Live Quote</button>
            <button type="button" className="pill-link" onClick={() => scrollHome("proof")}>Proof</button>
            <Link to="/demo" className="pill-link">Sample</Link>
            <a className="pill-link" href={REPO_URL} target="_blank" rel="noreferrer">Code</a>
          </nav>
          <Link className="pill-cta" to="/new">Create Link</Link>
        </div>
      </header>

      <main>{page}</main>

      <footer className="footer">
        <div className="shell footer-card">
          <div className="footer-top">
            <div className="footer-brand">
              <Logo small />
              <p>Get paid in a whole basket.<br />An entry for the Montra Holidays <strong>Composites</strong> track (ends 1 Jan 2027).</p>
            </div>
            <div className="footer-cols">
              <div>
                <h4>Montra</h4>
                <a href={COMPOSITES_URL} target="_blank" rel="noreferrer">Composites ↗</a>
                <a href="https://composites.montramarkets.xyz/docs" target="_blank" rel="noreferrer">Composites docs ↗</a>
                <a href="https://montramarkets.xyz/holidays" target="_blank" rel="noreferrer">Montra Holidays ↗</a>
              </div>
              <div>
                <h4>BasketPay</h4>
                <Link to="/new">Create a link</Link>
                <Link to="/demo">Sample invoice</Link>
                <a href={REPO_URL} target="_blank" rel="noreferrer">Source &amp; proof ↗</a>
                <a href="https://elysium.kinetiq.xyz" target="_blank" rel="noreferrer">Elysium explorer ↗</a>
              </div>
            </div>
          </div>
          <div className="footer-fine">
            <span>Independent entry · not affiliated with or endorsed by Montra · not financial advice.</span>
            <span>Data from Montra Public API &amp; Elysium RPC (99901). Zero BasketPay fee.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
