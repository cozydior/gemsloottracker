"use client"

import { useCallback, useEffect, useState } from "react"

export interface LtcPrice {
  cadPerLtc: number
  source: string
  fetchedAt: string
}

export function useLtcPrice(enabled: boolean) {
  const [price, setPrice] = useState<LtcPrice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(enabled)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/ltc-price", { cache: "no-store" })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Could not load the Litecoin price")
      setPrice(json as LtcPrice)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the Litecoin price")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    fetch("/api/ltc-price", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? "Could not load the Litecoin price")
        if (!cancelled) {
          setPrice(json as LtcPrice)
          setError(null)
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the Litecoin price")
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
