import { getSupabase } from "./supabase"
import type { Category, Entry, NewCategory, NewEntry } from "./types"

interface EntryRow {
  id: string
  type: "purchase" | "transfer"
  amount_cents: number
  occurred_on: string
  note: string
  category_id: string | null
  tfsa_moved: boolean
  created_at: string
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
    createdAt: r.created_at,
  }
}

function entryToRow(e: NewEntry) {
  return {
    type: e.type,
    amount_cents: e.amountCents,
    occurred_on: e.date,
    note: e.note,
    category_id: e.categoryId,
  }
}

function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message)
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

export async function setTfsaMoved(ids: string[], moved: boolean): Promise<void> {
  if (ids.length === 0) return
  const { error } = await getSupabase().from("entries").update({ tfsa_moved: moved }).in("id", ids)
  fail(error)
}

export async function deleteEntry(id: string): Promise<void> {
  const { error } = await getSupabase().from("entries").delete().eq("id", id)
  fail(error)
}

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await getSupabase()
    .from("categories")
    .select("id, name, color")
    .order("created_at", { ascending: true })
  fail(error)
  return data as Category[]
}

export async function addCategory(category: NewCategory): Promise<Category> {
  const { data, error } = await getSupabase()
    .from("categories")
    .insert(category)
    .select("id, name, color")
    .single()
  if (error?.code === "23505") throw new Error(`You already have a game called "${category.name}".`)
  fail(error)
  return data as Category
}

export async function updateCategory(id: string, category: NewCategory): Promise<void> {
  const { error } = await getSupabase().from("categories").update(category).eq("id", id)
  if (error?.code === "23505") throw new Error(`You already have a game called "${category.name}".`)
  fail(error)
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await getSupabase().from("categories").delete().eq("id", id)
  fail(error)
}
