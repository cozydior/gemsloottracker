"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { summarize } from "@/lib/allocate"
import * as store from "@/lib/store"
import type { Category, Entry, NewCategory, NewEntry } from "@/lib/types"

export function useLedger() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const [e, c] = await Promise.all([store.listEntries(), store.listCategories()])
      setEntries(e)
      setCategories(c)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your data")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([store.listEntries(), store.listCategories()])
      .then(([e, c]) => {
        if (cancelled) return
        setEntries(e)
        setCategories(c)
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

  return {
    entries,
    categories,
    summary,
    loading,
    error,
    reload,
    addEntry: (e: NewEntry) => mutate(() => store.addEntry(e)),
    updateEntry: (id: string, e: NewEntry) => mutate(() => store.updateEntry(id, e)),
    deleteEntry: (id: string) => mutate(() => store.deleteEntry(id)),
    setTfsaMoved: (ids: string[], moved: boolean) => mutate(() => store.setTfsaMoved(ids, moved)),
    addCategory: (c: NewCategory) => mutate(() => store.addCategory(c)),
    updateCategory: (id: string, c: NewCategory) => mutate(() => store.updateCategory(id, c)),
    deleteCategory: (id: string) => mutate(() => store.deleteCategory(id)),
  }
}
