#!/usr/bin/env bash
set -euo pipefail

CODEX_HOME="${CODEX_HOME:-$HOME/.codex}"
INSTALLER="$CODEX_HOME/skills/.system/skill-installer/scripts/install-skill-from-github.py"

require_file() {
  local path="$1"
  local label="$2"

  if [[ ! -e "$path" ]]; then
    echo "missing: $label ($path)" >&2
    return 1
  fi
}

install_curated_skill() {
  local name="$1"
  local dest="$CODEX_HOME/skills/$name"

  if [[ -d "$dest" ]]; then
    echo "ok: skill '$name' already installed"
    return 0
  fi

  echo "installing: curated skill '$name'"
  python3 "$INSTALLER" --repo openai/skills --path "skills/.curated/$name"
}

if [[ ! -f "$INSTALLER" ]]; then
  echo "missing: Codex skill installer at $INSTALLER" >&2
  exit 1
fi

# Installable curated skills used by this project workflow.
install_curated_skill "cloudflare-deploy"
install_curated_skill "playwright"

# Local/user skills expected by this repo workflow. These are not all curated
# skills, so the script verifies them instead of pretending it can install them.
require_file "$CODEX_HOME/skills/frontend-skill/SKILL.md" "frontend-skill"
require_file "$CODEX_HOME/skills/react-doctor/SKILL.md" "react-doctor"

# Plugin-provided Cloudflare skills. Enable the Cloudflare plugin in Codex if
# any of these checks fail.
require_file "$CODEX_HOME/plugins/cache/openai-curated/cloudflare/6807e4de/skills/cloudflare/SKILL.md" "cloudflare plugin skill"
require_file "$CODEX_HOME/plugins/cache/openai-curated/cloudflare/6807e4de/skills/wrangler/SKILL.md" "wrangler plugin skill"
require_file "$CODEX_HOME/plugins/cache/openai-curated/cloudflare/6807e4de/skills/workers-best-practices/SKILL.md" "workers-best-practices plugin skill"

echo "skills ready"
