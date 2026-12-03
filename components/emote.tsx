/* eslint-disable @next/next/no-img-element */
import { emoteUrl, getEmote } from "@/lib/emotes"
import { cn } from "@/lib/utils"

export function Emote({
  id,
  size = 28,
  className,
  lazy = true,
}: {
  id: string
  size?: number
  className?: string
  lazy?: boolean
}) {
  const info = getEmote(id)
  return (
    <img
      src={emoteUrl(id, size)}
      alt={info?.name ?? "emote"}
      title={info?.name}
      width={size}
      height={size}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      draggable={false}
      className={cn("inline-block shrink-0 select-none object-contain", className)}
      style={{ width: size, height: size }}
      onError={(e) => {
        e.currentTarget.style.visibility = "hidden"
      }}
    />
  )
}
