"use client"

import { useCallback, useEffect, useState } from "react"

export interface SolPrice {
  cadPerSol: number
  source: string
  fetchedAt: string
}

export function useSolPrice(enabled: boolean) {
  const [price, setPrice] = useState<SolPrice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(enabled)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/sol-price", { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Could not load the Solana price")
      setPrice(json as SolPrice)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the Solana price")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetch("/api/sol-price", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? "Could not load the Solana price")
        if (!cancelled) {
          setPrice(json as SolPrice)
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the Solana price")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return { price, error, loading, reload: load }
}
