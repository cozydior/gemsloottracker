"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { Logo } from "@/components/logo"
import { MoodEmote } from "@/components/mood-emote"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getSupabase } from "@/lib/supabase"

export function AuthGate() {
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    const auth = getSupabase().auth
    if (mode === "signin") {
      const { error } = await auth.signInWithPassword({ email, password })
      if (error) setMessage({ kind: "error", text: error.message })
    } else {
      const { data, error } = await auth.signUp({ email, password })
      if (error) setMessage({ kind: "error", text: error.message })
      else if (!data.session)
        setMessage({ kind: "info", text: "Check your email to confirm your account, then sign in." })
    }
    setBusy(false)
  }

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-6 shadow-xl shadow-black/30"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Logo className="h-14" priority />
            <MoodEmote mood="gain" size={64} />
          </div>
          <h1 className="text-xl font-semibold">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Your purchases and payouts sync to every device you sign in on.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {message && (
          <p
            className={
              message.kind === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"
            }
            role="status"
          >
            {message.text}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          {mode === "signin" ? "Sign in" : "Create account"}
        </Button>

        <button
          type="button"
          className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin")
            setMessage(null)
          }}
        >
          {mode === "signin" ? "First time here? Create your account" : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  )
}
