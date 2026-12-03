"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Check, Loader2, Plus } from "lucide-react"
import { GameIcon } from "@/components/game-icon"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CATEGORY_COLORS } from "@/lib/categories"
import { centsToInput, parseDollarsToCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { Category, Entry, EntryType, NewCategory, NewEntry } from "@/lib/types"

export interface DialogState {
  open: boolean
  type: EntryType
  editing: Entry | null
  categoryId?: string | null
}

const COPY: Record<EntryType, { title: string; hint: string; placeholder: string }> = {
  purchase: {
    title: "Purchase",
    hint: "Money you spent from your card, like a Bingo Pass.",
    placeholder: "Bingo Pass",
  },
  transfer: {
    title: "Transfer",
    hint: "A payout that already landed in your bank. To cash out your Gemsloot balance, use the Cash out button.",
    placeholder: "Gemsloot payout",
  },
}

type Props = {
  state: DialogState
  categories: Category[]
  onOpenChange: (open: boolean) => void
  currentBalanceCents: number
  onSubmit: (entry: NewEntry, editingId: string | null, balanceAfterCents: number | null) => Promise<void>
  onCreateCategory: (category: NewCategory) => Promise<Category>
}

export function EntryDialog(props: Props) {
  return (
    <Dialog open={props.state.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <EntryForm {...props} />
      </DialogContent>
    </Dialog>
  )
}

function EntryForm({ state, categories, currentBalanceCents, onOpenChange, onSubmit, onCreateCategory }: Props) {
  const editing = state.editing
  const [type, setType] = useState<EntryType>(editing ? editing.type : state.type)
  const [amount, setAmount] = useState(editing ? centsToInput(editing.amountCents) : "")
  const [date, setDate] = useState(editing ? editing.date : format(new Date(), "yyyy-MM-dd"))
  const [note, setNote] = useState(editing ? editing.note : "")
  const [categoryId, setCategoryId] = useState<string | null>(
    editing ? editing.categoryId : (state.categoryId ?? null)
  )
  const [balance, setBalance] = useState("")
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createCategory() {
    const name = newName.trim()
    if (!name) return
    try {
      const created = await onCreateCategory({
        name,
        color: CATEGORY_COLORS[categories.length % CATEGORY_COLORS.length],
      })
      setCategoryId(created.id)
      setNewName("")
      setAdding(false)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create that game.")
    }
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault()
    const cents = parseDollarsToCents(amount)
    if (cents === null || cents <= 0) {
      setError("Enter an amount greater than 0, like 10 or 13.50.")
      return
    }
    if (!date) {
      setError("Pick a date.")
      return
    }
    let balanceAfter: number | null = null
    if (type === "purchase" && !editing && balance.trim()) {
      balanceAfter = parseDollarsToCents(balance)
      if (balanceAfter === null) {
        setError("Enter your Gemsloot balance like 3.50, or leave it empty.")
        return
      }
    }
    setBusy(true)
    try {
      await onSubmit(
        {
          type,
          amountCents: cents,
          date,
          note: note.trim(),
          categoryId: type === "purchase" ? categoryId : null,
        },
        editing?.id ?? null,
        balanceAfter
      )
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this entry.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>
          {editing ? "Edit" : "Add"} {COPY[type].title.toLowerCase()}
        </DialogTitle>
        <DialogDescription>{COPY[type].hint}</DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="Entry type">
        {(["purchase", "transfer"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={type === t}
            onClick={() => setType(t)}
            className={cn(
              "rounded-md py-1.5 text-sm font-medium transition-colors",
              type === t
                ? t === "purchase"
                  ? "bg-loss/20 text-loss"
                  : "bg-gain/20 text-gain"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t === "purchase" ? "Purchase (money out)" : "Past transfer (money in)"}
          </button>
        ))}
      </div>

      <div className="grid gap-2">
        <Label htmlFor="amount">Amount (CAD)</Label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground">
            $
          </span>
          <Input
            id="amount"
            inputMode="decimal"
            autoFocus
            placeholder="0.00"
            className="pl-6 tabular"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      </div>

      {type === "purchase" && !editing && (
        <div className="grid gap-2">
          <Label htmlFor="balance">
            Gemsloot balance after this <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground">
              $
            </span>
            <Input
              id="balance"
              inputMode="decimal"
              placeholder={centsToInput(currentBalanceCents)}
              className="pl-6 tabular"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Got paid back in the game? Type what your balance is now and it updates the Gemsloot balance.
          </p>
        </div>
      )}

      {type === "purchase" && (
      <div className="grid gap-2">
        <Label>Game</Label>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Game">
          <button
            type="button"
            role="radio"
            aria-checked={categoryId === null}
            onClick={() => setCategoryId(null)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              categoryId === null
                ? "border-primary bg-primary/15 text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            None
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-3 text-xs transition-colors",
                categoryId === c.id
                  ? "border-primary bg-primary/15 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <GameIcon name={c.name} color={c.color} icon={c.icon} size={16} />
              {c.name}
              {categoryId === c.id && <Check className="size-3" />}
            </button>
          ))}
          {adding ? (
            <span className="flex items-center gap-1">
              <Input
                autoFocus
                aria-label="New game name"
                placeholder="Game name"
                className="h-7 w-32 text-xs"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    void createCategory()
                  }
                }}
              />
              <Button type="button" size="xs" onClick={() => void createCategory()}>
                Add
              </Button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex items-center gap-1 rounded-full border border-dashed px-3 py-1 text-xs text-primary hover:bg-primary/10"
            >
              <Plus className="size-3" /> New game
            </button>
          )}
        </div>
      </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="note">Note</Label>
          <Input
            id="note"
            placeholder={COPY[type].placeholder}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          {editing ? "Save changes" : "Add entry"}
        </Button>
      </DialogFooter>
    </form>
  )
}
