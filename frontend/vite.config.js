import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Any request to /api is forwarded to Flask, so we don't need CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:5000',
    },
  },
})
