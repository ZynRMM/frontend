// Starts Vitest from the path as the file system spells it. On Windows a shell opened on `d:\` instead of
// `D:\` makes Vitest load itself twice, once per spelling of the drive, and every suite then fails with
// "Cannot read properties of undefined (reading 'config')". Arguments pass through: `npm test -- time`.
import { realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = realpathSync.native(process.cwd())
process.chdir(root)
await import(pathToFileURL(join(root, 'node_modules/vitest/vitest.mjs')).href)
