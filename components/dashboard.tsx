"use client"

import { useMemo, useState } from "react"
import { Download, Landmark, Loader2, LogOut, PiggyBank, Plus } from "lucide-react"
import { CategoriesDialog } from "@/components/categories-dialog"
import { EntryDialog, type DialogState } from "@/components/entry-dialog"
import { EmoteWall } from "@/components/emote-wall"
import { GamesPanel } from "@/components/games-panel"
import { useEmoteBurst } from "@/components/emote-burst"
import { MoodEmote } from "@/components/mood-emote"
import { Ledger } from "@/components/ledger"
import { Logo } from "@/components/logo"
import { NextTransfer } from "@/components/next-transfer"
import { ProfitChart } from "@/components/profit-chart"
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
import { useLedger } from "@/hooks/use-ledger"
import { statsByGame } from "@/lib/categories"
import { notify } from "@/lib/notify"
import { download, toCsv } from "@/lib/export"
import { formatCents, formatSignedCents } from "@/lib/money"
import { cn } from "@/lib/utils"
import type { Entry, EntryType } from "@/lib/types"

function MiniStat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="rounded-xl border bg-card/60 px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-0.5 text-lg font-semibold tabular", className)}>{value}</div>
    </div>
  )
}

export function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const ledger = useLedger()
  const burst = useEmoteBurst()
  const { summary, categories } = ledger
  const [dialog, setDialog] = useState<DialogState>({ open: false, type: "purchase", editing: null })
  const [manageOpen, setManageOpen] = useState(false)
  const [toDelete, setToDelete] = useState<Entry | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [filterId, setFilterId] = useState<string | null>(null)

  const games = useMemo(() => statsByGame(summary.rows, categories), [summary.rows, categories])
  const filter = games.find((g) => g.id === filterId) ?? null

  const openAdd = (type: EntryType) =>
    setDialog({ open: true, type, editing: null, categoryId: filter?.id ?? null })

  async function guard(
    action: () => Promise<unknown>,
    success?: { message: string; mood: "gain" | "loss" | "neutral"; burst?: boolean }
  ) {
    try {
      await action()
      if (success) {
        notify(success.message, success.mood)
        if (success.burst) burst.fire(success.mood)
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : "Something went wrong", "loss")
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    await guard(() => ledger.deleteEntry(toDelete.id), { message: "Entry deleted", mood: "loss" })
    setDeleting(false)
    setToDelete(null)
  }

  const pending = summary.tfsaPendingCents
  const movedCents = summary.totalTfsaCents - pending

  return (
    <div className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-5 sm:px-6 sm:py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo className="h-14" priority />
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
            disabled={ledger.entries.length === 0}
            onClick={() => download("gems-loot-tracker.csv", toCsv(summary, categories), "text/csv")}
          >
            <Download />
          </Button>
          <Button variant="ghost" size="sm" title={`Signed in as ${email}`} onClick={onSignOut}>
            <LogOut /> Sign out
          </Button>
        </div>
      </header>

      {ledger.error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <span>Could not load your data: {ledger.error}</span>
          <Button size="sm" variant="outline" onClick={() => void ledger.reload()}>
            Retry
          </Button>
        </div>
      )}

      {ledger.loading ? (
        <div className="flex h-64 items-center justify-center">
          <MoodEmote mood="gain" size={72} />
        </div>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2">
            <Card className="glow-card relative overflow-hidden border-tfsa/30">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-tfsa/20 blur-3xl" />
              <CardContent className="relative space-y-3">
                <MoodEmote
                  mood={pending > 0 ? "gain" : "neutral"}
                  size={56}
                  className="absolute right-4 top-0"
                />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <PiggyBank className="size-4 text-tfsa" /> Move this to your TFSA
                </div>
                <div className="text-5xl font-semibold tracking-tight text-tfsa tabular sm:text-6xl">
                  {formatCents(pending)}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    {pending === 0
                      ? "You are all caught up."
                      : `${summary.pendingTransferIds.length} transfer${summary.pendingTransferIds.length === 1 ? "" : "s"} waiting. Already moved: ${formatCents(movedCents)}.`}
                  </p>
                  {pending > 0 && (
                    <Button
                      size="sm"
                      onClick={() =>
                        void guard(() => ledger.setTfsaMoved(summary.pendingTransferIds, true), {
                          message: "Marked as moved",
                          mood: "gain",
                          burst: true,
                        })
                      }
                    >
                      Mark all as moved
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-bank/25">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-bank/10 blur-3xl" />
              <CardContent className="relative space-y-3">
                <MoodEmote
                  mood={summary.owedCents > 0 ? "wait" : "gain"}
                  size={56}
                  className="absolute right-4 top-0"
                />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Landmark className="size-4 text-bank" /> Keep this in your bank
                </div>
                <div className="text-5xl font-semibold tracking-tight text-bank tabular sm:text-6xl">
                  {formatCents(summary.owedCents)}
                </div>
                <p className="text-sm text-muted-foreground">
                  Spending that Gemsloot has not paid back yet. It covers your card until later transfers
                  catch up.
                </p>
              </CardContent>
            </Card>
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat label="You spent" value={formatCents(summary.totalSpentCents)} className="text-loss" />
            <MiniStat label="Gemsloot paid you" value={formatCents(summary.totalReceivedCents)} className="text-gain" />
            <MiniStat
              label="Profit so far"
              value={formatSignedCents(summary.profitCents)}
              className={summary.profitCents >= 0 ? "text-gain" : "text-loss"}
            />
            <MiniStat label="Sent to TFSA, all time" value={formatCents(summary.totalTfsaCents)} className="text-tfsa" />
          </section>

          <ol className="grid gap-3 rounded-2xl border bg-card/40 p-4 text-sm sm:grid-cols-3">
            {[
              ["Log what you spend", "Add every purchase you make in a game."],
              ["Log what you get", "Add each Gemsloot transfer when it lands in your bank."],
              ["Follow the split", "Each transfer first pays back your spending. The rest goes to your TFSA."],
            ].map(([title, text], i) => (
              <li key={title} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ol>

          <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <ProfitChart rows={summary.rows} profitCents={summary.profitCents} />
            <NextTransfer owedCents={summary.owedCents} />
          </section>

          <GamesPanel
            stats={games}
            selectedId={filterId}
            onSelect={setFilterId}
            onManage={() => setManageOpen(true)}
          />

          <EmoteWall />

          <Ledger
            rows={summary.rows}
            categories={categories}
            filter={filter}
            onClearFilter={() => setFilterId(null)}
            onAdd={() => openAdd("purchase")}
            onEdit={(entry) => setDialog({ open: true, type: entry.type, editing: entry })}
            onDelete={setToDelete}
            onToggleMoved={(entry) =>
              void guard(
                () => ledger.setTfsaMoved([entry.id], !entry.tfsaMoved),
                entry.tfsaMoved ? undefined : { message: "Moved to TFSA", mood: "gain", burst: true }
              )
            }
          />
        </>
      )}

      {burst.layer}

      <EntryDialog
        state={dialog}
        categories={categories}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onCreateCategory={ledger.addCategory}
        onSubmit={async (entry, editingId) => {
          if (editingId) await ledger.updateEntry(editingId, entry)
          else await ledger.addEntry(entry)
          if (editingId) notify("Entry updated", "neutral")
          else if (entry.type === "transfer") {
            notify("Transfer added", "gain")
            burst.fire("gain")
          } else notify("Purchase added", "neutral")
        }}
      />

      <CategoriesDialog
        open={manageOpen}
        onOpenChange={setManageOpen}
        categories={categories}
        onAdd={ledger.addCategory}
        onUpdate={ledger.updateCategory}
        onDelete={async (id) => {
          await ledger.deleteCategory(id)
          setFilterId((f) => (f === id ? null : f))
        }}
      />

      <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this entry?</DialogTitle>
            <DialogDescription>
              {toDelete &&
                `${toDelete.type === "transfer" ? "Transfer" : "Purchase"} of ${formatCents(toDelete.amountCents)}. Every split after it will be recalculated.`}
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
