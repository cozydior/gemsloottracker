"use client"

import { useState } from "react"
import { format } from "date-fns"
import { Loader2, RefreshCw } from "lucide-react"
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
import { useSolPrice } from "@/hooks/use-sol-price"
import { splitTransfer } from "@/lib/allocate"
import { DEFAULT_FEE_SOL_TEXT, expectedReceivedCents, feeCad, formatFeeCad, parseSol } from "@/lib/fees"
import { centsToInput, formatCents, parseDollarsToCents } from "@/lib/money"
import type { Entry, NewEntry } from "@/lib/types"

function MoneyInput({
  id,
  value,
  onChange,
  placeholder = "0.00",
  autoFocus,
}: {
  id: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  autoFocus?: boolean
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-muted-foreground">
        $
      </span>
      <Input
        id={id}
        inputMode="decimal"
        autoFocus={autoFocus}
        placeholder={placeholder}
        className="pl-6 tabular"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

function Footer({ onCancel, busy, label }: { onCancel: () => void; busy: boolean; label: string }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />}
        {label}
      </Button>
    </DialogFooter>
  )
}

export function BalanceDialog({
  open,
  onOpenChange,
  currentCents,
  onSave,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentCents: number
  onSave: (cents: number) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <BalanceForm currentCents={currentCents} onSave={onSave} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function BalanceForm({
  currentCents,
  onSave,
  onClose,
}: {
  currentCents: number
  onSave: (cents: number) => Promise<void>
  onClose: () => void
}) {
  const [value, setValue] = useState(centsToInput(currentCents))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const cents = parseDollarsToCents(value)
    if (cents === null) {
      setError("Enter your balance like 3.50.")
      return
    }
    setBusy(true)
    try {
      await onSave(cents)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your balance.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Update Gemsloot balance</DialogTitle>
        <DialogDescription>
          Type what your Gemsloot account shows right now, in Canadian dollars. It stays as you set it until
          you update it or cash out.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="balance-now">Balance now (CAD)</Label>
        <MoneyInput id="balance-now" value={value} onChange={setValue} autoFocus />
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Footer onCancel={onClose} busy={busy} label="Save balance" />
    </form>
  )
}

export type CashOutInput = NewEntry & { grossCents: number }

export function CashOutDialog({
  open,
  onOpenChange,
  balanceCents,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  balanceCents: number
  onSubmit: (entry: CashOutInput) => Promise<void>
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <CashOutForm balanceCents={balanceCents} onSubmit={onSubmit} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CashOutForm({
  balanceCents,
  onSubmit,
  onClose,
}: {
  balanceCents: number
  onSubmit: (entry: CashOutInput) => Promise<void>
  onClose: () => void
}) {
  const { price, error: priceError, loading, reload } = useSolPrice(true)
  const [gross, setGross] = useState(balanceCents > 0 ? centsToInput(balanceCents) : "")
  const [feeSolText, setFeeSolText] = useState(DEFAULT_FEE_SOL_TEXT)
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const grossCents = parseDollarsToCents(gross)
  const feeSol = parseSol(feeSolText)
  const rate = price?.cadPerSol ?? null
  const feeDollars = feeSol !== null && rate !== null ? feeCad(feeSol, rate) : null
  const expected =
    grossCents !== null && feeSol !== null && rate !== null
      ? expectedReceivedCents(grossCents, feeSol, rate)
      : grossCents

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (grossCents === null || grossCents <= 0) {
      setError("Enter how much you are taking out of Gemsloot.")
      return
    }
    if (grossCents > balanceCents) {
      setError(`You only have ${formatCents(balanceCents)} in Gemsloot. Update your balance first if that is out of date.`)
      return
    }
    if (feeSol === null) {
      setError("Enter the network fee in SOL, like 0.000000713, or 0.")
      return
    }
    if (expected === null || expected <= 0) {
      setError("The fee is bigger than what you are sending.")
      return
    }
    setBusy(true)
    try {
      await onSubmit({
        type: "transfer",
        amountCents: expected,
        grossCents,
        feeLtc: feeSol,
        ltcCad: rate,
        date,
        note: note.trim(),
        categoryId: null,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the cash-out.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Cash out from Gemsloot</DialogTitle>
        <DialogDescription>
          Take money out of your Gemsloot balance. It stays pending until you confirm what you actually got
          after selling the coin, then it counts as money in.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="cash-gross">Amount to cash out (CAD)</Label>
          <button
            type="button"
            className="text-xs text-primary hover:underline"
            onClick={() => setGross(centsToInput(balanceCents))}
          >
            Use full balance ({formatCents(balanceCents)})
          </button>
        </div>
        <MoneyInput id="cash-gross" value={gross} onChange={setGross} autoFocus />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="cash-fee">Network fee (SOL)</Label>
        <Input
          id="cash-fee"
          inputMode="decimal"
          className="tabular"
          value={feeSolText}
          onChange={(e) => setFeeSolText(e.target.value)}
        />
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {loading
              ? "Loading the live Solana price..."
              : rate !== null
                ? `Live price: 1 SOL = ${formatCents(Math.round(rate * 100))} CAD (${price?.source})`
                : (priceError ?? "No live price")}
          </span>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Refresh price" onClick={() => void reload()}>
            <RefreshCw className={loading ? "animate-spin" : undefined} />
          </Button>
        </div>
      </div>

      <div className="space-y-1.5 rounded-xl border bg-muted/30 p-3 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Taking out</span>
          <span className="tabular">{grossCents !== null ? formatCents(grossCents) : "-"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Network fee</span>
          <span className="tabular">{feeDollars !== null ? `-${formatFeeCad(feeDollars)}` : "unknown"}</span>
        </div>
        <div className="flex justify-between border-t pt-1.5 font-medium">
          <span>Expected to land</span>
          <span className="tabular text-bank">{expected !== null ? formatCents(expected) : "-"}</span>
        </div>
        <p className="pt-1 text-xs text-muted-foreground">
          Your exchange can add its own spread, so you will enter the real amount when it arrives.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="cash-date">Date</Label>
          <Input id="cash-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="cash-note">Note</Label>
          <Input id="cash-note" placeholder="Gemsloot payout" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Footer onCancel={onClose} busy={busy} label="Start cash-out" />
    </form>
  )
}

export function ConfirmCashOutDialog({
  entry,
  owedCents,
  onOpenChange,
  onSubmit,
}: {
  entry: Entry | null
  owedCents: number
  onOpenChange: (open: boolean) => void
  onSubmit: (id: string, amountCents: number, date: string) => Promise<void>
}) {
  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {entry && (
          <ConfirmForm
            key={entry.id}
            entry={entry}
            owedCents={owedCents}
            onSubmit={onSubmit}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ConfirmForm({
  entry,
  owedCents,
  onSubmit,
  onClose,
}: {
  entry: Entry
  owedCents: number
  onSubmit: (id: string, amountCents: number, date: string) => Promise<void>
  onClose: () => void
}) {
  const [value, setValue] = useState(centsToInput(entry.amountCents))
  const [date, setDate] = useState(entry.date)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cents = parseDollarsToCents(value)
  const split = cents !== null && cents > 0 ? splitTransfer(owedCents, cents) : null

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (cents === null || cents <= 0) {
      setError("Enter the amount you actually received, like 12.84.")
      return
    }
    setBusy(true)
    try {
      await onSubmit(entry.id, cents, date)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm this cash-out.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Confirm what you received</DialogTitle>
        <DialogDescription>
          {entry.grossCents !== null
            ? `You cashed out ${formatCents(entry.grossCents)} and expected about ${formatCents(entry.amountCents)}.`
            : `You expected about ${formatCents(entry.amountCents)}.`}{" "}
          Enter the final amount that landed after selling the coin.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-2">
        <Label htmlFor="confirm-amount">Final amount received (CAD)</Label>
        <MoneyInput id="confirm-amount" value={value} onChange={setValue} autoFocus />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirm-date">Date it landed</Label>
        <Input id="confirm-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {split && (
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-bank/30 bg-bank/10 p-3">
            <div className="text-xs text-bank">Stays in bank</div>
            <div className="mt-0.5 text-lg font-semibold tabular">{formatCents(split.keepCents)}</div>
          </div>
          <div className="rounded-xl border border-tfsa/30 bg-tfsa/10 p-3">
            <div className="text-xs text-tfsa">Goes to TFSA</div>
            <div className="mt-0.5 text-lg font-semibold tabular">{formatCents(split.tfsaCents)}</div>
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Footer onCancel={onClose} busy={busy} label="Confirm and add" />
    </form>
  )
}
