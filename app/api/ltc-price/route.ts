async function fromCoinGecko(): Promise<number> {
  const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=litecoin&vs_currencies=cad", {
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`)
  const json = (await res.json()) as { litecoin?: { cad?: number } }
  const price = json.litecoin?.cad
  if (typeof price !== "number" || !(price > 0)) throw new Error("CoinGecko returned no price")
  return price
}

async function fromCoinbase(): Promise<number> {
  const res = await fetch("https://api.coinbase.com/v2/prices/LTC-CAD/spot", { cache: "no-store" })
  if (!res.ok) throw new Error(`Coinbase ${res.status}`)
  const json = (await res.json()) as { data?: { amount?: string } }
  const price = Number(json.data?.amount)
  if (!(price > 0)) throw new Error("Coinbase returned no price")
  return price
}

export async function GET() {
  for (const [source, load] of [
    ["CoinGecko", fromCoinGecko],
    ["Coinbase", fromCoinbase],
  ] as const) {
    try {
      const cadPerLtc = await load()
      return Response.json({ cadPerLtc, source, fetchedAt: new Date().toISOString() })
    } catch {
      continue
    }
  }
  return Response.json({ error: "Could not reach a price source" }, { status: 502 })
}
