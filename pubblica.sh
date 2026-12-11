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
echo "🚀 Pubblico su Firebase…"
firebase deploy --project secret-santa-afterwork
echo ""
echo "✅ Fatto! Il sito è su https://secret-santa-afterwork.web.app"
