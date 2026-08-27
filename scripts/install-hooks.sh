#!/usr/bin/env bash
#
# install-hooks.sh — copie les hooks git natifs du repo dans .git/hooks/.
#
# On préfère la copie (au lieu de core.hooksPath) : ça marche sur toutes les
# versions de git, y compris quand le repo est cloné dans un environnement où
# la config est déjà personnalisée.
#

set -euo pipefail

REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null || true)
if [ -z "$REPO_ROOT" ]; then
  echo "✖ install-hooks : ce script doit être lancé dans un repo git initialisé."
  echo "  → tape d'abord \`git init && git add . && git commit -m init\`."
  exit 1
fi

SRC="$REPO_ROOT/scripts/hooks"
DEST="$REPO_ROOT/.git/hooks"

mkdir -p "$DEST"

for hook in "$SRC"/*; do
  name=$(basename "$hook")
  cp "$hook" "$DEST/$name"
  chmod +x "$DEST/$name"
  echo "✔ hook installé : .git/hooks/$name"
done

echo ""
echo "Vérifie : \`ls -la .git/hooks | grep pre-commit\`"
echo "Test    : \`node scripts/check-secrets.mjs\` (doit dire \"rien de suspect\")."
