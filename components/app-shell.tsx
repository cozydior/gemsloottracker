"use client"

import { useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { MoodEmote } from "@/components/mood-emote"
import { AuthGate } from "@/components/auth-gate"
import { Dashboard } from "@/components/dashboard"
import { SetupScreen } from "@/components/setup-screen"
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase"

export function AppShell() {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const auth = getSupabase().auth
    void auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!isSupabaseConfigured) return <SetupScreen />

  if (!ready) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <MoodEmote mood="gain" size={64} />
      </div>
    )
  }

  if (!session) return <AuthGate />

  return (
    <Dashboard
      email={session.user.email ?? ""}
      onSignOut={() => void getSupabase().auth.signOut()}
    />
  )
}
