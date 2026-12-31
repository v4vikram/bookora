#!/usr/bin/env node
/**
 * Scaffold a new Ramayan character from the template.
 *
 *   npm run new-character <id> "<Display Name>"
 *   e.g. npm run new-character bharat "Bharat"
 *
 * Creates components/ramayan/characters/<id>.ts and registers it in
 * characters/index.ts, so /lab/<id> works straight away.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'components', 'ramayan', 'characters')

const [id, name] = process.argv.slice(2)
if (!id || !name) {
  console.error('Usage: npm run new-character <id> "<Display Name>"')
  process.exit(1)
}
// the id is a url slug and a TypeScript identifier: keep it simple
if (!/^[a-z][a-z0-9]*$/.test(id)) {
  console.error(`id "${id}" must be lowercase letters/digits and start with a letter (e.g. bharat, ravan2)`)
  process.exit(1)
}

const target = join(dir, `${id}.ts`)
if (existsSync(target)) {
  console.error(`${id}.ts already exists, nothing changed`)
  process.exit(1)
}

const template = readFileSync(join(dir, '_template.ts'), 'utf8')
const body = template
  .replace(/\/\*\*[\s\S]*?\*\/\n/, `/** ${name}: created from the template. Fill in the look below. */\n`)
  .replaceAll('__ID__', id)
  .replaceAll('__NAME__', name.replaceAll("'", "\\'"))
writeFileSync(target, body)

const indexPath = join(dir, 'index.ts')
let index = readFileSync(indexPath, 'utf8')
const IMPORTS = '// new-character:imports'
const ENTRIES = '  // new-character:entries'
if (!index.includes(IMPORTS) || !index.includes(ENTRIES)) {
  console.error('characters/index.ts is missing its new-character markers; add the import and entry by hand')
  process.exit(1)
}
index = index
  .replace(IMPORTS, `import { ${id} } from './${id}'\n${IMPORTS}`)
  .replace(ENTRIES, `  ${id},\n${ENTRIES}`)
writeFileSync(indexPath, index)

console.log(`Created components/ramayan/characters/${id}.ts`)
console.log(`Registered in characters/index.ts`)
console.log(`Open /lab/${id} (npm run dev) and edit the spec until the look is right.`)
