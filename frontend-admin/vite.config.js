import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // <base> gets set by nginx
  base: './',
  plugins: [
    react(),
    {
      name: 'admin-base-dev',
      apply: 'serve',
      transformIndexHtml: (html) => html.replace('/__ADMIN_PATH__/', '/'),
    },
  ],
  server: {
    port: 5174,
    proxy: { '/api': 'http://localhost:8080' },
  },
})
