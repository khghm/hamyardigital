#!/bin/sh
# HAMYAR — container entrypoint for Railway (free plan: services sleep when idle).
# Bootstrap (schema push + seed) runs only on first boot or when prisma/schema.prisma changes,
# so wake-ups from sleep are fast. Set FORCE_BOOTSTRAP=1 to force it.
set -e

DB_FILE="${DATABASE_URL#file:}"
DB_FILE="${DB_FILE%%\?*}"
DATA_DIR="$(dirname "$DB_FILE")"
mkdir -p "$DATA_DIR" "${STORAGE_DIR:-$DATA_DIR/storage}"

SCHEMA_STAMP="$DATA_DIR/.schema-hash"
SEED_STAMP="$DATA_DIR/.seeded"
SCHEMA_HASH="$(sha256sum prisma/schema.prisma | awk '{print $1}')"

if [ "${FORCE_BOOTSTRAP:-0}" = "1" ] || [ ! -f "$DB_FILE" ] || [ ! -f "$SCHEMA_STAMP" ] || [ "$(cat "$SCHEMA_STAMP")" != "$SCHEMA_HASH" ]; then
  echo "[hamyar] applying database schema..."
  npx prisma db push --skip-generate
  echo "$SCHEMA_HASH" > "$SCHEMA_STAMP"
fi

if [ "${FORCE_BOOTSTRAP:-0}" = "1" ] || [ ! -f "$SEED_STAMP" ]; then
  echo "[hamyar] seeding content (first boot only)..."
  npx tsx prisma/seed.ts
  date -u +%FT%TZ > "$SEED_STAMP"
fi

echo "[hamyar] ensuring real admin account..."
npx tsx scripts/create-admin.ts

exec npm start
