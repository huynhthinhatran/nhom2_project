import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // 127.0.0.1, not localhost: the API listens on IPv4 only, and localhost can resolve to ::1.
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
})
