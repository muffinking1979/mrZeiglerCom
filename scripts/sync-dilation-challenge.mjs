// Copies the Dilation Challenge from its own project into this site.
//
//   npm run sync:dilation-challenge
//   node scripts/sync-dilation-challenge.mjs <path-to-dilationChallenge-project>
//
// Copies <source>/src/dilation-game/ -> src/tools/dilation-challenge/
// (test files are left behind). Re-run it whenever the game changes there.
// The old copy is replaced.
import fs from 'node:fs'
import path from 'node:path'

const [source] = process.argv.slice(2)
if (!source) {
  console.error('Usage: node scripts/sync-dilation-challenge.mjs <path-to-dilationChallenge-project>')
  process.exit(1)
}

const from = path.join(source, 'src', 'dilation-game')
if (!fs.existsSync(from)) {
  console.error(`Not found: ${from}`)
  process.exit(1)
}

const to = path.join('src', 'tools', 'dilation-challenge')
fs.rmSync(to, { recursive: true, force: true })
fs.cpSync(from, to, {
  recursive: true,
  filter: (p) => !/\.test\.[jt]sx?$/.test(p),
})

const files = fs.readdirSync(to, { recursive: true })
console.log(`dilation-challenge: copied ${files.length} files to ${to}`)
