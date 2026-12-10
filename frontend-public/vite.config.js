import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // npm run dev against the docker stack
    proxy: { '/api': 'http://localhost:8080', '/media': 'http://localhost:8080' },
  },
})
