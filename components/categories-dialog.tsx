"use client"

import { useState } from "react"
import { ChevronDown, Loader2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { GameIcon } from "@/components/game-icon"
import { IconEditor } from "@/components/icon-editor"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { CATEGORY_COLORS } from "@/lib/categories"
import { cn } from "@/lib/utils"
import type { Category, NewCategory } from "@/lib/types"

function Swatches({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Color">
      {CATEGORY_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange(c)}
          className={cn(
            "size-5 rounded-full ring-offset-2 ring-offset-popover transition-transform hover:scale-110",
            value === c && "ring-2 ring-foreground"
          )}
          style={{ background: c }}
        />
      ))}
    </div>
  )
}

function Row({
  category,
  onSave,
  onDelete,
}: {
  category: Category
  onSave: (id: string, c: NewCategory) => Promise<void>
  onDelete: (id: string) => Promise<void>
}) {
  const [name, setName] = useState(category.name)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)

  async function save(next: NewCategory) {
    if (!next.name.trim()) {
      setName(category.name)
      return
    }
    if (next.name === category.name && next.color === category.color && next.icon === undefined) return
    try {
      await onSave(category.id, { name: next.name.trim(), color: next.color, icon: next.icon })
    } catch (e) {
      setName(category.name)
      toast.error(e instanceof Error ? e.message : "Could not save")
    }
  }

  return (
    <li className="space-y-3 rounded-xl border p-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Edit ${category.name} icon`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1 rounded-lg p-1 hover:bg-accent"
        >
          <GameIcon name={category.name} color={category.color} icon={category.icon} size={32} />
          <ChevronDown className={cn("size-3 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        <Input
          aria-label={`Rename ${category.name}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => void save({ name, color: category.color })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${category.name}`}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await onDelete(category.id)
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Could not delete")
              setBusy(false)
            }
          }}
        >
          {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
        </Button>
      </div>
      {open && (
        <div className="space-y-3 border-t pt-3">
          <IconEditor
            name={name}
            color={category.color}
            icon={category.icon}
            onChange={(icon) => void save({ name, color: category.color, icon })}
          />
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">Accent color</div>
            <Swatches value={category.color} onChange={(color) => void save({ name, color })} />
          </div>
        </div>
      )}
    </li>
  )
}

export function CategoriesDialog({
  open,
  onOpenChange,
  categories,
  onAdd,
  onUpdate,
  onDelete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: Category[]
  onAdd: (c: NewCategory) => Promise<unknown>
  onUpdate: (id: string, c: NewCategory) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
}) {
  const [name, setName] = useState("")
  const [icon, setIcon] = useState<string | null>(null)
  const [color, setColor] = useState(CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length])
  const [busy, setBusy] = useState(false)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    try {
      await onAdd({ name: name.trim(), color, icon })
      setName("")
      setIcon(null)
      setColor(CATEGORY_COLORS[(categories.length + 1) % CATEGORY_COLORS.length])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add that game")
    }
    setBusy(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Your games</DialogTitle>
          <DialogDescription>
            Group your purchases by game and give each one a logo. Deleting a game keeps its purchases
            and just removes the tag.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={add} className="space-y-3 rounded-xl border border-dashed p-3">
          <div className="flex gap-2">
            <Input
              aria-label="New game name"
              placeholder="New game, like Bingo Blitz"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit" disabled={busy || !name.trim()}>
              {busy ? <Loader2 className="animate-spin" /> : <Plus />} Add
            </Button>
          </div>
          <IconEditor name={name} color={color} icon={icon} onChange={setIcon} />
          <Swatches value={color} onChange={setColor} />
        </form>

        <ul className="space-y-2">
          {categories.length === 0 && (
            <li className="py-2 text-center text-sm text-muted-foreground">No games yet.</li>
          )}
          {categories.map((c) => (
            <Row
              key={`${c.id}:${c.name}:${c.color}`}
              category={c}
              onSave={async (id, v) => void (await onUpdate(id, v))}
              onDelete={async (id) => void (await onDelete(id))}
            />
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
