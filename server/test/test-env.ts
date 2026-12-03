import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

export const TEST_DATABASE_URL = 'file:./test.db'

const envFile = fileURLToPath(new URL('../.env.test', import.meta.url))
const parsed: Record<string, string | undefined> = parseEnv(readFileSync(envFile, 'utf8'))

// Guard: the tests delete and recreate this database, so it must never point at dev.db.
if (parsed.DATABASE_URL !== TEST_DATABASE_URL) {
  throw new Error(`server/.env.test must set DATABASE_URL="${TEST_DATABASE_URL}"`)
}

export const testEnv: Record<string, string> = { DATABASE_URL: TEST_DATABASE_URL }
