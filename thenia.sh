#!/usr/bin/env bash
set -euo pipefail

# Run from anywhere: always operate on the repository containing this script.
ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

usage() {
  cat <<'EOF'
Usage: ./thenia.sh [--auto|--desktop|--web]

  --auto      Desktop when Rust is available, otherwise web preview (default)
  --desktop   Pull the latest changes and start the Tauri desktop app
  --web       Pull the latest changes and start the web preview
  -h, --help  Show this help without pulling or starting anything
EOF
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  usage
  exit 0
fi
if [[ $# -gt 1 ]]; then
  usage >&2
  exit 2
fi

MODE="${1:-auto}"
case "$MODE" in
  auto|--auto) MODE="auto" ;;
  --desktop) MODE="desktop" ;;
  --web) MODE="web" ;;
  *)
    printf 'Unknown option: %s\n\n' "$MODE" >&2
    usage >&2
    exit 2
    ;;
esac

if [[ -t 1 && -z "${NO_COLOR:-}" ]]; then
  PINK=$'\033[95m'; CYAN=$'\033[96m'; GREEN=$'\033[92m'
  YELLOW=$'\033[93m'; RED=$'\033[91m'; DIM=$'\033[2m'; RESET=$'\033[0m'
else
  PINK=""; CYAN=""; GREEN=""; YELLOW=""; RED=""; DIM=""; RESET=""
fi

info()    { printf '%b\n' "${CYAN}==>${RESET} $*"; }
success() { printf '%b\n' "${GREEN}✓${RESET} $*"; }
warn()    { printf '%b\n' "${YELLOW}!${RESET} $*"; }
die()     { printf '%b\n' "${RED}oh no:${RESET} $*" >&2; exit 1; }

printf '%s\n' "${PINK}      /\_/\\${RESET}"
printf '%s\n' "${PINK}     ( o.o )  ${CYAN}Thenia${RESET}"
printf '%s\n' "${PINK}      > ^ <   ${DIM}pull + install + browse${RESET}"

for command_name in git node npm; do
  command -v "$command_name" >/dev/null 2>&1 || \
    die "Missing '$command_name'. Install Git and Node.js (which includes npm), then try again."
done

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || \
  die "This script must live inside the Thenia Git repository."

CURRENT_BRANCH="$(git branch --show-current)"
[[ -n "$CURRENT_BRANCH" ]] || die "Detached HEAD: check out a branch before updating Thenia."

info "Pulling the latest changes for '$CURRENT_BRANCH' (without creating a merge commit)..."
if ! git pull --ff-only; then
  die "Pull failed. Check your connection, current branch, and any local changes, then try again."
fi
success "Code is up to date on '$CURRENT_BRANCH' at $(git rev-parse --short HEAD)."

INSTALL_STAMP="node_modules/.package-lock.json"
if [[ ! -f "$INSTALL_STAMP" || package.json -nt "$INSTALL_STAMP" || package-lock.json -nt "$INSTALL_STAMP" ]]; then
  info "Installing dependencies (first run or after a dependency update)..."
  if ! npm install; then
    die "Dependency installation failed. See the npm error above."
  fi
else
  success "Dependencies are already installed."
fi

if [[ "$MODE" == "auto" ]]; then
  if command -v cargo >/dev/null 2>&1 && command -v rustc >/dev/null 2>&1; then
    MODE="desktop"
  else
    warn "Rust wasn't found, so I'll start the web preview instead."
    warn "Install the Tauri prerequisites for the desktop app: https://v2.tauri.app/start/prerequisites/"
    MODE="web"
  fi
fi

if [[ "$MODE" == "desktop" ]]; then
  command -v cargo >/dev/null 2>&1 && command -v rustc >/dev/null 2>&1 || \
    die "Rust is required for desktop mode. Install Tauri's prerequisites or run './thenia.sh --web'."
  info "Starting the desktop app... The first build can take a little while."
  exec npm run tauri dev
fi

info "Starting the web preview at ${CYAN}http://localhost:1420${RESET}"
info "Press Ctrl+C when you're done browsing."
exec npm run dev
