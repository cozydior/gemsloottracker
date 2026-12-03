import { Database } from "lucide-react"
import { Logo } from "@/components/logo"

export function SetupScreen() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg space-y-6 rounded-2xl border bg-card p-8 shadow-2xl shadow-black/40">
        <Logo className="h-14" priority />
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <Database className="size-5 text-primary" /> Connect your Supabase project
          </div>
          <p className="text-sm text-muted-foreground">
            Gems Loot Tracker keeps everything in your own Supabase database so it is the same on every
            device. Follow these steps once.
          </p>
        </div>
        <ol className="space-y-3 text-sm">
          {[
            "Create a project at supabase.com.",
            "Open the SQL editor and run supabase/migrations/20260101000000_create_entries.sql.",
            "Copy .env.example to .env.local and paste your Project URL and publishable key (Project Settings, API Keys).",
            "Restart the dev server, then create your account on the sign-in screen.",
          ].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs text-muted-foreground">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...`}
        </pre>
      </div>
    </main>
  )
}
