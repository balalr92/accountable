// The one command: installs what is missing, then starts the backend and the frontend.
// Uses only Node built-ins until the install is done.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const apiPort = process.env.ACCOUNTABLE_API_PORT ?? '8000'

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: true })
  if (result.status !== 0) {
    console.error(`"${command} ${args.join(' ')}" failed. Check that Node and uv are installed (see docs/STATUS.md).`)
    process.exit(result.status ?? 1)
  }
}

if (!existsSync(join(root, 'node_modules'))) run('npm', ['install'])
run('uv', ['sync'])

const concurrentlyBin = join(root, 'node_modules', 'concurrently', 'dist', 'bin', 'index.js')
const servers = spawn(
  process.execPath,
  [
    concurrentlyBin,
    '--kill-others',
    '--names', 'api,web',
    '--prefix-colors', 'green,cyan',
    `uv run uvicorn accountable.main:app --host 127.0.0.1 --port ${apiPort}`,
    'npm run dev --workspace frontend',
  ],
  { cwd: root, stdio: 'inherit' },
)
servers.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => servers.kill(signal))
