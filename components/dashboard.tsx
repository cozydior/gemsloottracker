"use client"

import { useMemo, useState } from "react"
import { ArrowUpFromLine, Download, Gem, Landmark, Loader2, LogOut, Pencil, PiggyBank, Plus } from "lucide-react"
import { BalanceDialog, CashOutDialog, ConfirmCashOutDialog } from "@/components/balance-dialogs"
import { CategoriesDialog } from "@/components/categories-dialog"
import { EntryDialog, type DialogState } from "@/components/entry-dialog"
import { GamesPanel } from "@/components/games-panel"
import { useCelebration } from "@/components/emote-burst"
import { MoodEmote } from "@/components/mood-emote"
import { AnimatedMoney, Reveal } from "@/components/motion-bits"
import { Ledger } from "@/components/ledger"
import { Logo } from "@/components/logo"
import { NamedEmote } from "@/components/named-emote"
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
import { BALANCE_MIGRATION_FILE, BALANCE_MIGRATION_SQL } from "@/lib/migration-sql"
import { cn } from "@/lib/utils"
import type { Entry, EntryType } from "@/lib/types"

function MigrationBanner() {
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-2 rounded-xl border border-bank/40 bg-bank/10 p-4 text-sm">
      <p className="font-medium">One quick database update is needed for the Gemsloot balance and cash-outs.</p>
      <p className="text-muted-foreground">
        Copy the SQL, paste it in the Supabase SQL editor and run it once. Then refresh. It is also saved as{" "}
        <code>{BALANCE_MIGRATION_FILE}</code>.
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(BALANCE_MIGRATION_SQL)
          setCopied(true)
        }}
      >
        {copied ? "Copied" : "Copy the SQL"}
      </Button>
    </div>
  )
}

