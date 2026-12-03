"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Emote } from "@/components/emote"
import { Input } from "@/components/ui/input"
import { EMOTES, type EmoteInfo } from "@/lib/emotes"
import { cn } from "@/lib/utils"

const PAGE = 80

export function EmotePicker({
  onPick,
  selectedId,
  size = 36,
  className,
  maxHeight = 220,
}: {
  onPick: (emote: EmoteInfo) => void
  selectedId?: string | null
  size?: number
  className?: string
  maxHeight?: number
}) {
  const [query, setQuery] = useState("")
  const [shown, setShown] = useState(PAGE)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? EMOTES.filter((e) => e.name.toLowerCase().includes(q)) : EMOTES
  }, [query])

  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search emotes"
          placeholder={`Search ${EMOTES.length} emotes`}
          className="h-8 pl-8 text-xs"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setShown(PAGE)
          }}
        />
      </div>
      <div className="overflow-y-auto rounded-lg border bg-background/40 p-2" style={{ maxHeight }}>
        {matches.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted-foreground">No emotes match that.</p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {matches.slice(0, shown).map((e) => (
              <button
                key={e.id}
                type="button"
                title={e.name}
                aria-label={e.name}
                onClick={() => onPick(e)}
                className={cn(
                  "rounded-md p-1 transition-transform hover:scale-125 hover:bg-accent focus-visible:bg-accent",
                  selectedId === e.id && "bg-primary/20 ring-1 ring-primary"
                )}
              >
                <Emote id={e.id} size={size} />
              </button>
            ))}
          </div>
        )}
        {matches.length > shown && (
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE)}
            className="mt-2 w-full rounded-md py-1.5 text-xs text-primary hover:bg-primary/10"
          >
            Show more ({matches.length - shown} left)
          </button>
        )}
      </div>
    </div>
  )
}
