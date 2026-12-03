"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { summarize } from "@/lib/allocate"
import { cloudStore, localStore, type EntryStore } from "@/lib/store"
import type { Entry, NewEntry } from "@/lib/types"

export function useEntries(mode: "local" | "cloud") {
  const store: EntryStore = mode === "cloud" ? cloudStore : localStore
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      setEntries(await store.list())
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load entries")
    } finally {
      setLoading(false)
    }
  }, [store])

  useEffect(() => {
    let cancelled = false
    store
      .list()
      .then((list) => {
        if (!cancelled) setEntries(list)
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load entries")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [store])

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      await action()
      await reload()
    },
    [reload]
  )

  const summary = useMemo(() => summarize(entries), [entries])

  return {
    entries,
    summary,
    loading,
    error,
    reload,
    add: (e: NewEntry) => run(() => store.add(e)),
    update: (id: string, e: NewEntry) => run(() => store.update(id, e)),
    remove: (id: string) => run(() => store.remove(id)),
    addMany: (list: NewEntry[]) => run(() => store.addMany(list)),
  }
}
