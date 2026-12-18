import { defineConfig } from '@playwright/test'

process.loadEnvFile(new URL('../.env', import.meta.url))

export default defineConfig({
  testDir: 'specs',
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:8080',
    ignoreHTTPSErrors: true,
  },
})
