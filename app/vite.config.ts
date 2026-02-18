import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    host: '0.0.0.0',   // Required to be accessible from outside the Docker container
    port: 5173,
    watch: {
      usePolling: true, // Required for hot-reload inside Docker
    },
    proxy: {
      // Forward /api/* requests to the token server
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
})
