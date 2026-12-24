// Client-side high-DPI PNG payment receipt generator (zero server dependency).
import { shortAddr } from "./lib.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadReceiptPng({ memo, shares, symbol, usdAmount, payee, txHash, method, paidAt }) {
  const W = 960;
  const H = 1120;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Soft iOS canvas background
  ctx.fillStyle = "#f2f2f7";
  ctx.fillRect(0, 0, W, H);

  // Main white card
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.08)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  roundRect(ctx, 72, 72, W - 144, H - 144, 44);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  // Header brand + PAID pill
  ctx.fillStyle = "#111113";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText("BasketPay", 128, 158);

  roundRect(ctx, W - 266, 122, 138, 46, 23);
  ctx.fillStyle = "rgba(52, 199, 89, 0.14)";
  ctx.fill();
  ctx.fillStyle = "#1c7c35";
  ctx.font = "700 20px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText("PAID ✓", W - 232, 152);

  // Memo
  ctx.fillStyle = "#111113";
  ctx.font = "700 38px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  const memoText = (memo || "BasketPay Payment").slice(0, 38);
  ctx.fillText(memoText, 128, 240);

  // Amount tray
  roundRect(ctx, 128, 282, W - 256, 206, 30);
  ctx.fillStyle = "#f2f2f5";
  ctx.fill();

  ctx.fillStyle = "#6e6e73";
  ctx.font = "600 20px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText("SETTLED ON ELYSIUM", 164, 332);

  ctx.fillStyle = "#111113";
  ctx.font = "700 58px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText(`${shares} ${symbol}`, 164, 408);

  ctx.fillStyle = "#6e6e73";
  ctx.font = "500 22px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText(usdAmount ? `Invoice fixed at ${usdAmount} · Verified on-chain` : "Verified on-chain", 164, 456);

  // Key-value rows
  const dateStr = paidAt
    ? new Date(paidAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC"
    : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  const rows = [
    ["Recipient", payee || "-"],
    ["Settlement", method === "transfer" ? "Direct ERC-20 transfer" : "CompositeZapV3.zapIn (HYPE)"],
    ["Network", "Elysium (Chain 99901)"],
    ["Timestamp", dateStr],
    ["Transaction", txHash ? shortAddr(txHash) : "-"],
  ];

  let y = 556;
  rows.forEach(([k, v], idx) => {
    ctx.fillStyle = "#6e6e73";
    ctx.font = "500 23px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    ctx.fillText(k, 128, y);

    ctx.fillStyle = "#111113";
    ctx.font = k === "Recipient" || k === "Transaction"
      ? "600 21px ui-monospace, SFMono-Regular, Menlo, monospace"
      : "600 23px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
    const valStr = k === "Recipient" && v.length > 20 ? shortAddr(v) : v;
    const m = ctx.measureText(valStr);
    ctx.fillText(valStr, W - 128 - m.width, y);

    if (idx < rows.length - 1) {
      ctx.fillStyle = "#e5e5ea";
      ctx.fillRect(128, y + 26, W - 256, 2);
    }
    y += 78;
  });

  // Footer
  ctx.fillStyle = "#8e8e93";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, Inter, sans-serif";
  ctx.fillText("basketpay.vercel.app · Zero BasketPay fee · Non-custodial", 128, H - 118);

  const a = document.createElement("a");
  a.download = `basketpay-receipt-${(symbol || "tx").toLowerCase()}.png`;
  a.href = canvas.toDataURL("image/png");
  a.click();
}
