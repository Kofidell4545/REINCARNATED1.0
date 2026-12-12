#!/usr/bin/env bash
# Copies the shop's catalogue and content from the local database into production (run once, after
# the first deploy has created the tables). Orders, customers and accounts are NOT copied.
# Usage: scripts/copy-catalog-to-production.sh "<production DATABASE_URL_UNPOOLED>"
set -euo pipefail
TARGET="${1:?Pass the production database URL (Neon DATABASE_URL_UNPOOLED)}"
SOURCE="${SOURCE_DATABASE_URL:-postgres://$(whoami)@localhost:5432/reincarnated}"
TABLES=(category collection product product_image product_variant product_collection promotion discount_code hero_slide store_settings)

echo "Checking production is empty…"
existing=$(psql "$TARGET" -tAc "select count(*) from product")
if [ "$existing" != "0" ]; then echo "Production already has $existing products: stopping so nothing is duplicated."; exit 1; fi

args=(); for t in "${TABLES[@]}"; do args+=(--table="public.\"$t\""); done
pg_dump "$SOURCE" --data-only --no-owner --no-privileges --column-inserts "${args[@]}" > /tmp/reincarnated-catalog.sql
psql "$TARGET" -v ON_ERROR_STOP=1 --single-transaction -q -f /tmp/reincarnated-catalog.sql
rm -f /tmp/reincarnated-catalog.sql
for t in "${TABLES[@]}"; do printf "%-20s %s\n" "$t" "$(psql "$TARGET" -tAc "select count(*) from \"$t\"")"; done
echo "✓ Catalogue copied."
