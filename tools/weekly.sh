#!/bin/bash
# Mise a jour hebdomadaire du catalogue : regenere, puis pousse seulement si les fichiers ont change.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="/root/.nvm/versions/node/v24.22.1/bin:$PATH"
node tools/update-catalogue.mjs
git add app/catalogue
if git diff --cached --quiet; then echo "catalogue inchange"; exit 0; fi
git commit -q -m "Catalogue du $(date +%F)"
git push -q origin main
echo "catalogue pousse"
