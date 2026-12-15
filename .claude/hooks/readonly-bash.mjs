// PreToolUse hook for read-only subagents: allow only whitelisted shell commands.
// Usage: node readonly-bash.mjs <reviewer|ui-check>
const profile = process.argv[2]
const input = JSON.parse(await new Response(process.stdin).text())
const command = (input.tool_input?.command ?? "").trim()

const READ_ONLY = [
  /^git (diff|log|show|status|branch|blame|ls-files|rev-parse|merge-base|cat-file)\b/,
  /^(grep|rg|ls|cat|head|tail|wc|find|file|stat|pwd|echo)\b/,
]
const APP_CONTROL = [/^npm run dev\b/, /^curl\b/, /^sleep \d+$/]
const allowed = profile === "ui-check" ? [...READ_ONLY, ...APP_CONTROL] : READ_ONLY

const hasUnsafeSyntax = /[;&|`><]|\$\(/.test(command.replace(/^npm run dev\b.*/, ""))
const mutatingFlag = /\bfind\b.*(-delete|-exec|-fprint)/.test(command)
const ok = allowed.some((pattern) => pattern.test(command)) && !hasUnsafeSyntax && !mutatingFlag

if (!ok) {
  console.error(`Blocked for the ${profile} agent (read-only): ${command.slice(0, 120)}`)
  process.exit(2)
}
