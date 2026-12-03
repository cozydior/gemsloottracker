export const DEFAULT_FEE_SOL = 0.000000713
export const DEFAULT_FEE_SOL_TEXT = "0.000000713"

export function feeCad(feeSol: number, cadPerSol: number): number {
  return feeSol * cadPerSol
}

export function expectedReceivedCents(grossCents: number, feeSol: number, cadPerSol: number): number {
  return Math.max(0, grossCents - Math.round(feeCad(feeSol, cadPerSol) * 100))
}

export function formatFeeCad(dollars: number): string {
  if (dollars === 0) return "$0.00"
  if (dollars < 0.0001) return "<$0.0001"
  if (dollars < 0.01) return `$${dollars.toFixed(4)}`
  return `$${dollars.toFixed(2)}`
}

export function parseSol(input: string): number | null {
  const n = Number(input.trim())
  return Number.isFinite(n) && n >= 0 ? n : null
}
