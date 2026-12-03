import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { BALANCE_MIGRATION_FILE, BALANCE_MIGRATION_SQL } from "./migration-sql"

describe("balance migration", () => {
  it("matches the SQL file on disk", () => {
    expect(readFileSync(BALANCE_MIGRATION_FILE, "utf8")).toBe(BALANCE_MIGRATION_SQL)
  })
})
