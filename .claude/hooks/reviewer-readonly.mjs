// PreToolUse hook for the code-reviewer subagent (.claude/agents/code-reviewer.md).
// The reviewer has Bash so it can run git and the tests, but Bash could also change files
// (sed -i, echo > file, git checkout). This hook only lets through an allow-list of read-only
// commands, and stops Read/Grep on secret files (.env).
// Input: the tool call as JSON on stdin. Exit 2 = block (stderr is shown to Claude). Exit 0 = continue.

// One simple command: no chaining, pipes, redirects or command substitution.
const SHELL_OPERATORS = /[;&|<>`\n\r]|\$\(/

const ALLOWED_COMMANDS = [
  /^git (diff|log|show|status|blame|rev-parse|merge-base|ls-files)( |$)/,
  /^git branch( (--show-current|-a|--all|--list|-v|-vv))*$/,
  /^npm test( |$)/,
  /^npm run lint$/,
  /^npx tsc --noEmit -p (client|server)$/,
]

// git options that write files, run external programs, or read files outside git (e.g. .env).
const FORBIDDEN_GIT_OPTIONS = /(^| )(--output|-o|--ext-diff|--textconv|--no-index)(=| |$)/

// .env holds local secrets. .env.example and .env.test hold no secrets and may be read.
const SECRET_FILE = /(^|[\\/])\.env(\.(?!example$|test$)[^\\/]*)?$/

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
  block('reviewer-readonly hook: could not read the tool call, so it is blocked.')
}

const tool = input.tool_name
const toolInput = input.tool_input ?? {}

if (tool === 'Bash') {
  const command = String(toolInput.command ?? '').trim()
  const allowed =
    !SHELL_OPERATORS.test(command) &&
    ALLOWED_COMMANDS.some((pattern) => pattern.test(command)) &&
    !(command.startsWith('git ') && FORBIDDEN_GIT_OPTIONS.test(command))
  if (!allowed) {
    block(
      `Blocked: the code-reviewer is read-only. "${command}" is not allowed. ` +
        'Allowed: git diff/log/show/status/blame/rev-parse/merge-base/ls-files, git branch --show-current, ' +
        'npm test [-w server|client] [-- <file>], npm run lint, npx tsc --noEmit -p client|server. ' +
        'One command at a time: no ;, &&, |, > or $(...). Use the Read, Grep and Glob tools to read files.',
    )
  }
}

if (tool === 'Read' || tool === 'Grep') {
  const target = String(toolInput.file_path ?? toolInput.path ?? '')
  if (SECRET_FILE.test(target)) {
    block(`Blocked: "${target}" may contain secrets. The reviewer never reads .env files (CLAUDE.md).`)
  }
}

process.exit(0)
