"use client"

import { useCallback, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { AnimatePresence, motion } from "motion/react"
import { AnimatedMoney } from "@/components/motion-bits"
import { Emote } from "@/components/emote"
import { emoteByName, pickEmote, pickEmotes, type Mood } from "@/lib/emotes"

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

export type CelebrationKind = "transfer" | "moved" | "purchase" | "delete" | "cashout" | "balance" | "kept"

interface Banner {
  key: number
  kind: CelebrationKind
  title: string
  subtitle: string
  cents: number | null
  emoteId: string
}

const MOOD_FOR: Record<CelebrationKind, Mood> = {
  transfer: "gain",
  moved: "gain",
  purchase: "neutral",
  delete: "loss",
  cashout: "neutral",
  balance: "neutral",
  kept: "gain",
}

const BANNER_EMOTE: Record<CelebrationKind, string> = {
  transfer: "POGGERS",
  moved: "PagMan",
  purchase: "GAMBA",
  delete: "Sadge",
  cashout: "Prayge",
  balance: "Gladge",
  kept: "Clap",
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

function cannon(colors: string[]) {
  const base = { colors, zIndex: 70, disableForReducedMotion: true, ticks: 220 }
  confetti({ ...base, particleCount: 70, angle: 60, spread: 65, origin: { x: 0, y: 0.85 }, startVelocity: 58 })
  confetti({ ...base, particleCount: 70, angle: 120, spread: 65, origin: { x: 1, y: 0.85 }, startVelocity: 58 })
}

function fireworks(colors: string[]) {
  const base = { colors, zIndex: 70, disableForReducedMotion: true }
  cannon(colors)
  const bursts = [
    [260, 0.25, 0.3],
    [520, 0.75, 0.25],
    [800, 0.5, 0.2],
  ]
  for (const [ms, x, y] of bursts) {
    window.setTimeout(() => {
      confetti({ ...base, particleCount: 60, spread: 360, startVelocity: 28, ticks: 90, gravity: 0.7, scalar: 1.1, origin: { x, y } })
    }, ms)
  }
  window.setTimeout(() => {
    confetti({ ...base, particleCount: 90, spread: 100, startVelocity: 35, origin: { x: 0.5, y: 0 }, gravity: 1.1, ticks: 260 })
  }, 500)
}

const MONEY_COLORS = ["#2fd39b", "#f5b94a", "#ffffff", "#3d95ff"]
const TFSA_COLORS = ["#3d95ff", "#7db8ff", "#ffffff", "#9b8afb", "#2fd39b"]

export function useCelebration() {
  const [items, setItems] = useState<Item[]>([])
  const [banner, setBanner] = useState<Banner | null>(null)
  const counter = useRef(0)
  const bannerTimer = useRef<number | undefined>(undefined)

  const rain = useCallback((source: Mood | { name: string }, count: number) => {
    const batch = ++counter.current
    const fixed = typeof source === "object" ? emoteByName(source.name) : undefined
    const pool = fixed ? Array.from({ length: count }, () => fixed) : pickEmotes(source as Mood, count)
    const fresh = pool.map<Item>((e, i) => ({
      key: `${batch}-${i}`,
      emoteId: e.id,
      left: 6 + Math.random() * 88,
      size: 36 + Math.round(Math.random() * 30),
      delay: Math.random() * 0.6,
      duration: 2.2 + Math.random() * 1.2,
      drift: (Math.random() - 0.5) * 160,
      spin: (Math.random() - 0.5) * 70,
    }))
    setItems((prev) => [...prev, ...fresh])
    window.setTimeout(() => {
      const gone = new Set(fresh.map((f) => f.key))
      setItems((prev) => prev.filter((p) => !gone.has(p.key)))
    }, 4400)
  }, [])

  const celebrate = useCallback(
    (kind: CelebrationKind, info: { title: string; subtitle?: string; cents?: number }) => {
      const mood = MOOD_FOR[kind]
      const key = ++counter.current
      setBanner({
        key,
        kind,
        title: info.title,
        subtitle: info.subtitle ?? "",
        cents: info.cents ?? null,
        emoteId: (emoteByName(BANNER_EMOTE[kind]) ?? pickEmote(mood)).id,
      })
      window.clearTimeout(bannerTimer.current)
      bannerTimer.current = window.setTimeout(
        () => setBanner((b) => (b?.key === key ? null : b)),
        kind === "moved" ? 3200 : 2400
      )

      if (reduced()) return
      if (kind === "transfer") {
        cannon(MONEY_COLORS)
        rain("gain", 8)
      } else if (kind === "moved") {
        fireworks(TFSA_COLORS)
        rain("gain", 16)
      } else if (kind === "purchase") {
        rain({ name: "GAMBA" }, 5)
      } else if (kind === "cashout") {
        rain({ name: "Prayge" }, 4)
      } else if (kind === "kept") {
        rain({ name: "Clap" }, 6)
      } else if (kind === "balance") {
        rain("neutral", 3)
      } else {
        rain("loss", 5)
      }
    },
    [rain]
  )

  const layer = (
    <>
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
      <div className="pointer-events-none fixed inset-x-0 top-[18%] z-[65] flex justify-center px-4">
        <AnimatePresence>
          {banner && (
            <motion.div
              key={banner.key}
              role="status"
              initial={{ opacity: 0, scale: 0.6, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="flex items-center gap-4 rounded-3xl border border-white/10 bg-popover/90 px-6 py-4 shadow-2xl shadow-black/50 backdrop-blur-xl"
            >
              <motion.div
                initial={{ rotate: -18, scale: 0.4 }}
                animate={{ rotate: [-18, 12, -8, 0], scale: [0.4, 1.25, 0.95, 1] }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              >
                <Emote id={banner.emoteId} size={banner.kind === "moved" ? 88 : 72} lazy={false} />
              </motion.div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{banner.title}</div>
                {banner.cents !== null && (
                  <AnimatedMoney
                    cents={banner.cents}
                    from={0}
                    className={
                      "block text-4xl font-semibold tabular " +
                      (banner.kind === "moved" ? "text-tfsa" : banner.kind === "transfer" ? "text-gain" : "text-foreground")
                    }
                  />
                )}
                {banner.subtitle && <div className="text-sm text-muted-foreground">{banner.subtitle}</div>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  )

  return { celebrate, layer }
}
