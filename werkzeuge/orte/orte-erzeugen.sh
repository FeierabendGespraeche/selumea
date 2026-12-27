#!/bin/sh
# Erzeugt ../../docs/app/orte.csv neu. Braucht Node, npm, curl und unzip.
set -e
cd "$(dirname "$0")"
npm install --no-save all-the-cities pbf@3
for c in at de; do
  C=$(echo $c | tr a-z A-Z)
  curl -fsSL -o $c.zip https://raw.githubusercontent.com/zauberware/postal-codes-json-xml-csv/master/data/$C.zip
  mkdir -p z$c && unzip -oq $c.zip -d z$c
done
node 1-staedte.cjs all-the-cities
node 2-ortsliste.cjs
