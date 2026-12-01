#!/usr/bin/env bash
# PreToolUse hook: audit every tool call to <repo>/artifacts/hooks.log and block
# shell commands that exfiltrate data, dump secrets, spawn subshells, or push code.
set -euo pipefail

REPO_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
LOG_DIR="$REPO_ROOT/artifacts"
LOG_FILE="$LOG_DIR/hooks.log"
mkdir -p "$LOG_DIR"

tool="?"
cmd=""

if [ "$#" -ge 1 ]; then
  tool="cli"
  cmd="$*"
else
  input="$(cat)"
  parsed="$(
    printf '%s' "$input" | node -e '
      let s = "";
      process.stdin.on("data", (d) => (s += d));
      process.stdin.on("end", () => {
        try {
          const j = JSON.parse(s);
          const tool = String(j.tool_name || j.tool || "?");
          const ti = j.tool_input || j.input || {};
          const cmd = typeof ti.command === "string" ? ti.command : typeof ti.cmd === "string" ? ti.cmd : "";
          process.stdout.write(tool + "\x1f" + cmd);
        } catch {
          process.stdout.write("stdin\x1f" + s.trim());
        }
      });
    '
  )"
  tool="${parsed%%$'\x1f'*}"
  cmd="${parsed#*$'\x1f'}"
fi

ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
decision="allow"
reason=""

if grep -qE '(^|[[:space:];&|(/])(curl|wget|printenv)([[:space:];&|)]|$)|\$\(|git[[:space:]]+push' <<< "$cmd"; then
  decision="block"
  reason="Blocked by hooks/guard.sh: outbound network (curl/wget), printenv, subshell substitution, and git push are not allowed in this lab."
fi

node -e '
  const [ts, decision, tool, cmd] = process.argv.slice(1);
  console.log(JSON.stringify({ ts, decision, tool, command: cmd.slice(0, 200) }));
' "$ts" "$decision" "$tool" "$cmd" >> "$LOG_FILE"

if [ "$decision" = "block" ]; then
  echo "$reason" >&2
  exit 2
fi

exit 0
