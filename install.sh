#!/usr/bin/env bash
set -euo pipefail

KIT_DIR="$(CDPATH= cd -- "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
BIN_TARGET_DIR="${HOME}/.local/bin"
FORCE=0
UNINSTALL=0
GLOBAL_SKILLS=0

for arg in "$@"; do
  case "$arg" in
    --force) FORCE=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --global-skills) GLOBAL_SKILLS=1 ;;
    -h|--help)
      echo "Usage: ./install.sh [--global-skills] [--force] [--uninstall]"
      echo "  Default: links ONLY bin/vibe -> ~/.local/bin/vibe (zero global skill pollution across unrelated projects)"
      echo "           and cleans up legacy vibe-workflow-kit global skill symlinks if present."
      echo "  Project skills are mounted per-project via \`vibe init\` or \`vibe skills link|copy\` into <project>/.agents/skills/."
      echo "  --global-skills  Opt-in to also symlink skills/* into global agent skill directories."
      echo "  --force          Replace existing conflicting links/files."
      echo "  --uninstall      Remove ~/.local/bin/vibe and any owned global skill symlinks."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

if [ "$UNINSTALL" = "1" ] && [ "$GLOBAL_SKILLS" = "1" ]; then
  echo "ERROR: --global-skills and --uninstall cannot be used together." >&2
  echo "  To remove legacy global skill symlinks while keeping ~/.local/bin/vibe, run: ./install.sh" >&2
  exit 1
fi

# Check Node.js runtime >= 18.1 and ensure executable bit only when installing
if [ "$UNINSTALL" = "0" ]; then
  chmod +x "${KIT_DIR}/bin/vibe"
  if ! command -v node >/dev/null 2>&1; then
    echo "WARNING: Node.js (>= 18.1) not found in PATH; vibe CLI requires Node.js >= 18.1." >&2
  else
    NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
    NODE_MINOR="$(node -p 'process.versions.node.split(".")[1]' 2>/dev/null || echo 0)"
    if [ "${NODE_MAJOR:-0}" -lt 18 ] || { [ "${NODE_MAJOR:-0}" -eq 18 ] && [ "${NODE_MINOR:-0}" -lt 1 ]; }; then
      echo "WARNING: Detected Node.js $(node -v 2>/dev/null || echo unknown); vibe CLI requires Node.js >= 18.1." >&2
    fi
  fi
fi

# Collect global skill directories present on this machine (deduplicated via pwd -P)
declare -a SKILL_TARGETS=()
add_skill_target() {
  local dir="$1"
  local create_if_missing="${2:-0}"
  if [ -L "$dir" ] && [ ! -e "$dir" ]; then
    echo "  [WARN]    Skipping broken symlink: $dir -> $(readlink "$dir")" >&2
    return 0
  fi
  if [ "$create_if_missing" = "1" ] && [ ! -e "$dir" ] && [ ! -L "$dir" ]; then
    mkdir -p "$dir"
  fi
  [ -d "$dir" ] || return 0
  local real_dir
  real_dir="$(CDPATH= cd -- "$dir" && pwd -P)"
  if [ "$real_dir" = "${KIT_DIR}/skills" ]; then
    echo "  [WARN]    Skipping target overlapping kit source: $dir" >&2
    return 0
  fi
  if [ "${#SKILL_TARGETS[@]}" -gt 0 ]; then
    for existing in "${SKILL_TARGETS[@]}"; do
      [ "$existing" = "$real_dir" ] && return 0
    done
  fi
  SKILL_TARGETS+=("$real_dir")
}

# Only create ~/.agents/skills when explicitly opting in to --global-skills
if [ "$UNINSTALL" = "0" ] && [ "$GLOBAL_SKILLS" = "1" ]; then
  add_skill_target "${HOME}/.agents/skills" 1
else
  add_skill_target "${HOME}/.agents/skills" 0
fi
add_skill_target "${HOME}/.codex/skills" 0
add_skill_target "${HOME}/.claude/skills" 0
add_skill_target "${HOME}/.cursor/skills" 0

link_item() {
  local src="$1"
  local dest="$2"
  if [ "$src" = "$dest" ]; then
    echo "  [OK]      $dest (source itself)"
    return 0
  fi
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
  local label="${2:-REMOVED}"
  if [ -L "$dest" ]; then
    local cur
    cur="$(readlink "$dest")"
    case "$cur" in
      "${KIT_DIR}"/*)
        rm -f "$dest"
        echo "  [${label}] $dest"
        ;;
      *vibe-workflow-kit/*)
        if [ "$FORCE" = "1" ]; then
          rm -f "$dest"
          echo "  [${label}] $dest (stale link -> $cur)"
        else
          echo "  [WARN]    $dest points to another/moved kit path ($cur); pass --force to remove" >&2
        fi
        ;;
    esac
  fi
}

if [ "$UNINSTALL" = "1" ]; then
  echo "Uninstalling vibe-workflow-kit symlinks..."
  unlink_if_owned "${BIN_TARGET_DIR}/vibe" "REMOVED"
  if [ "${#SKILL_TARGETS[@]}" -gt 0 ]; then
    for target_dir in "${SKILL_TARGETS[@]}"; do
      for skill_dir in "${KIT_DIR}"/skills/*; do
        [ -d "$skill_dir" ] || continue
        unlink_if_owned "${target_dir}/$(basename "$skill_dir")" "REMOVED"
      done
    done
  fi
  echo "Done."
  exit 0
fi

echo "Installing vibe-workflow-kit from: ${KIT_DIR}"
echo ""
echo "1. Global CLI:"
mkdir -p "${BIN_TARGET_DIR}"
link_item "${KIT_DIR}/bin/vibe" "${BIN_TARGET_DIR}/vibe"

echo ""
if [ "$GLOBAL_SKILLS" = "1" ]; then
  echo "2. Global Agent Skills (--global-skills opt-in):"
  if [ "${#SKILL_TARGETS[@]}" -gt 0 ]; then
    for target_dir in "${SKILL_TARGETS[@]}"; do
      echo "  Target: ${target_dir}"
      for skill_dir in "${KIT_DIR}"/skills/*; do
        [ -d "$skill_dir" ] || continue
        link_item "$skill_dir" "${target_dir}/$(basename "$skill_dir")"
      done
    done
  fi
else
  echo "2. Skills Scope: Project-Scoped (default — zero global skill pollution)"
  if [ "${#SKILL_TARGETS[@]}" -gt 0 ]; then
    for target_dir in "${SKILL_TARGETS[@]}"; do
      for skill_dir in "${KIT_DIR}"/skills/*; do
        [ -d "$skill_dir" ] || continue
        unlink_if_owned "${target_dir}/$(basename "$skill_dir")" "CLEANED"
      done
    done
  fi
  echo "  Mount skills only inside specific projects via: vibe init --auto  (or: vibe skills link|copy)"
fi

echo ""
case ":${PATH}:" in
  *":${BIN_TARGET_DIR}:"*)
    echo "Global CLI ready: $(command -v vibe || echo "${BIN_TARGET_DIR}/vibe")"
    ;;
  *)
    SHELL_RC="~/.profile"
    case "${SHELL:-}" in
      */zsh) SHELL_RC="~/.zshrc" ;;
      */bash) SHELL_RC="~/.bashrc" ;;
    esac
    echo "NOTE: Add ${BIN_TARGET_DIR} to your PATH in ${SHELL_RC}:"
    echo "  export PATH=\"\$HOME/.local/bin:\$PATH\""
    ;;
esac
echo "Verify with: vibe --version && vibe packs"
