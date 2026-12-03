"use client"

import { format, parseISO } from "date-fns"
import { ArrowDownLeft, ArrowUpRight, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LedgerRow } from "@/lib/allocate"
import { formatCents } from "@/lib/money"
import { SplitBar } from "@/components/split-bar"
import { cn } from "@/lib/utils"
import type { Entry } from "@/lib/types"

export function Ledger({
  rows,
  onEdit,
  onDelete,
  onAdd,
}: {
  rows: LedgerRow[]
  onEdit: (entry: Entry) => void
  onDelete: (entry: Entry) => void
  onAdd: () => void
}) {
  const newestFirst = [...rows].reverse()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ledger</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {newestFirst.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <p className="font-medium">No entries yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Add each purchase you make in Gemsloot and each transfer you receive. The split between
              your bank and your TFSA is worked out for you.
            </p>
            <Button onClick={onAdd}>Add your first entry</Button>
          </div>
        ) : (
          <ul className="divide-y">
            {newestFirst.map((r) => {
              const isTransfer = r.entry.type === "transfer"
              return (
                <li
                  key={r.entry.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[auto_1.2fr_1.4fr_auto] sm:px-6"
                >
                  <div
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full",
                      isTransfer ? "bg-chart-1/15 text-chart-1" : "bg-destructive/15 text-destructive"
                    )}
                  >
                    {isTransfer ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {r.entry.note || (isTransfer ? "Gemsloot transfer" : "Purchase")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {isTransfer ? "Transfer" : "Purchase"} · {format(parseISO(r.entry.date), "MMM d, yyyy")}
                    </div>
                  </div>

                  <div
                    className="order-last col-span-3 space-y-1.5 sm:order-none sm:col-span-1"
                  >
                    {isTransfer ? (
                      <>
                        <SplitBar keepCents={r.keepCents} tfsaCents={r.tfsaCents} />
                        <div className="flex justify-between text-xs tabular">
                          <span className="text-chart-2">Bank {formatCents(r.keepCents)}</span>
                          <span className="text-chart-1">TFSA {formatCents(r.tfsaCents)}</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-muted-foreground tabular">
                        Owed after this: {formatCents(r.owedAfterCents)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <span
                      className={cn(
                        "mr-1 text-sm font-semibold tabular",
                        isTransfer ? "text-chart-1" : "text-destructive"
                      )}
                    >
                      {isTransfer ? "+" : "-"}
                      {formatCents(r.entry.amountCents)}
                    </span>
                    <Button variant="ghost" size="icon-sm" aria-label="Edit entry" onClick={() => onEdit(r.entry)}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label="Delete entry" onClick={() => onDelete(r.entry)}>
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
