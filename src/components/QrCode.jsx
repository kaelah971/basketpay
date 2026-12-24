import React, { useMemo } from "react";
import QRCode from "qrcode";

// Crisp pure-SVG QR code rendered directly as React SVG elements (zero innerHTML).
export default function QrCode({ value, size = 168, label = "Payment link QR code" }) {
  const qr = useMemo(() => {
    if (!value) return null;
    try {
      const model = QRCode.create(value, { errorCorrectionLevel: "M" });
      const count = model.modules.size;
      const cells = [];
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (model.modules.get(r, c)) cells.push([c, r]);
        }
      }
      return { count, cells };
    } catch {
      return null;
    }
  }, [value]);

  if (!qr) return null;
  const pad = 2;
  const view = qr.count + pad * 2;

  return (
    <svg
      className="qr-svg"
      width={size}
      height={size}
      viewBox={`0 0 ${view} ${view}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <rect width={view} height={view} fill="#ffffff" rx="1.2" />
      {qr.cells.map(([x, y], i) => (
        <rect key={i} x={x + pad} y={y + pad} width="1" height="1" fill="#111113" />
      ))}
    </svg>
  );
}
