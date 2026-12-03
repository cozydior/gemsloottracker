export function parseDollarsToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "")
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null
  const [whole, frac = ""] = cleaned.split(".")
  return parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, "0") || "0", 10)
}

const usd = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
})

export function formatCents(cents: number): string {
  return usd.format(cents / 100)
}

export function formatSignedCents(cents: number): string {
  if (cents === 0) return formatCents(0)
  return `${cents > 0 ? "+" : "-"}${formatCents(Math.abs(cents))}`
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}
