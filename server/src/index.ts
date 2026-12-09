import { app } from './app.js'
import { getListenHost } from './network-config.js'

const PORT = 3000
const HOST = getListenHost()

app.listen(PORT, HOST, (error) => {
  if (error) throw error
  console.log(`Server listening on http://${HOST}:${PORT}`)
})
