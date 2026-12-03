"use client"

import { useRef, useState } from "react"
import {
  CloudCheck,
  Download,
  HardDrive,
  Loader2,
  LogOut,
  PiggyBank,
  Plus,
  Upload,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Charts } from "@/components/charts"
import { EntryDialog, type DialogState } from "@/components/entry-dialog"
import { Ledger } from "@/components/ledger"
import { NextTransfer } from "@/components/next-transfer"
import { SplitBar } from "@/components/split-bar"
import { useEntries } from "@/hooks/use-entries"
import { download, parseImport, toCsv } from "@/lib/export"
import { formatCents, formatSignedCents } from "@/lib/money"
import { clearLocalEntries, readLocalEntries } from "@/lib/store"
import { cn } from "@/lib/utils"
import type { Entry, EntryType, NewEntry } from "@/lib/types"

function Stat({
  label,
  value,
  tone,
  sub,
}: {
  label: string
  value: string
  tone?: "green" | "blue" | "red" | "amber"
  sub?: string
}) {
  const color = {
    green: "text-chart-1",
    blue: "text-chart-2",
    red: "text-destructive",
    amber: "text-chart-4",
  }[tone ?? "blue"]
  return (
    <Card size="sm">
      <CardContent className="space-y-1">
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className={cn("text-2xl font-semibold tabular", tone && color)}>{value}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </CardContent>
    </Card>
  )
}

export function Dashboard({ mode, onSignOut }: { mode: "local" | "cloud"; onSignOut?: () => void }) {
  const { entries, summary, loading, error, reload, add, update, remove, addMany } = useEntries(mode)
  const [dialog, setDialog] = useState<DialogState>({ open: false, type: "purchase", editing: null })
  const [toDelete, setToDelete] = useState<Entry | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [localCount, setLocalCount] = useState(() =>
    mode === "cloud" ? readLocalEntries().length : 0
  )
  const fileRef = useRef<HTMLInputElement>(null)

  const openAdd = (type: EntryType) => setDialog({ open: true, type, editing: null })

  async function saveEntry(entry: NewEntry, editingId: string | null) {
    if (editingId) await update(editingId, entry)
    else await add(entry)
    toast.success(editingId ? "Entry updated" : "Entry added")
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      await remove(toDelete.id)
      toast.success("Entry deleted")
      setToDelete(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete")
    }
    setDeleting(false)
  }

  async function importFile(file: File) {
    try {
      const list = parseImport(await file.text())
      await addMany(list)
      toast.success(`Imported ${list.length} entries`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not import that file")
    }
  }

  async function moveLocalToCloud() {
    try {
      const local = readLocalEntries().map<NewEntry>((e) => ({
        type: e.type,
        amountCents: e.amountCents,
        date: e.date,
        note: e.note,
      }))
      await addMany(local)
      clearLocalEntries()
      setLocalCount(0)
      toast.success(`Moved ${local.length} entries to your account`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not move entries")
    }
  }

  const received = summary.totalReceivedCents

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-chart-1/15 text-chart-1">
            <Wallet className="size-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Gemsloot Ledger</h1>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              {mode === "cloud" ? (
                <>
                  <CloudCheck className="size-3.5 text-chart-1" /> Synced to your account
                </>
              ) : (
                <>
                  <HardDrive className="size-3.5" /> Saved in this browser only
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => openAdd("purchase")}>
            <Plus /> Purchase
          </Button>
          <Button onClick={() => openAdd("transfer")}>
            <Plus /> Transfer
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Export CSV"
            title="Export CSV"
            disabled={entries.length === 0}
            onClick={() => download("gemsloot-ledger.csv", toCsv(summary), "text/csv")}
          >
            <Download />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Import JSON"
            title="Import JSON"
            onClick={() => fileRef.current?.click()}
          >
            <Upload />
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importFile(f)
              e.target.value = ""
            }}
          />
          {onSignOut && (
            <Button variant="ghost" size="icon" aria-label="Sign out" title="Sign out" onClick={onSignOut}>
              <LogOut />
            </Button>
          )}
        </div>
      </header>

      {mode === "cloud" && localCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-chart-2/40 bg-chart-2/10 p-4 text-sm">
          <span>
            This browser has {localCount} entries saved locally. Move them into your account so every
            device sees them.
          </span>
          <Button size="sm" onClick={() => void moveLocalToCloud()}>
            Move to my account
          </Button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <span>Could not load your entries: {error}</span>
          <Button size="sm" variant="outline" onClick={() => void reload()}>
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : (
        <>
          <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Card className="relative overflow-hidden">
              <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-chart-1/10 blur-3xl" />
              <CardContent className="relative space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <PiggyBank className="size-4 text-chart-1" /> Total sent to your TFSA
                </div>
                <div className="text-5xl font-semibold tracking-tight text-chart-1 tabular sm:text-6xl">
                  {formatCents(summary.totalTfsaCents)}
                </div>
                <div className="space-y-2 pt-2">
                  <SplitBar
                    keepCents={summary.totalKeptCents}
                    tfsaCents={summary.totalTfsaCents}
                    className="h-3"
                  />
                  <div className="flex flex-wrap justify-between gap-2 text-xs tabular">
                    <span className="text-chart-2">
                      Kept in bank {formatCents(summary.totalKeptCents)}
                    </span>
                    <span className="text-muted-foreground">
                      of {formatCents(received)} received
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-4">
              <Stat
                label="Still owed"
                value={formatCents(summary.owedCents)}
                tone="amber"
                sub="Keep this in the bank"
              />
              <Stat
                label="Net profit"
                value={formatSignedCents(summary.profitCents)}
                tone={summary.profitCents >= 0 ? "green" : "red"}
                sub="Received minus spent"
              />
              <Stat label="Total spent" value={formatCents(summary.totalSpentCents)} tone="red" />
              <Stat label="Total received" value={formatCents(received)} tone="green" />
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Charts rows={summary.rows} />
            <NextTransfer owedCents={summary.owedCents} />
          </section>

          <Ledger
            rows={summary.rows}
            onAdd={() => openAdd("purchase")}
            onEdit={(entry) => setDialog({ open: true, type: entry.type, editing: entry })}
            onDelete={setToDelete}
          />
        </>
      )}

      <EntryDialog
        state={dialog}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onSubmit={saveEntry}
      />

      <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this entry?</DialogTitle>
            <DialogDescription>
              {toDelete && `${toDelete.type === "transfer" ? "Transfer" : "Purchase"} of ${formatCents(toDelete.amountCents)}. Every split after it will be recalculated.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting && <Loader2 className="animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
