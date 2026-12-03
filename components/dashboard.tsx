"use client"

import { useMemo, useState } from "react"
import { Download, Landmark, Loader2, LogOut, PiggyBank, Plus } from "lucide-react"
import { CategoriesDialog } from "@/components/categories-dialog"
import { EntryDialog, type DialogState } from "@/components/entry-dialog"
import { GamesPanel } from "@/components/games-panel"
import { useCelebration } from "@/components/emote-burst"
import { MoodEmote } from "@/components/mood-emote"
import { AnimatedMoney, Reveal } from "@/components/motion-bits"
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
import { formatCents } from "@/lib/money"
import { MotionConfig, motion } from "motion/react"
import { cn } from "@/lib/utils"
import type { Entry, EntryType } from "@/lib/types"

function MiniStat({
  label,
  cents,
  signed,
  className,
}: {
  label: string
  cents: number
  signed?: boolean
  className?: string
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="rounded-xl border bg-card/60 px-4 py-3"
    >
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={cn("mt-0.5 text-lg font-semibold tabular", className)}>
        <AnimatedMoney cents={cents} signed={signed} />
      </div>
    </motion.div>
  )
}

export function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const ledger = useLedger()
  const party = useCelebration()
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

  async function guard(action: () => Promise<unknown>, after?: () => void) {
    try {
      await action()
      after?.()
    } catch (e) {
      notify(e instanceof Error ? e.message : "Something went wrong", "loss")
    }
  }

  async function confirmDelete() {
    if (!toDelete) return
    setDeleting(true)
    const removed = toDelete
    await guard(() => ledger.deleteEntry(removed.id), () =>
      party.celebrate("delete", {
        title: "Entry deleted",
        subtitle: "Every split after it was recalculated.",
        cents: removed.amountCents,
      })
    )
    setDeleting(false)
    setToDelete(null)
  }

  const pending = summary.tfsaPendingCents
  const movedCents = summary.totalTfsaCents - pending

  return (
    <MotionConfig reducedMotion="user">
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
          <Reveal delay={0.05} className="grid gap-4 md:grid-cols-2">
            <Card className="glow-card relative overflow-hidden border-tfsa/30 transition-transform duration-300 hover:-translate-y-1">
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
                  <AnimatedMoney cents={pending} />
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
                        void guard(
                          () => ledger.setTfsaMoved(summary.pendingTransferIds, true),
                          () =>
                            party.celebrate("moved", {
                              title: "Moved to your TFSA",
                              subtitle: "Free money, now working for you.",
                              cents: pending,
                            })
                        )
                      }
                    >
                      Mark all as moved
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-bank/25 transition-transform duration-300 hover:-translate-y-1">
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
                  <AnimatedMoney cents={summary.owedCents} />
                </div>
                <p className="text-sm text-muted-foreground">
                  Spending that Gemsloot has not paid back yet. It covers your card until later transfers
                  catch up.
                </p>
              </CardContent>
            </Card>
          </Reveal>

          <Reveal delay={0.12} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat label="You spent" cents={summary.totalSpentCents} className="text-loss" />
            <MiniStat label="Gemsloot paid you" cents={summary.totalReceivedCents} className="text-gain" />
            <MiniStat
              label="Profit so far"
              cents={summary.profitCents}
              signed
              className={summary.profitCents >= 0 ? "text-gain" : "text-loss"}
            />
            <MiniStat label="Sent to TFSA, all time" cents={summary.totalTfsaCents} className="text-tfsa" />
          </Reveal>

          <Reveal delay={0.2}>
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
</Reveal>

          <Reveal delay={0.26} className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <ProfitChart rows={summary.rows} profitCents={summary.profitCents} />
            <NextTransfer owedCents={summary.owedCents} />
          </Reveal>

          <Reveal delay={0.32}>
          <GamesPanel
            stats={games}
            selectedId={filterId}
            onSelect={setFilterId}
            onManage={() => setManageOpen(true)}
          />
          </Reveal>

          <Reveal delay={0.4}>
          <Ledger
            rows={summary.rows}
            categories={categories}
            filter={filter}
            onClearFilter={() => setFilterId(null)}
            onAdd={() => openAdd("purchase")}
            onEdit={(entry) => setDialog({ open: true, type: entry.type, editing: entry })}
            onDelete={setToDelete}
            onToggleMoved={(entry, tfsaCents) =>
              void guard(
                () => ledger.setTfsaMoved([entry.id], !entry.tfsaMoved),
                entry.tfsaMoved
                  ? undefined
                  : () =>
                      party.celebrate("moved", {
                        title: "Moved to your TFSA",
                        subtitle: "Another one in the vault.",
                        cents: tfsaCents,
                      })
              )
            }
          />
          </Reveal>
        </>
      )}

      {party.layer}

      <EntryDialog
        state={dialog}
        categories={categories}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onCreateCategory={ledger.addCategory}
        onSubmit={async (entry, editingId) => {
          if (editingId) await ledger.updateEntry(editingId, entry)
          else await ledger.addEntry(entry)
          if (editingId) notify("Entry updated", "neutral")
          else if (entry.type === "transfer")
            party.celebrate("transfer", {
              title: "Gemsloot paid you",
              subtitle: "Your split is ready in All activity.",
              cents: entry.amountCents,
            })
          else
            party.celebrate("purchase", {
              title: "Purchase logged",
              subtitle: "Waiting on the payout.",
              cents: entry.amountCents,
            })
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
    </MotionConfig>
  )
}
