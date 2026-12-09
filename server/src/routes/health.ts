import { Router } from 'express'

// Liveness check for the hosting platform (Session 9). It only reports that the process is
// answering requests: no database call, no secrets, nothing about the build or the stack.
export const healthRouter = Router()

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok' })
})
