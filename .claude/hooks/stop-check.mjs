// Stop hook: run npm run check:quick once per turn and send a failure back to the agent.
// Blocks at most once: when stop_hook_active is set, the agent is already retrying, so let it stop.
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const repoRoot = fileURLToPath(new URL("../..", import.meta.url))
const input = JSON.parse(await new Response(process.stdin).text())
if (input.stop_hook_active) process.exit(0)

const result = spawnSync("npm run check:quick", {
  shell: true,
  encoding: "utf8",
  cwd: repoRoot,
  maxBuffer: 64 * 1024 * 1024,
})
if (result.status === 0) process.exit(0)

const output = result.error ? String(result.error) : `${result.stdout}\n${result.stderr}`
const reason = `npm run check:quick failed (exit ${result.status}). Fix the problems:\n\n${output.trim().slice(-6000)}`
console.log(JSON.stringify({ decision: "block", reason }))
