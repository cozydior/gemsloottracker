"use client"

import { useCallback, useRef, useState } from "react"
import { Emote } from "@/components/emote"
import { pickEmotes, type Mood } from "@/lib/emotes"

interface Item {
  key: string
  emoteId: string
  left: number
  size: number
  delay: number
  duration: number
  drift: number
  spin: number
}

export function useEmoteBurst() {
  const [items, setItems] = useState<Item[]>([])
  const counter = useRef(0)

  const fire = useCallback((mood: Mood, count = 12) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const batch = ++counter.current
    const fresh = pickEmotes(mood, count).map<Item>((e, i) => ({
      key: `${batch}-${i}`,
      emoteId: e.id,
      left: 8 + Math.random() * 84,
      size: 40 + Math.round(Math.random() * 32),
      delay: Math.random() * 0.5,
      duration: 2.2 + Math.random() * 1.2,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() - 0.5) * 70,
    }))
    setItems((prev) => [...prev, ...fresh])
    window.setTimeout(() => {
      const gone = new Set(fresh.map((f) => f.key))
      setItems((prev) => prev.filter((p) => !gone.has(p.key)))
    }, 4200)
  }, [])

  const layer = (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {items.map((it) => (
        <span
          key={it.key}
          className="emote-rise absolute bottom-0"
          style={
            {
              left: `${it.left}%`,
              "--dur": `${it.duration}s`,
              "--delay": `${it.delay}s`,
              "--drift": `${it.drift}px`,
              "--spin": `${it.spin}deg`,
            } as React.CSSProperties
          }
        >
          <Emote id={it.emoteId} size={it.size} lazy={false} />
        </span>
      ))}
    </div>
  )

  return { fire, layer }
}
