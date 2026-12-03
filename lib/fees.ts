export const DEFAULT_FEE_LTC = 0.00000322

export function feeCad(feeLtc: number, cadPerLtc: number): number {
  return feeLtc * cadPerLtc
}

export function expectedReceivedCents(grossCents: number, feeLtc: number, cadPerLtc: number): number {
  return Math.max(0, grossCents - Math.round(feeCad(feeLtc, cadPerLtc) * 100))
}

export function formatFeeCad(dollars: number): string {
  if (dollars === 0) return "$0.00"
  if (dollars < 0.01) return `$${dollars.toFixed(4)}`
  return `$${dollars.toFixed(2)}`
}

export function parseLtc(input: string): number | null {
  const n = Number(input.trim())
  return Number.isFinite(n) && n >= 0 ? n : null
}
