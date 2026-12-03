import { getSupabase } from "./supabase"
import { BALANCE_MIGRATION_FILE } from "./migration-sql"
import type { BalanceSnapshot, Category, Entry, NewCategory, NewEntry } from "./types"

interface EntryRow {
  id: string
  type: "purchase" | "transfer"
  amount_cents: number
  occurred_on: string
  note: string
  category_id: string | null
  tfsa_moved: boolean
  tfsa_moved_cents?: number | null
  kept_done?: boolean
  created_at: string
  status?: "pending" | "confirmed"
  gross_cents?: number | null
  fee_ltc?: number | null
  ltc_cad?: number | null
}

function entryFromRow(r: EntryRow): Entry {
  return {
    id: r.id,
    type: r.type,
    amountCents: Number(r.amount_cents),
    date: r.occurred_on,
    note: r.note,
    categoryId: r.category_id,
    tfsaMoved: r.tfsa_moved,
    tfsaMovedCents: r.tfsa_moved_cents == null ? null : Number(r.tfsa_moved_cents),
    keptDone: r.kept_done ?? false,
    createdAt: r.created_at,
    status: r.status ?? "confirmed",
    grossCents: r.gross_cents == null ? null : Number(r.gross_cents),
    feeLtc: r.fee_ltc ?? null,
    ltcCad: r.ltc_cad ?? null,
  }
}

function entryToRow(e: NewEntry) {
  return {
    type: e.type,
    amount_cents: e.amountCents,
    occurred_on: e.date,
    note: e.note,
    category_id: e.categoryId,
    ...(e.status ? { status: e.status } : {}),
    ...(e.grossCents != null ? { gross_cents: e.grossCents } : {}),
    ...(e.feeLtc != null ? { fee_ltc: e.feeLtc } : {}),
    ...(e.ltcCad != null ? { ltc_cad: e.ltcCad } : {}),
  }
}

const BALANCE_HINT = `Your database needs the balance update. Run ${BALANCE_MIGRATION_FILE} in the Supabase SQL editor.`

const MISSING_COLUMN = ["42703", "PGRST204"]
const MISSING_TABLE = ["42P01", "PGRST205"]

const KEPT_HINT =
  "Your database needs one more column. Run this in the Supabase SQL editor: alter table public.entries add column if not exists kept_done boolean not null default false;"

const MOVED_HINT =
  "Your database needs one more column. Run this in the Supabase SQL editor: alter table public.entries add column if not exists tfsa_moved_cents bigint;"

function fail(error: { message: string; code?: string } | null) {
  if (!error) return
  if (error.code && MISSING_COLUMN.includes(error.code) && /tfsa_moved_cents/.test(error.message)) throw new Error(MOVED_HINT)
  if (error.code && [...MISSING_COLUMN].includes(error.code) && /kept_done/.test(error.message)) throw new Error(KEPT_HINT)
  if (error.code && [...MISSING_COLUMN, ...MISSING_TABLE].includes(error.code) && /status|gross|fee_ltc|ltc_cad|balance_snapshots/.test(error.message))
    throw new Error(BALANCE_HINT)
  throw new Error(error.message)
}

export async function listEntries(): Promise<Entry[]> {
  const { data, error } = await getSupabase()
    .from("entries")
    .select("*")
    .order("occurred_on", { ascending: true })
    .order("created_at", { ascending: true })
  fail(error)
  return (data as EntryRow[]).map(entryFromRow)
}

export async function addEntry(entry: NewEntry): Promise<void> {
  const { error } = await getSupabase().from("entries").insert(entryToRow(entry))
  fail(error)
}

export async function updateEntry(id: string, entry: NewEntry): Promise<void> {
  const { error } = await getSupabase().from("entries").update(entryToRow(entry)).eq("id", id)
  fail(error)
}

