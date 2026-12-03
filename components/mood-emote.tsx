"use client"

import { useState, useSyncExternalStore } from "react"
import { Emote } from "@/components/emote"
import { pickEmote, type Mood } from "@/lib/emotes"
import { cn } from "@/lib/utils"

function Inner({ mood, size, className }: { mood: Mood; size: number; className?: string }) {
  const [emote] = useState(() => pickEmote(mood))
  return <Emote id={emote.id} size={size} lazy={false} className={cn("emote-float", className)} />
}

const noop = () => () => {}

export function MoodEmote({ mood, size = 48, className }: { mood: Mood; size?: number; className?: string }) {
  const mounted = useSyncExternalStore(noop, () => true, () => false)
  if (!mounted) return <span style={{ width: size, height: size }} className="inline-block shrink-0" />
  return <Inner key={mood} mood={mood} size={size} className={className} />
}
