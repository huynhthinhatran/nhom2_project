import type { RequestHandler } from 'express'
import { getAllowedHostnames } from '../network-config.js'

// Blocks DNS rebinding: a web page on attacker.example can point its own name at 127.0.0.1 and then
// call our API from the browser as "same origin". The browser still sends `Host: attacker.example`,
// so only requests for our own host names are answered.
export function hostCheck(allowed: Set<string> = getAllowedHostnames()): RequestHandler {
  return (req, res, next) => {
    const host = req.headers.host?.toLowerCase() ?? ''
    // Remove the port: "localhost:3000" → "localhost", "[::1]:3000" → "[::1]".
    const hostname = host.replace(/:\d+$/, '')
    if (!allowed.has(hostname)) {
      res.status(403).json({ error: 'Host not allowed' })
      return
    }
    next()
  }
}
