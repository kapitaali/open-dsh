#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const targetRepo = '/home/theb/Apps/antigravity-dsh'

console.log(`Source root: ${rootDir}`)
console.log(`Target repo: ${targetRepo}`)

if (!fs.existsSync(targetRepo)) {
  console.error(`Error: Target repository directory ${targetRepo} does not exist.`)
  console.error('Please create it first (e.g. git clone or git init).')
  process.exit(1)
}

const itemsToSync = [
  'packages',
  'extensions',
  'scripts',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'README.md',
  'tsconfig.json',
]

function copyRecursive(src: string, dest: string) {
  const stats = fs.statSync(src)
  if (stats.isDirectory()) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true })
    }
    for (const child of fs.readdirSync(src)) {
      if (child === 'node_modules' || child === '.git' || child === 'dist') continue
      copyRecursive(path.join(src, child), path.join(dest, child))
    }
  } else {
    fs.copyFileSync(src, dest)
  }
}

for (const item of itemsToSync) {
  const srcPath = path.join(rootDir, item)
  const destPath = path.join(targetRepo, item)
  if (fs.existsSync(srcPath)) {
    console.log(`Copying ${item}...`)
    copyRecursive(srcPath, destPath)
  } else {
    console.log(`Skipping ${item} (not found)`)
  }
}

console.log('Sync complete successfully!')
