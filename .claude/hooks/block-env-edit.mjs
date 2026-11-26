// PreToolUse hook: refuse any edit to .env files (templates like .env.example are allowed).
import { basename } from "node:path"

const input = JSON.parse(await new Response(process.stdin).text())
const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? ""
const name = basename(target.replaceAll("\\", "/"))
const isSecretEnv = (name === ".env" || name.startsWith(".env.")) && name !== ".env.example"

if (isSecretEnv) {
  console.error(`Blocked: ${name} holds real secrets and must be edited by the user, not the agent.`)
  process.exit(2)
}
