#!/usr/bin/env node
/**
 * install-plugin.ts
 *
 * Copies plugin files from the repository to ~/Apps/antigravity-dsh
 * and creates AGENTS.md describing the plugin and installation steps.
 */

import { existsSync, mkdirSync, cpSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { homedir } from 'node:os'

const root = resolve(import.meta.dirname, '..')
const targetDir = resolve(homedir(), 'Apps', 'antigravity-dsh')

console.log(`[antigravity-dsh] Preparing target directory: ${targetDir}`)
if (!existsSync(targetDir)) {
  mkdirSync(targetDir, { recursive: true })
}

// Define what to copy (packages, apps, scripts, config files)
const itemsToCopy = [
  'packages',
  'apps',
  'scripts',
  'package.json',
  'pnpm-workspace.yaml',
  'tsconfig.json',
]

for (const item of itemsToCopy) {
  const srcPath = resolve(root, item)
  const destPath = join(targetDir, item)
  if (existsSync(srcPath)) {
    console.log(`[antigravity-dsh] Copying ${item} -> ${destPath}`)
    cpSync(srcPath, destPath, { recursive: true, force: true })
  } else {
    console.warn(`[antigravity-dsh] Warning: Source item not found: ${item}`)
  }
}

// Write AGENTS.md
const agentsMdPath = join(targetDir, 'AGENTS.md')
const agentsMdContent = `# Antigravity DeepSeek Harness (antigravity-dsh) Plugin & Workspace

## Overview

\`antigravity-dsh\` is a robust, modular agentic harness and extension ecosystem built on top of **Cordis**, featuring support for rich multi-agent collaboration, advanced tool execution (PTC, terminal, browser-use, computer use), MCP integration, and responsive web/desktop client surfaces.

### Key Components
- **Core Runtime & Cordis Plugins**: Modular service architecture located in \`packages/\`.
- **Applications & CLI**: Management tools, Web UI, Desktop app, and CLI binaries under \`apps/\`.
- **Preset & Skills**: Agent behaviors, documentation skills, and tool definitions.

---

## Installation & Setup Instructions

Follow these steps to install, build, and run \`antigravity-dsh\` from \`~/Apps/antigravity-dsh\`:

### 1. Prerequisites
- **Node.js**: Version \`>=24.9.0\`
- **pnpm**: Version \`11.28.5\` (or compatible)

### 2. Install Dependencies
Navigate to the installation directory and install dependencies using \`pnpm\`:
\`\`\`bash
cd ~/Apps/antigravity-dsh
pnpm install
\`\`\`

### 3. Build the Workspace
Compile referenced projects and build libraries/applications:
\`\`\`bash
pnpm run build
\`\`\`

### 4. Running the Application / CLI
- **Start Web UI**:
  \`\`\`bash
  pnpm run start:web
  \`\`\`
- **Run CLI**:
  \`\`\`bash
  pnpm run dsh --help
  \`\`\`
- **Run Tests**:
  \`\`\`bash
  pnpm test
  \`\`\`

---
*Generated automatically by antigravity-dsh installation script.*
`

console.log(`[antigravity-dsh] Writing AGENTS.md to ${agentsMdPath}`)
writeFileSync(agentsMdPath, agentsMdContent, 'utf8')

console.log('[antigravity-dsh] Installation and setup complete successfully!')
