import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import os from 'os'

export default defineConfig({
  plugins: [react()],
  // Store Vite cache in the system temp directory to avoid Windows file-lock issues
  cacheDir: path.join(os.tmpdir(), 'vite-do178c-cache'),
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      }
    }
  },
})
