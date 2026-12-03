"use client";

import { format, parseISO } from "date-fns";
import { formatFeeCad, feeCad } from "@/lib/fees";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GameIcon } from "@/components/game-icon"
import { SplitBar } from "@/components/split-bar"
import { matchesGame, type GameStats } from "@/lib/categories"
import { AnimatedMoney } from "@/components/motion-bits";
import { NamedEmote } from "@/components/named-emote";
import type { LedgerRow } from "@/lib/allocate";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Category, Entry } from "@/lib/types";

export function Ledger({
  rows,
  categories,
  filter,
  onClearFilter,
  onEdit,
  onDelete,
  onToggleMoved,
  onConfirm,
  onAdd,
  totalSpentCents,
  totalReceivedCents,
}: {
  rows: LedgerRow[];
  categories: Category[];
  filter: Pick<GameStats, "id" | "name" | "color" | "icon"> | null;
  onClearFilter: () => void;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
  onToggleMoved: (entry: Entry, tfsaCents: number) => void;
  onConfirm: (entry: Entry) => void;
  onAdd: () => void;
  totalSpentCents: number;
  totalReceivedCents: number;
}) {
  const visible = [...rows]
    .sort(
      (a, b) =>
        b.entry.createdAt.localeCompare(a.entry.createdAt) ||
        b.entry.date.localeCompare(a.entry.date),
    )
    .filter((r) => !filter || matchesGame(r.entry, filter.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle>All activity</CardTitle>
        {filter && (
          <CardAction>
            <button
              type="button"
              onClick={onClearFilter}
              className="flex items-center gap-1.5 rounded-full border border-primary bg-primary/10 px-3 py-1 text-xs"
            >
              <GameIcon
                name={filter.name}
                color={filter.color}
                icon={filter.icon}
                size={16}
              />
              {filter.name}
              <X className="size-3" />
            </button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="p-0">
        <div className="grid grid-cols-2 divide-x border-y text-center">
          <div className="px-4 py-3">
            <div className="text-xs text-muted-foreground">You spent</div>
            <div className="text-lg font-semibold tabular text-loss">
              <AnimatedMoney cents={totalSpentCents} />
            </div>
          </div>
          <div className="px-4 py-3">
            <div className="text-xs text-muted-foreground">Gemsloot paid you</div>
            <div className="text-lg font-semibold tabular text-gain">
              <AnimatedMoney cents={totalReceivedCents} />
            </div>
          </div>
        </div>
        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <NamedEmote name="catJAM" size={72} />
            <p className="font-medium">
              {filter
                ? `Nothing logged for ${filter.name} yet`
                : "No entries yet"}
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Add each purchase you make in Gemsloot and each transfer you
              receive. The split between your bank and your TFSA is worked out
              for you.
            </p>
            <Button onClick={onAdd}>Add an entry</Button>
          </div>
        ) : (
          <ul className="divide-y">
            <AnimatePresence initial={false} mode="popLayout">
            {visible.map((r) => {
              const isTransfer = r.entry.type === "transfer";
              const isPending = isTransfer && r.entry.status === "pending";
              const game = isTransfer ? undefined : categories.find((c) => c.id === r.entry.categoryId);
              return (
                <motion.li
                  key={r.entry.id}
                  layout
                  initial={{ opacity: 0, x: -24, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 260, damping: 28 }}
                  className="space-y-3 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-6"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full",
                        isTransfer
                          ? "bg-gain/15 text-gain"
                          : "bg-loss/15 text-loss",
                      )}
                    >
                      {isTransfer ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <ArrowUpRight className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {r.entry.note ||
                          (isTransfer ? "Gemsloot transfer" : "Purchase")}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          {isPending
                            ? "Cash-out pending"
                            : isTransfer
                              ? "Money in"
                              : "Money out"}{" "}
                          ·{" "}
                          {format(parseISO(r.entry.date), "MMM d, yyyy")}
                        </span>
                        {game && (
                          <span className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pl-1 pr-2">
                            <GameIcon
                              name={game.name}
                              color={game.color}
                              icon={game.icon}
                              size={14}
                            />
                            {game.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "text-sm font-semibold tabular",
                        isPending
                          ? "text-bank"
                          : isTransfer
                            ? "text-gain"
                            : "text-loss",
                      )}
                    >
                      {isPending ? "~" : isTransfer ? "+" : "-"}
                      {formatCents(r.entry.amountCents)}
                    </span>
                    <div className="flex">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Edit entry"
                        onClick={() => onEdit(r.entry)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Delete entry"
                        onClick={() => onDelete(r.entry)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>

                  {isPending ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 pl-12">
                      <p className="text-xs text-muted-foreground tabular">
                        {r.entry.grossCents !== null &&
                          `Took out ${formatCents(r.entry.grossCents)}`}
                        {r.entry.feeLtc !== null && r.entry.ltcCad !== null &&
                          ` · est. network fee ${formatFeeCad(feeCad(r.entry.feeLtc, r.entry.ltcCad))}`}
                        {" · "}Enter the final amount once it lands.
                      </p>
                      <Button size="sm" onClick={() => onConfirm(r.entry)}>
                        Confirm final amount
                      </Button>
                    </div>
                  ) : isTransfer ? (
                    <div className="grid items-center gap-3 pl-12 sm:grid-cols-[1fr_auto]">
                      <div className="space-y-1.5">
                        <SplitBar
                          keepCents={r.keepCents}
                          tfsaCents={r.tfsaCents}
                        />
                        <div className="flex flex-wrap justify-between gap-x-4 text-xs tabular">
                          <span className="text-bank">
                            Stays in bank {formatCents(r.keepCents)}
                          </span>
                          <span className="text-tfsa">
                            Goes to TFSA {formatCents(r.tfsaCents)}
                          </span>
                        </div>
                      </div>
                      {r.tfsaCents === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          Nothing to move
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant={r.entry.tfsaMoved ? "ghost" : "outline"}
                          className={
                            r.entry.tfsaMoved ? "text-gain" : undefined
                          }
                          onClick={() => onToggleMoved(r.entry, r.tfsaCents)}
                        >
                          {r.entry.tfsaMoved ? (
                            <>
                              <NamedEmote name="Clap" size={20} className="animate-none" /> <Check /> Moved to TFSA
                            </>
                          ) : (
                            <>Mark {formatCents(r.tfsaCents)} as moved</>
                          )}
                        </Button>
                      )}
                    </div>
                  ) : (
                    <p className="pl-12 text-xs text-muted-foreground tabular">
                      Waiting to be paid back after this:{" "}
                      {formatCents(r.owedAfterCents)}
                    </p>
                  )}
                </motion.li>
              );
            })}
            </AnimatePresence>
          </ul>
        )}
        {visible.length > 0 && (
          <div className="flex justify-center border-t py-4">
            <NamedEmote name="catJAM" size={40} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
