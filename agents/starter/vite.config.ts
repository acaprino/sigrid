import tailwind from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// A fixed port: sigrid-look.config.json names the page by it, and Tauri reads the page from it while developing.
export default defineConfig({
  plugins: [react(), tailwind()],
  clearScreen: false,
  server: { port: 5173, strictPort: true },
})
