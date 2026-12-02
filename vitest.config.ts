import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/testRunner.test.ts'],
    testTimeout: 60_000,
  },
})
