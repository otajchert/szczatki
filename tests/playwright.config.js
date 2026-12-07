import { defineConfig } from '@playwright/test'

// same ADMIN_PATH as the running stack
process.loadEnvFile(new URL('../.env', import.meta.url))

export default defineConfig({
  testDir: 'specs',
  reporter: 'list',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:8080',
    // self-signed cert in https mode
    ignoreHTTPSErrors: true,
  },
})
