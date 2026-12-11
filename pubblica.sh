#!/bin/bash
# 🚀 PUBBLICA IL SITO SU FIREBASE (https://secret-santa-afterwork.web.app)
# Scarica l'ultima versione da GitHub e la pubblica, insieme alle regole del database.
# Si usa dal Terminale del Mac con:
#   curl -sL https://raw.githubusercontent.com/damndanielj/babbo-natale-segreto/main/pubblica.sh | bash
set -e
CARTELLA="$(mktemp -d)"
cd "$CARTELLA"
echo "⬇️  Scarico l'ultima versione del sito…"
curl -sL -o sito.zip https://github.com/damndanielj/babbo-natale-segreto/archive/refs/heads/main.zip
unzip -q sito.zip
cd babbo-natale-segreto-main

# 1) Prima il sito
echo "🚀 Pubblico il sito…"
firebase deploy --only hosting --project secret-santa-afterwork

# 2) Poi le regole del database (se Firebase dà un errore, il sito è comunque già online)
echo "🔒 Pubblico le regole del database…"
if firebase deploy --only firestore:rules --project secret-santa-afterwork; then
  echo "✅ Regole pubblicate."
else
  echo ""
  echo "⚠️  Le regole non sono state pubblicate da qui (errore di Firebase)."
  echo "    Se erano cambiate, copiale da questo indirizzo e incollale in Firebase → Firestore → Regole → Pubblica:"
  echo "    https://raw.githubusercontent.com/damndanielj/babbo-natale-segreto/main/firestore.rules"
fi
echo ""
echo "✅ Fatto! Il sito è su https://secret-santa-afterwork.web.app"
