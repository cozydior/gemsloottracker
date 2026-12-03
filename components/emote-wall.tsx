"use client"

import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Emote } from "@/components/emote"
import { EmotePicker } from "@/components/emote-picker"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EMOTES, EMOTE_SET_NAME } from "@/lib/emotes"
import { notify } from "@/lib/notify"
import { cn } from "@/lib/utils"

export function EmoteWall() {
  const [open, setOpen] = useState(false)
  const [preview] = useState(() =>
    [...EMOTES].sort(() => Math.random() - 0.5).slice(0, 14)
  )

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(name)
      notify(`Copied ${name}`, "neutral")
    } catch {
      notify(name, "neutral")
    }
  }

  return (
    <Card className="glow-card">
      <CardHeader>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span>
            <CardTitle>Emote wall</CardTitle>
            <CardDescription className="mt-1">
              All {EMOTES.length} emotes from {EMOTE_SET_NAME}. Click one to copy its name.
            </CardDescription>
          </span>
          <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
      </CardHeader>
      <CardContent>
        {open ? (
          <EmotePicker size={44} maxHeight={420} onPick={(e) => void copy(e.name)} />
        ) : (
          <div className="flex flex-wrap gap-2" aria-hidden>
            {preview.map((e) => (
              <Emote key={e.id} id={e.id} size={36} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
