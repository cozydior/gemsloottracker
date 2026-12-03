"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Loader2 } from "lucide-react"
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
import { centsToInput, parseDollarsToCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { Entry, EntryType, NewEntry } from "@/lib/types"

export interface DialogState {
  open: boolean
  type: EntryType
  editing: Entry | null
}

const COPY: Record<EntryType, { title: string; hint: string; placeholder: string }> = {
  purchase: {
    title: "Purchase",
    hint: "Money you spent on your card, like a Bingo Pass.",
    placeholder: "Bingo Pass",
  },
  transfer: {
    title: "Transfer",
    hint: "Money Gemsloot sent to your bank account.",
    placeholder: "Gemsloot payout",
  },
}

type Props = {
  state: DialogState
  onOpenChange: (open: boolean) => void
  onSubmit: (entry: NewEntry, editingId: string | null) => Promise<void>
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

function EntryForm({ state, onOpenChange, onSubmit }: Props) {
  const editing = state.editing
  const [type, setType] = useState<EntryType>(editing ? editing.type : state.type)
  const [amount, setAmount] = useState(editing ? centsToInput(editing.amountCents) : "")
  const [date, setDate] = useState(editing ? editing.date : format(new Date(), "yyyy-MM-dd"))
  const [note, setNote] = useState(editing ? editing.note : "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
    setBusy(true)
    try {
      await onSubmit({ type, amountCents: cents, date, note: note.trim() }, state.editing?.id ?? null)
      onOpenChange(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this entry.")
      setBusy(false)
    }
  }

  return (
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{state.editing ? `Edit ${COPY[type].title.toLowerCase()}` : `Add ${COPY[type].title.toLowerCase()}`}</DialogTitle>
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
                      ? "bg-destructive/20 text-destructive"
                      : "bg-chart-1/20 text-chart-1"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {COPY[t].title}
              </button>
            ))}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="amount">Amount (CAD)</Label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground">$</span>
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
              {state.editing ? "Save changes" : "Add entry"}
            </Button>
          </DialogFooter>
        </form>
  )
}
