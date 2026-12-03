import data from "./emotes.json"

export interface EmoteInfo {
  id: string
  name: string
  animated: boolean
}

export const EMOTES: EmoteInfo[] = data.emotes

const byId = new Map(EMOTES.map((e) => [e.id, e]))
const byName = new Map(EMOTES.map((e) => [e.name, e]))

export function emoteByName(name: string): EmoteInfo | undefined {
  return byName.get(name)
}

export function getEmote(id: string): EmoteInfo | undefined {
  return byId.get(id)
}

export function emoteUrl(id: string, size: number): string {
  const scale = size <= 32 ? "1x" : size <= 64 ? "2x" : "3x"
  return `https://cdn.7tv.app/emote/${id}/${scale}.webp`
}

function pool(names: string[]): EmoteInfo[] {
  return names.map((n) => byName.get(n)).filter((e): e is EmoteInfo => Boolean(e))
}

export type Mood = "gain" | "loss" | "neutral" | "wait"

export const MOODS: Record<Mood, EmoteInfo[]> = {
  gain: pool(["POGGERS", "PogU", "PagMan", "PagChomp", "Clap", "HandsUp", "catJAM", "wideVIBE", "HYPERS", "ppHop", "Happi", "widepeepoHappy", "peepoClap"]),
  loss: pool(["Sadge", "PepeHands", "Prayge", "widepeepoSad", "FeelsRainMan", "Madge"]),
  neutral: pool(["GAMBA", "Clueless", "Copege", "Aware", "PepeLaugh", "CanIHaveADollar"]),
  wait: pool(["Hmm", "Thinking1", "PauseChamp", "TeaTime", "DinkDonk"]),
}

export const ICON_EMOTES: EmoteInfo[] = pool([
  "GAMBA", "POGGERS", "PagMan", "catJAM", "Clap", "HYPERS", "peepoHey", "Clueless", "PepeLaugh", "Hmm", "Sadge",
  "Pepega", "Gladge", "CanIHaveADollar", "OMEGALUL", "TeaTime",
])

export function pickEmote(mood: Mood): EmoteInfo {
  const list = MOODS[mood]
  return list[Math.floor(Math.random() * list.length)]
}

export function pickEmotes(mood: Mood, count: number): EmoteInfo[] {
  return Array.from({ length: count }, () => pickEmote(mood))
}

export const ICON_EMOTE_PREFIX = "emote:"

export function emoteIcon(id: string): string {
  return `${ICON_EMOTE_PREFIX}${id}`
}
