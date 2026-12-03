"use client"

import { Emote } from "@/components/emote"
import { emoteByName } from "@/lib/emotes"

export function NamedEmote({ name, size = 48, className }: { name: string; size?: number; className?: string }) {
  const emote = emoteByName(name)
  if (!emote) return null
  return <Emote id={emote.id} size={size} lazy={false} className={className} />
}
