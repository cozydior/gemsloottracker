"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { AuthGate } from "@/components/auth-gate"
import { Dashboard } from "@/components/dashboard"
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase"

export function AppShell() {
  const [ready, setReady] = useState(!isSupabaseConfigured)
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const auth = getSupabase().auth
    void auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session))
      setReady(true)
    })
    const { data } = auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    )
  }

  if (isSupabaseConfigured && !signedIn) return <AuthGate />

  return (
    <Dashboard
      mode={isSupabaseConfigured ? "cloud" : "local"}
      onSignOut={isSupabaseConfigured ? () => void getSupabase().auth.signOut() : undefined}
    />
  )
}
