// Network settings for the API server.
// There is no login yet (PRD section 8), so by default the API only accepts connections from this computer.

const LOCAL_HOSTNAMES = ['localhost', '127.0.0.1', '[::1]']

// HOST=0.0.0.0 is only for a deployed server (Session 9) that sits behind its own protection.
export function getListenHost(env: NodeJS.ProcessEnv = process.env): string {
  const host = env.HOST?.trim()
  return host === undefined || host === '' ? '127.0.0.1' : host
}

// Host names the API answers to. ALLOWED_HOSTS adds more, comma-separated (e.g. the public domain).
export function getAllowedHostnames(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const extra = (env.ALLOWED_HOSTS ?? '')
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter((name) => name !== '')
  return new Set([...LOCAL_HOSTNAMES, ...extra])
}
