"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { format } from "date-fns"
import { summarize } from "@/lib/allocate"
import * as store from "@/lib/store"
import type { BalanceSnapshot, Category, Entry, NewCategory, NewEntry } from "@/lib/types"

export function useLedger() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>([])
  const [balanceReady, setBalanceReady] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const [e, c, b] = await Promise.all([store.listEntries(), store.listCategories(), store.listSnapshots()])
      setEntries(e)
      setCategories(c)
      setSnapshots(b.snapshots)
      setBalanceReady(b.available)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your data")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([store.listEntries(), store.listCategories(), store.listSnapshots()])
      .then(([e, c, b]) => {
        if (cancelled) return
        setEntries(e)
        setCategories(c)
        setSnapshots(b.snapshots)
        setBalanceReady(b.available)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load your data")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const mutate = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      const result = await action()
      await reload()
      return result
    },
    [reload]
  )

  const summary = useMemo(() => summarize(entries), [entries])

  const balanceCents = useMemo(() => {
    const latest = [...snapshots].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return latest.length ? latest[latest.length - 1].balanceCents : 0
  }, [snapshots])

  const today = () => format(new Date(), "yyyy-MM-dd")

  return {
    entries,
    categories,
    summary,
    loading,
    error,
    reload,
    snapshots,
    balanceCents,
    balanceReady,
    setBalance: (cents: number, date: string = today()) => mutate(() => store.addSnapshot(cents, date)),
    addPurchase: (e: NewEntry, balanceAfterCents: number | null) =>
      mutate(async () => {
        await store.addEntry(e)
        if (balanceAfterCents !== null) await store.addSnapshot(balanceAfterCents, e.date)
      }),
    startCashOut: (e: NewEntry & { grossCents: number }) =>
      mutate(async () => {
        await store.addEntry({ ...e, status: "pending" })
        await store.addSnapshot(Math.max(0, balanceCents - e.grossCents), e.date)
      }),
    confirmCashOut: (id: string, amountCents: number, date: string) =>
      mutate(() => store.confirmCashOut(id, amountCents, date)),
    cancelCashOut: (entry: Entry) =>
      mutate(async () => {
        await store.deleteEntry(entry.id)
        await store.addSnapshot(balanceCents + (entry.grossCents ?? entry.amountCents), today())
      }),
    addEntry: (e: NewEntry) => mutate(() => store.addEntry(e)),
    updateEntry: (id: string, e: NewEntry) => mutate(() => store.updateEntry(id, e)),
    deleteEntry: (id: string) => mutate(() => store.deleteEntry(id)),
    setTfsaMoved: (ids: string[], moved: boolean) => mutate(() => store.setTfsaMoved(ids, moved)),
    addCategory: (c: NewCategory) => mutate(() => store.addCategory(c)),
    updateCategory: (id: string, c: NewCategory) => mutate(() => store.updateCategory(id, c)),
    deleteCategory: (id: string) => mutate(() => store.deleteCategory(id)),
  }
}
