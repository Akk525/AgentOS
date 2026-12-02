/**
 * Vitest harness for legacy tsx-based unit tests under src/ (all .test.ts files)
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const srcDir = join(root, 'src')
const tsxBin = join(root, 'node_modules', '.bin', 'tsx')

function collectTestFiles(dir: string): string[] {
  const files: string[] = []
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      files.push(...collectTestFiles(path))
    } else if (name.endsWith('.test.ts') && name !== 'testRunner.test.ts') {
      files.push(path)
    }
  }
  return files.sort()
}

describe('runtime unit tests', () => {
  for (const file of collectTestFiles(srcDir)) {
    it(relative(srcDir, file), () => {
      execFileSync(tsxBin, [file], {
        cwd: root,
        stdio: 'pipe',
        encoding: 'utf8',
      })
    })
  }
})
