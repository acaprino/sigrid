import { sigrid } from '@acaprino/sigrid/vite'
import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `sigrid()` leaves in the build only what this app uses: the rules of its parts and classes, and one icon pack (the
// one its `IconProvider` mounts, with Sigrid's own left out).
// A fixed port: sigrid-look.config.json names the page by it, and Tauri reads the page from it while developing.
export default defineConfig({
  plugins: [react(), tailwind(), sigrid()],
  clearScreen: false,
  server: { port: 5173, strictPort: true },
})
