#!/usr/bin/env bash
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN_TARGET_DIR="${HOME}/.local/bin"
FORCE=0
UNINSTALL=0

for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    --uninstall) UNINSTALL=1 ;;
    -h|--help)
      echo "Usage: ./install.sh [--force] [--uninstall]"
      echo "  Links bin/vibe -> ~/.local/bin/vibe and skills/* -> global agent skill directories."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

chmod +x "${KIT_DIR}/bin/vibe"

# Collect global skill directories present on this machine (deduplicated via realpath)
declare -a SKILL_TARGETS=()
add_skill_target() {
  local dir="$1"
  local create_if_missing="${2:-0}"
  if [ "$create_if_missing" = "1" ]; then
    mkdir -p "$dir"
  fi
  [ -d "$dir" ] || return 0
  # Skip symlinked parent directories (e.g. ~/.claude/skills -> ~/.agents/skills)
  [ -L "$dir" ] && return 0
  local real_dir
  real_dir="$(cd "$dir" && pwd -P)"
  for existing in "${SKILL_TARGETS[@]:-}"; do
    [ "$existing" = "$real_dir" ] && return 0
  done
  SKILL_TARGETS+=("$real_dir")
}

# Primary universal skills directory (~/.agents/skills — used by Antigravity & symlinked by Claude Code)
add_skill_target "${HOME}/.agents/skills" 1
# Secondary tool-specific directories if installed separately
add_skill_target "${HOME}/.codex/skills" 0
add_skill_target "${HOME}/.claude/skills" 0
add_skill_target "${HOME}/.cursor/skills" 0

link_item() {
  local src="$1"
  local dest="$2"
  if [ -L "$dest" ]; then
    local cur
    cur="$(readlink "$dest")"
    if [ "$cur" = "$src" ]; then
      echo "  [OK]      $dest -> $src"
      return 0
    fi
    if [ "$FORCE" = "1" ]; then
      rm -f "$dest"
    else
      echo "  [SKIP]    $dest already links to $cur (use --force to replace)"
      return 0
    fi
  elif [ -e "$dest" ]; then
    if [ "$FORCE" = "1" ]; then
      rm -rf "$dest"
    else
      echo "  [SKIP]    $dest already exists and is not a symlink (use --force to replace)"
      return 0
    fi
  fi
  ln -s "$src" "$dest"
  echo "  [LINKED]  $dest -> $src"
}

unlink_if_owned() {
  local dest="$1"
  if [ -L "$dest" ]; then
    local cur
    cur="$(readlink "$dest")"
    case "$cur" in
      "${KIT_DIR}"/*)
        rm -f "$dest"
        echo "  [REMOVED] $dest"
        ;;
    esac
  fi
}

if [ "$UNINSTALL" = "1" ]; then
  echo "Uninstalling vibe-workflow-kit symlinks..."
  unlink_if_owned "${BIN_TARGET_DIR}/vibe"
  for target_dir in "${SKILL_TARGETS[@]}"; do
    for skill_dir in "${KIT_DIR}"/skills/*; do
      [ -d "$skill_dir" ] || continue
      unlink_if_owned "${target_dir}/$(basename "$skill_dir")"
    done
  done
  echo "Done."
  exit 0
fi

echo "Installing vibe-workflow-kit from: ${KIT_DIR}"
echo ""
echo "1. Global CLI:"
mkdir -p "${BIN_TARGET_DIR}"
link_item "${KIT_DIR}/bin/vibe" "${BIN_TARGET_DIR}/vibe"

echo ""
echo "2. Global Agent Skills:"
for target_dir in "${SKILL_TARGETS[@]}"; do
  echo "  Target: ${target_dir}"
  for skill_dir in "${KIT_DIR}"/skills/*; do
    [ -d "$skill_dir" ] || continue
    link_item "$skill_dir" "${target_dir}/$(basename "$skill_dir")"
  done
done

echo ""
case ":${PATH}:" in
  *":${BIN_TARGET_DIR}:"*)
    echo "Global CLI ready: $(command -v vibe || echo "${BIN_TARGET_DIR}/vibe")"
    ;;
  *)
    echo "NOTE: Add ${BIN_TARGET_DIR} to your PATH in ~/.zshrc:"
    echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
    ;;
esac
echo "Verify with: vibe --version && vibe packs"
