#!/usr/bin/env bash
# Yerel test veritabanını sıfırdan kurar ve yetki/ödeme testlerini çalıştırır.
# Canlı veritabanına bağlanmaz. Gerekenler: PostgreSQL 16+ sunucu dosyaları, Node.js.
# Kullanım: scripts/db-test.sh            (kur + test + kapat)
#           KEEP=1 scripts/db-test.sh     (test sonrası veritabanını açık bırak)
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
PORT="${PGPORT:-54329}"
DATA="$(mktemp -d /tmp/degeriz-testdb.XXXXXX)"
RUNAS=()
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  chown postgres "$DATA"; RUNAS=(runuser -u postgres --)
fi
"${RUNAS[@]}" "$PGBIN/initdb" -D "$DATA" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA" -o "-p $PORT -k /tmp -c max_connections=60" -l "$DATA/log.txt" start >/dev/null
stop() { "${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA" stop -m fast >/dev/null 2>&1 || true; }
[ -z "${KEEP:-}" ] && trap stop EXIT
export PGHOST=/tmp PGPORT="$PORT" PGUSER=postgres PGDATABASE=postgres
for f in supabase/tests/local/00_supabase_stub.sql supabase/tests/local/01_baseline.sql supabase/migrations/*.sql; do
  "$PGBIN/psql" -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null || { echo "Kurulum hatası: $f"; exit 1; }
done
echo "Test veritabanı hazır: $DATA (port $PORT)"
node --test --test-concurrency=1 tests/db/*.test.mjs
