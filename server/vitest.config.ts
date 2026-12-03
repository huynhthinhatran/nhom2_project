import { defineConfig } from 'vitest/config'
import { testEnv } from './test/test-env.js'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // Overrides any DATABASE_URL from the shell (e.g. CI's ci.db), so tests always use test.db.
    env: testEnv,
    globalSetup: './test/global-setup.ts',
    // All test files share one SQLite file, so run them one after another.
    fileParallelism: false,
  },
})
