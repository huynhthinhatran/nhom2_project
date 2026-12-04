// PreToolUse hook for the /test-and-fix skill (.claude/skills/test-and-fix/SKILL.md).
// Blocks Edit/Write on test files and test config, so the agent must fix the SOURCE code.
// Input: the tool call as JSON on stdin. Exit 2 = block (stderr is shown to Claude). Exit 0 = continue.
import path from 'node:path'

// Matched against the repo-relative path with forward slashes
// (or the full path if the file is outside the project).
const PROTECTED = [
  /(^|\/)server\/test\//, // server API tests + test DB setup
  /(^|\/)e2e\//, // Playwright E2E tests
  /(^|\/)client\/src\/test\//, // client test setup
  /\.(test|spec)\.[cm]?[jt]sx?$/, // any *.test.ts(x) / *.spec.ts(x)
  /(^|\/)(server|client)\/vitest\.config\.[cm]?[jt]s$/,
  /(^|\/)playwright\.config\.[cm]?[jt]s$/,
  /(^|\/)server\/\.env\.test$/,
]

function block(message) {
  process.stderr.write(`${message}\n`)
  process.exit(2)
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let data = ''
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', (chunk) => {
      data += chunk
    })
    process.stdin.on('end', () => resolve(data))
    process.stdin.on('error', reject)
  })
}

let input
try {
  input = JSON.parse(await readStdin())
} catch {
  // Fail closed: if we cannot tell which file is edited, do not allow the edit.
  block('protect-test-files hook: could not read the tool call, so the edit is blocked. Ask the user.')
}

const toolInput = input.tool_input ?? {}
const target = toolInput.file_path ?? toolInput.notebook_path
if (typeof target !== 'string' || target === '') process.exit(0)

const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const absolute = path.resolve(projectDir, target)
const relative = path.relative(projectDir, absolute)
const inside = relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative)
const candidate = (inside ? relative : absolute).replace(/\\/g, '/')

if (PROTECTED.some((pattern) => pattern.test(candidate))) {
  block(
    `Blocked by /test-and-fix: "${candidate}" is a test file or test config. ` +
      'Fix the source code instead. If you think the test itself is wrong, stop and explain why to the user.',
  )
}
process.exit(0)
