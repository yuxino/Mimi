# Sourced from the project root by local checks and the macOS dev launcher.
# Use the installer of this checkout, never a global pnpm availability test.
mimi_frontend_run() {
  if [[ -f node_modules/.modules.yaml ]]; then
    pnpm run "$@"
  elif [[ $# -gt 1 ]]; then
    local task="$1"
    shift
    npm run "$task" -- "$@"
  else
    npm run "$@"
  fi
}

mimi_frontend_exec() {
  if [[ -f node_modules/.modules.yaml ]]; then
    pnpm exec "$@"
  else
    npx --no-install "$@"
  fi
}
