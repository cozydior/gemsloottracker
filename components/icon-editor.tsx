"use client"

import { useRef, useState } from "react"
import { ImagePlus, Smile, X } from "lucide-react"
import { toast } from "sonner"
import { EmotePicker } from "@/components/emote-picker"
import { GameIcon } from "@/components/game-icon"
import { Button } from "@/components/ui/button"
import { emoteIcon, ICON_EMOTE_PREFIX } from "@/lib/emotes"
import { fileToIconDataUrl } from "@/lib/image"

export function IconEditor({
  name,
  color,
  icon,
  onChange,
}: {
  name: string
  color: string
  icon: string | null
  onChange: (icon: string | null) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [picking, setPicking] = useState(false)

  async function onFile(file: File) {
    try {
      onChange(await fileToIconDataUrl(file))
      setPicking(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not use that image")
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <GameIcon name={name || "?"} color={color} icon={icon} size={44} />
        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
          <ImagePlus /> Upload logo
        </Button>
        <Button
          type="button"
          variant={picking ? "default" : "outline"}
          size="sm"
          onClick={() => setPicking((p) => !p)}
        >
          <Smile /> Pick an emote
        </Button>
        {icon && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            <X /> Remove
          </Button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          aria-label="Upload game logo"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void onFile(f)
            e.target.value = ""
          }}
        />
      </div>
      {picking && (
        <EmotePicker
          maxHeight={180}
          size={32}
          selectedId={icon?.startsWith(ICON_EMOTE_PREFIX) ? icon.slice(ICON_EMOTE_PREFIX.length) : null}
          onPick={(e) => {
            onChange(emoteIcon(e.id))
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
