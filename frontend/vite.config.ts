import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Laravel serves the built files from backend/public/build.
  base: command === 'build' ? '/build/' : '/',
  build: { outDir: '../backend/public/build', emptyOutDir: true, manifest: true },
  plugins: [react(), tailwindcss()],
  // The API only accepts this exact address, so fail instead of changing port.
  server: { port: 5173, strictPort: true },
}))
