import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Set in compose.yaml: the browser then reaches Vite through nginx on port 8080.
const docker = process.env.DOCKER_DEV === '1'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Laravel serves the built files from backend/public/build.
  base: command === 'build' ? '/build/' : '/',
  build: {
    outDir: '../backend/public/build',
    emptyOutDir: true,
    manifest: true,
    // Our security policy refuses fonts written inside the CSS.
    assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
  },
  plugins: [react(), tailwindcss()],
  // The API only accepts this exact address, so fail instead of changing port.
  server: {
    port: 5173,
    strictPort: true,
    ...(docker && {
      host: true,
      hmr: { clientPort: 8080 },
      // Windows does not tell containers about changed files, so look for them.
      watch: { usePolling: true, interval: 700 },
    }),
  },
}))
