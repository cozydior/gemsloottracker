/* eslint-disable @next/next/no-img-element */
import { Emote } from "@/components/emote"
import { ICON_EMOTE_PREFIX } from "@/lib/emotes"
import { cn } from "@/lib/utils"

export function GameIcon({
  name,
  color,
  icon,
  size = 24,
  className,
}: {
  name: string
  color: string
  icon?: string | null
  size?: number
  className?: string
}) {
  const box = { width: size, height: size }

  if (icon?.startsWith(ICON_EMOTE_PREFIX)) {
    return (
      <span className={cn("inline-flex shrink-0 items-center justify-center", className)} style={box}>
        <Emote id={icon.slice(ICON_EMOTE_PREFIX.length)} size={size} />
      </span>
    )
  }

  if (icon?.startsWith("data:image/")) {
    return (
      <img
        src={icon}
        alt={`${name} logo`}
        className={cn("shrink-0 rounded-md object-cover", className)}
        style={box}
      />
    )
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md font-semibold text-black/70",
        className
      )}
      style={{ ...box, background: color, fontSize: Math.max(10, size * 0.45) }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  )
}
