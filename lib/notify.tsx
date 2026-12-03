import { toast } from "sonner"
import { Emote } from "@/components/emote"
import { pickEmote, type Mood } from "@/lib/emotes"

export function notify(message: string, mood: Mood = "gain") {
  const emote = pickEmote(mood)
  toast(message, { icon: <Emote id={emote.id} size={28} lazy={false} /> })
}
