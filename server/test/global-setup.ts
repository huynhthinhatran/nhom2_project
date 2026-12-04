import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { testEnv } from './test-env.js'

const serverDir = fileURLToPath(new URL('..', import.meta.url))

// Runs once before all server test files: start from a fresh test.db with every migration
// applied (this includes the starter recipes). dev.db is never touched.
export default function setup(): void {
  for (const file of ['test.db', 'test.db-journal']) {
    rmSync(new URL(`../prisma/${file}`, import.meta.url), { force: true })
  }
  execSync('npx prisma migrate deploy', {
    cwd: serverDir,
    env: { ...process.env, ...testEnv },
    stdio: 'inherit',
  })
}
