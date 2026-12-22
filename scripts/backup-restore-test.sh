#!/usr/bin/env bash
# Yedek/geri yükleme sınaması (Senaryo 10). Yalnızca yerel, geçici bir PostgreSQL kullanır;
# canlı veritabanına bağlanmaz. Tüm kayıtlar kurgusaldır.
#   1) Geçici veri klasöründe (mktemp -d) sunucu başlatır (varsayılan port 54330)
#   2) "kaynak" veritabanına stub + baseline + migrations uygular, kurgusal kayıt ekler
#   3) pg_dump -Fc ile yedek alır, AYRI "hedef" veritabanına pg_restore eder
#   4) Tablo satır sayıları, pg_policies sayısı ve fonksiyon sayısını karşılaştırır
#   5) Sunucuyu durdurur, geçici klasörü siler (KEEP=1 ile bırakılır)
# Çıkış kodu: 0 = tümü eşit, 1 = fark var ya da hata.
set -euo pipefail
cd "$(dirname "$0")/.."
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
PORT="${PGPORT:-54330}"
DATA="$(mktemp -d /tmp/br-testdb.XXXXXX)"
SOCK="$DATA/sock"
mkdir -p "$SOCK"
RUNAS=()
if [ "$(id -u)" = "0" ]; then
  id postgres >/dev/null 2>&1 || useradd -m postgres
  chown -R postgres "$DATA"; RUNAS=(runuser -u postgres --)
fi
"${RUNAS[@]}" "$PGBIN/initdb" -D "$DATA/pg" -U postgres --auth=trust -E UTF8 --locale=C.UTF-8 >/dev/null
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA/pg" -o "-p $PORT -k $SOCK -c listen_addresses=''" -l "$DATA/log.txt" -w start >/dev/null
cleanup() {
  "${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$DATA/pg" stop -m fast >/dev/null 2>&1 || true
  [ -z "${KEEP:-}" ] && rm -rf "$DATA"
}
trap cleanup EXIT
export PGHOST="$SOCK" PGPORT="$PORT" PGUSER=postgres
PSQL=("$PGBIN/psql" -X -q -v ON_ERROR_STOP=1)

"${PSQL[@]}" -d postgres -c "create database kaynak" -c "create database hedef"
for f in supabase/tests/local/00_supabase_stub.sql supabase/tests/local/01_baseline.sql supabase/migrations/*.sql; do
  "${PSQL[@]}" -d kaynak -f "$f" >/dev/null 2>>"$DATA/kurulum-uyarilari.txt" || { tail -5 "$DATA/kurulum-uyarilari.txt"; echo "Kurulum hatası: $f"; exit 1; }
done
echo "Şema kuruldu (kaynak)."

# Kurgusal kayıtlar: yönetici, koç, öğrenci, veli; veli daveti, koç ataması, paket, sipariş, ödeme.
"${PSQL[@]}" -d kaynak >/dev/null <<'SQL'
\set ON_ERROR_STOP 1
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
 ('a0000000-0000-4000-8000-000000000001', 'yonetici@ornek.test', now(), '{"role":"veli","full_name":"Kurgusal Yönetici"}'),
 ('a0000000-0000-4000-8000-000000000002', 'koc@ornek.test',      now(), '{"role":"veli","full_name":"Kurgusal Koç"}'),
 ('a0000000-0000-4000-8000-000000000003', 'ogrenci@ornek.test',  now(), '{"role":"ogrenci","full_name":"Kurgusal Öğrenci"}'),
 ('a0000000-0000-4000-8000-000000000004', 'veli@ornek.test',     now(), '{"role":"veli","full_name":"Kurgusal Veli"}');
insert into public.user_roles (user_id, role) values
 ('a0000000-0000-4000-8000-000000000001', 'admin'),
 ('a0000000-0000-4000-8000-000000000002', 'coach');

-- Yönetici oturumu (aal2) gibi işlemler
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true),
       set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);
select public.admin_create_guardian_invite('a0000000-0000-4000-8000-000000000003', 'veli@ornek.test') as token \gset
select public.admin_assign_coach('a0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000003');
select public.admin_set_sales(true) where exists (select 1 from pg_proc where proname = 'admin_set_sales'); -- satış anahtarı (918e303+) varsayılan kapalı
select public.admin_publish_package_version('yedek-test', 'Deneme paketi (yedek testi)', 'test', 100000, 4, 35, 'Test', 'Test koşulları') as version \gset
commit;

-- Veli daveti kabul eder ve sipariş açar
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000004', true),
       set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}', true);
select public.accept_guardian_invite(:'token');
select public.create_order(:'version', 'a0000000-0000-4000-8000-000000000003') as siparis \gset
commit;

-- Ödeme sağlayıcısı onayı (simülasyon)
begin;
set local role service_role;
select public.confirm_payment(:'siparis', 'simulasyon', 'SIM-yedek-1', 100000, 'TRY', 'simulation', true);
commit;
SQL
echo "Kurgusal kayıtlar eklendi."

DUMP="$DATA/kaynak.dump"
"$PGBIN/pg_dump" -Fc -d kaynak -f "$DUMP"
echo "Yedek alındı: $(stat -c %s "$DUMP") bayt"
"$PGBIN/pg_restore" --exit-on-error -d hedef "$DUMP"
echo "Geri yüklendi: hedef"

snapshot() {
  "${PSQL[@]}" -d "$1" -At <<'SQL'
select 'tablo:' || format('%I.%I', schemaname, relname) || '=' ||
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', schemaname, relname), false, true, '')))[1]::text
  from pg_stat_user_tables where schemaname in ('public','auth') order by 1;
select 'pg_policies=' || count(*) from pg_policies;
select 'rls_acik_tablo=' || count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where c.relkind = 'r' and c.relrowsecurity and n.nspname in ('public','auth');
select 'fonksiyon=' || count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public','auth');
select 'tetikleyici=' || count(*) from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
  where not t.tgisinternal and n.nspname in ('public','auth');
select 'fonksiyon_yetki=' || md5(string_agg(p.oid::regprocedure::text || coalesce(p.proacl::text,''), ',' order by p.oid::regprocedure::text))
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public','auth');
select 'tablo_yetki=' || md5(string_agg(format('%I.%I', n.nspname, c.relname) || coalesce(c.relacl::text,''), ',' order by n.nspname, c.relname))
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public','auth');
SQL
}
snapshot kaynak > "$DATA/kaynak.txt"
snapshot hedef > "$DATA/hedef.txt"
echo "--- kaynak ---"; cat "$DATA/kaynak.txt"
if diff -u "$DATA/kaynak.txt" "$DATA/hedef.txt"; then
  echo "SONUÇ: GEÇTİ — $(grep -c '^tablo:' "$DATA/kaynak.txt") tablo, satır sayıları, politika, fonksiyon, tetikleyici ve yetki özetleri aynı."
else
  echo "SONUÇ: KALDI — kaynak ve hedef farklı (yukarıdaki fark)."; exit 1
fi
