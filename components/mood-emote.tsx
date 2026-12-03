"use client"

import { useState } from "react"
import { Emote } from "@/components/emote"
import { pickEmote, type Mood } from "@/lib/emotes"
import { cn } from "@/lib/utils"

function Inner({ mood, size, className }: { mood: Mood; size: number; className?: string }) {
  const [emote] = useState(() => pickEmote(mood))
  return <Emote id={emote.id} size={size} lazy={false} className={cn("emote-float", className)} />
}

export function MoodEmote({ mood, size = 48, className }: { mood: Mood; size?: number; className?: string }) {
  return <Inner key={mood} mood={mood} size={size} className={className} />
}
