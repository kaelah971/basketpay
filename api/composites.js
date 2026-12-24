// GET /api/composites — list of composites proxied from Montra's public API (cached at the edge).
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  if (req.method !== "GET") { res.status(405).json({ error: "GET only" }); return; }
  try {
    const r = await fetch("https://api.montramarkets.xyz/api/composites?limit=100&show=all", { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error(`Montra API ${r.status}`);
    const data = await r.json();
    const composites = (data.composites || []).map((c) => ({
      address: c.address,
      name: c.name,
      symbol: c.symbol,
      byMontra: !!c.byMontra,
      house: !!c.house,
      holders: c.holders,
      heldUsd: c.heldUsd,
      valueUsd: c.value?.usd ?? null,
      trusted: c.value?.trusted ?? false,
      inKindOnly: !!c.inKindOnly,
      premiumBps: c.pool?.premiumBps ?? null,
      legs: (c.legs || []).map((l) => ({ symbol: l.symbol, address: l.address, weightBps: l.weightBps })),
      rewardsInside: (c.rewardsInside || []).map((r) => ({ symbol: r.symbol, usd: r.usd })),
      createdAt: c.createdAt,
    }));
    res.status(200).json({ fetchedAt: Date.now(), totals: data.totals || null, composites });
  } catch (e) {
    res.status(502).json({ error: String(e && e.message ? e.message : e) });
  }
}
