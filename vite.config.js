import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5190, strictPort: true },
  preview: { port: 5191 },
  optimizeDeps: { exclude: ['@imgly/background-removal'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
  },
})