function MiniStat({
  label,
  cents,
  signed,
  emote,
  className,
}: {
  label: string
  cents: number
  signed?: boolean
  emote?: string
  className?: string
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="rounded-xl border bg-card/60 px-4 py-3"
    >
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {label}
        {emote && <NamedEmote name={emote} size={24} />}
      </div>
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
  const [balanceOpen, setBalanceOpen] = useState(false)
  const [cashOutOpen, setCashOutOpen] = useState(false)
  const [toConfirm, setToConfirm] = useState<Entry | null>(null)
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
    const cancelling = removed.type === "transfer" && removed.status === "pending"
    await guard(() => (cancelling ? ledger.cancelCashOut(removed) : ledger.deleteEntry(removed.id)), () =>
      party.celebrate("delete", {
        title: cancelling ? "Cash-out cancelled" : "Entry deleted",
        subtitle: cancelling ? "The money went back to your Gemsloot balance." : "Every split after it was recalculated.",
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
          <Button onClick={() => setCashOutOpen(true)} disabled={ledger.balanceCents <= 0}>
            <ArrowUpFromLine /> Cash out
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

      {!ledger.loading && !ledger.balanceReady && <MigrationBanner />}

      {ledger.loading ? (
        <div className="flex h-64 items-center justify-center">
          <MoodEmote mood="gain" size={72} />
        </div>
      ) : (
        <>
          <Reveal delay={0.05} className="grid gap-4 lg:grid-cols-3">
            <Card className="glow-card relative overflow-hidden border-primary/40 transition-transform duration-300 hover:-translate-y-1">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-primary/25 blur-3xl" />
              <CardContent className="relative space-y-3">
                <NamedEmote name="xqcBOOM" size={56} className="absolute right-4 top-0" />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Gem className="size-4 text-primary" /> In your Gemsloot account
                </div>
                <div className="text-4xl font-semibold tracking-tight tabular xl:text-5xl">
                  <AnimatedMoney cents={ledger.balanceCents} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {summary.inFlightCents > 0
                    ? `${formatCents(summary.inFlightCents)} is on its way to your bank (${summary.pendingCashOuts.length} pending).`
                    : "What you have earned in the game and not cashed out yet."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setBalanceOpen(true)}>
                    <Pencil /> Update balance
                  </Button>
                  <Button size="sm" onClick={() => setCashOutOpen(true)} disabled={ledger.balanceCents <= 0}>
                    <ArrowUpFromLine /> Cash out
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="glow-card relative overflow-hidden border-tfsa/30 transition-transform duration-300 hover:-translate-y-1">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-tfsa/20 blur-3xl" />
              <CardContent className="relative space-y-3">
                <NamedEmote name="FeelsRainMan" size={56} className="absolute right-4 top-0" />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <PiggyBank className="size-4 text-tfsa" /> Move this to your TFSA
                </div>
                <div className="text-4xl font-semibold tracking-tight text-tfsa tabular xl:text-5xl">
                  <AnimatedMoney cents={pending} />
                </div>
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
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-bank/25 transition-transform duration-300 hover:-translate-y-1">
              <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-bank/10 blur-3xl" />
              <CardContent className="relative space-y-3">
                <NamedEmote name="xqcNerd" size={56} className="absolute right-4 top-0" />
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Landmark className="size-4 text-bank" /> Keep this in your bank
                </div>
                <div className="text-4xl font-semibold tracking-tight text-bank tabular xl:text-5xl">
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
              emote="xqcFingerDown"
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
              ["Track your balance", "Keep your Gemsloot balance up to date, then cash out when you are ready."],
              ["Confirm and split", "Enter what actually landed. It first pays back your spending, the rest goes to your TFSA."],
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

          <Reveal delay={0.26}>
            <ProfitChart
              rows={summary.rows}
              profitCents={summary.profitCents}
              snapshots={ledger.snapshots}
              balanceCents={ledger.balanceCents}
              inFlightCents={summary.inFlightCents}
              balanceReady={ledger.balanceReady}
            />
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
            onEdit={(entry) =>
              entry.type === "transfer" && entry.status === "pending"
                ? setToConfirm(entry)
                : setDialog({ open: true, type: entry.type, editing: entry })
            }
            onConfirm={setToConfirm}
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
        currentBalanceCents={ledger.balanceCents}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        onCreateCategory={ledger.addCategory}
        onSubmit={async (entry, editingId, balanceAfter) => {
          if (editingId) await ledger.updateEntry(editingId, entry)
          else if (entry.type === "purchase") await ledger.addPurchase(entry, balanceAfter)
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

      <BalanceDialog
        open={balanceOpen}
        onOpenChange={setBalanceOpen}
        currentCents={ledger.balanceCents}
        onSave={async (cents) => {
          await ledger.setBalance(cents)
          notify("Balance updated", "gain")
        }}
      />

      <CashOutDialog
        open={cashOutOpen}
        onOpenChange={setCashOutOpen}
        balanceCents={ledger.balanceCents}
        onSubmit={async (entry) => {
          await ledger.startCashOut(entry)
          party.celebrate("purchase", {
            title: "Cash-out started",
            subtitle: "Confirm the final amount once it lands.",
            cents: entry.amountCents,
          })
        }}
      />

      <ConfirmCashOutDialog
        entry={toConfirm}
        owedCents={summary.owedCents}
        onOpenChange={(open) => !open && setToConfirm(null)}
        onSubmit={async (id, cents, date) => {
          await ledger.confirmCashOut(id, cents, date)
          party.celebrate("transfer", {
            title: "Gemsloot paid you",
            subtitle: "Your split is ready in All activity.",
            cents,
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
            <DialogTitle>{toDelete?.status === "pending" ? "Cancel this cash-out?" : "Delete this entry?"}</DialogTitle>
            <DialogDescription>
              {toDelete &&
                (toDelete.type === "transfer" && toDelete.status === "pending"
                  ? `Cancel this pending cash-out? ${formatCents(toDelete.grossCents ?? toDelete.amountCents)} goes back to your Gemsloot balance.`
                  : `${toDelete.type === "transfer" ? "Transfer" : "Purchase"} of ${formatCents(toDelete.amountCents)}. Every split after it will be recalculated.`)}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting && <Loader2 className="animate-spin" />}
              {toDelete?.status === "pending" ? "Cancel cash-out" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </MotionConfig>
  )
}
