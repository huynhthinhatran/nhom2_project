import type { ErrorRequestHandler } from 'express'

// Express and its body parser set a 4xx `status` on errors caused by a bad request.
function isBadRequest(err: unknown): boolean {
  if (typeof err !== 'object' || err === null || !('status' in err)) return false
  return typeof err.status === 'number' && err.status >= 400 && err.status < 500
}

// Express recognizes error handlers by their four parameters.
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(err)
    return
  }
  if (isBadRequest(err)) {
    res.status(400).json({ error: 'Invalid request body or URL' })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
