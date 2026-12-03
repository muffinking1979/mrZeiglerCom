// Copies the Rotation / Reflection Challenge from its own project into this site.
//
//   npm run sync:rotation-reflection-challenge
//   node scripts/sync-rotation-reflection-challenge.mjs <path-to-RotationReflectionChallenge-project>
//
// Copies <source>/src/rotation-reflection-game/ -> src/tools/rotation-reflection-challenge/
// (test files are left behind). Re-run it whenever the game changes there.
// The old copy is replaced.
import fs from 'node:fs'
import path from 'node:path'

const [source] = process.argv.slice(2)
if (!source) {
  console.error('Usage: node scripts/sync-rotation-reflection-challenge.mjs <path-to-RotationReflectionChallenge-project>')
  process.exit(1)
}

const from = path.join(source, 'src', 'rotation-reflection-game')
if (!fs.existsSync(from)) {
  console.error(`Not found: ${from}`)
  process.exit(1)
}

const to = path.join('src', 'tools', 'rotation-reflection-challenge')
fs.rmSync(to, { recursive: true, force: true })
fs.cpSync(from, to, {
  recursive: true,
  filter: (p) => !/\.test\.[jt]sx?$/.test(p),
})

const files = fs.readdirSync(to, { recursive: true })
console.log(`rotation-reflection-challenge: copied ${files.length} files to ${to}`)