export async function confirmCashOut(id: string, amountCents: number, date: string): Promise<void> {
  const { error } = await getSupabase()
    .from("entries")
    .update({
      amount_cents: amountCents,
      occurred_on: date,
      status: "confirmed",
      created_at: new Date().toISOString(),
    })
    .eq("id", id)
  fail(error)
}

export async function listSnapshots(): Promise<{ snapshots: BalanceSnapshot[]; available: boolean }> {
  const { data, error } = await getSupabase()
    .from("balance_snapshots")
    .select("*")
    .order("occurred_on", { ascending: true })
    .order("created_at", { ascending: true })
  if (error) {
    if (error.code && MISSING_TABLE.includes(error.code)) return { snapshots: [], available: false }
    throw new Error(error.message)
  }
  return {
    available: true,
    snapshots: (data as { id: string; balance_cents: number; occurred_on: string; created_at: string }[]).map((r) => ({
      id: r.id,
      balanceCents: Number(r.balance_cents),
      date: r.occurred_on,
      createdAt: r.created_at,
    })),
  }
}

export async function addSnapshot(balanceCents: number, date: string): Promise<void> {
  const { error } = await getSupabase()
    .from("balance_snapshots")
    .insert({ balance_cents: balanceCents, occurred_on: date })
  fail(error)
}

export async function setTfsaMoved(items: { id: string; cents: number }[], moved: boolean): Promise<void> {
  if (items.length === 0) return
  const db = getSupabase()
  const results = await Promise.all(
    items.map(({ id, cents }) =>
      db
        .from("entries")
        .update({ tfsa_moved: moved, tfsa_moved_cents: moved ? cents : null })
        .eq("id", id)
    )
  )
  const missingCol = results.some(
    ({ error }) => error?.code && MISSING_COLUMN.includes(error.code) && /tfsa_moved_cents/.test(error.message)
  )
  if (missingCol) {
    const { error } = await db
      .from("entries")
      .update({ tfsa_moved: moved })
      .in(
        "id",
        items.map((i) => i.id)
      )
    fail(error)
    return
  }
  for (const { error } of results) fail(error)
}

export async function setKeptDone(ids: string[], done: boolean): Promise<void> {
  if (ids.length === 0) return
  const { error } = await getSupabase().from("entries").update({ kept_done: done }).in("id", ids)
  fail(error)
}

export async function deleteEntry(id: string): Promise<void> {
  const { error } = await getSupabase().from("entries").delete().eq("id", id)
  fail(error)
}

const ICON_MIGRATION_HINT =
  "Your database needs the category icon update. Run supabase/migrations/20260102000000_category_icons.sql in the Supabase SQL editor."

interface CategoryRow {
  id: string
  name: string
  color: string
  icon?: string | null
}

function categoryFromRow(r: CategoryRow): Category {
  return { id: r.id, name: r.name, color: r.color, icon: r.icon ?? null }
}

function categoryError(error: { code?: string; message: string } | null, name: string) {
  if (error?.code === "23505") throw new Error(`You already have a game called "${name}".`)
  if (error?.code === "42703" || error?.code === "PGRST204") throw new Error(ICON_MIGRATION_HINT)
  fail(error)
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await getSupabase()
    .from("categories")
    .select("*")
    .order("created_at", { ascending: true })
  fail(error)
  return (data as CategoryRow[]).map(categoryFromRow)
}

export async function addCategory(category: NewCategory): Promise<Category> {
  const payload: NewCategory = { name: category.name, color: category.color }
  if (category.icon) payload.icon = category.icon
  const { data, error } = await getSupabase().from("categories").insert(payload).select("*").single()
  categoryError(error, category.name)
  return categoryFromRow(data as CategoryRow)
}

export async function updateCategory(id: string, category: NewCategory): Promise<void> {
  const payload: NewCategory = { name: category.name, color: category.color }
  if (category.icon !== undefined) payload.icon = category.icon
  const { error } = await getSupabase().from("categories").update(payload).eq("id", id)
  categoryError(error, category.name)
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await getSupabase().from("categories").delete().eq("id", id)
  fail(error)
}
