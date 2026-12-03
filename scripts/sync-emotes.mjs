import { writeFile } from "node:fs/promises"

const SET_ID = process.argv[2] ?? "612bbd809d60d44d5240b3dc"
const CURATED = [
  "POGGERS", "PogU", "PagMan", "PagChomp", "Clap", "HandsUp", "catJAM", "wideVIBE", "HYPERS", "ppHop", "Happi",
  "widepeepoHappy", "peepoHey", "peepoClap", "peepoShy", "OMEGALUL", "LULW", "PepeLaugh", "GAMBA", "Clueless",
  "Copege", "Aware", "Sadge", "PepeHands", "Prayge", "widepeepoSad", "FeelsRainMan", "Madge", "Hmm",
  "Thinking1", "PauseChamp", "TeaTime", "DinkDonk", "CanIHaveADollar", "Gladge", "Pepega",
  "xqcBOOM", "xqcNerd", "xqcFingerDown", "xqcMewing",
]
const ZERO_WIDTH = 1 << 8
const PRIVATE = 1
const SEXUAL = 1 << 16

const res = await fetch(`https://7tv.io/v3/emote-sets/${SET_ID}`)
if (!res.ok) throw new Error(`7TV responded with ${res.status}`)
const set = await res.json()

const seen = new Set()
const emotes = []
for (const e of set.emotes) {
  const flags = e.data?.flags ?? 0
  if (!e.data?.listed) continue
  if (flags & (ZERO_WIDTH | PRIVATE | SEXUAL)) continue
  if (!CURATED.includes(e.name)) continue
  if (seen.has(e.id)) continue
  seen.add(e.id)
  emotes.push({ id: e.id, name: e.name, animated: Boolean(e.data.animated) })
}

await writeFile(
  new URL("../lib/emotes.json", import.meta.url),
  JSON.stringify({ set: set.name, setId: SET_ID, emotes }, null, 0) + "\n"
)
console.log(`Wrote ${emotes.length} emotes from "${set.name}"`)
