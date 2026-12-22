// Starts the Laravel API and the React site together. Ctrl+C stops both.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const php84 = join(
  process.env.LOCALAPPDATA ?? '',
  'Microsoft/WinGet/Packages/PHP.PHP.8.4_Microsoft.Winget.Source_8wekyb3d8bbwe/php.exe',
)
const php = existsSync(php84) ? php84 : 'php'
const vite = join(root, 'frontend/node_modules/vite/bin/vite.js')

const stopWith = (message) => {
  console.error(message)
  process.exit(1)
}
if (spawnSync(php, ['-r', 'exit(PHP_VERSION_ID >= 80400 ? 0 : 1);']).status !== 0) {
  stopWith('PHP 8.4 was not found. See README.md.')
}
if (!existsSync(join(root, 'backend/vendor'))) stopWith('Run "composer install" in backend first.')
if (!existsSync(vite)) stopWith('Run "npm install" in frontend first.')

const start = (command, args, folder) =>
  spawn(command, args, { cwd: join(root, folder), stdio: 'inherit' })
const programs = [
  start(php, ['artisan', 'serve', '--port=8000', '--tries=0'], 'backend'),
  start(process.execPath, [vite], 'frontend'),
]

let stopping = false
const stop = (code) => {
  if (stopping) return
  stopping = true
  for (const { pid, exitCode } of programs) {
    if (!pid || exitCode !== null) continue
    // Also stops what the program started itself.
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/t', '/f'])
    else process.kill(pid)
  }
  process.exit(code)
}

// One without the other is not useful, so they stop together.
for (const program of programs) {
  program.on('error', (error) => {
    console.error(error.message)
    stop(1)
  })
  program.on('exit', (code) => stop(code ?? 0))
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(signal, () => stop(0))

console.log('Store: http://localhost:5173   Admin: http://localhost:5173/admin   Stop: Ctrl+C\n')
