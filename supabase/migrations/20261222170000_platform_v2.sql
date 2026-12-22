-- ============================================================================
-- Değerİz platform v2: roller, veli doğrulama ve davet, koç ataması,
-- paket sürümleri, sipariş, seans hakları, seanslar, görevler ve notlar.
--
-- İlke: erişim varsayılan olarak kapalıdır. Her okuma ve yazma, veritabanında
-- o anki ilişkiye (aktif veli bağlantısı, aktif koç ataması) göre denetlenir.
-- Bu nedenle bir bağlantı ya da atama kaldırıldığında, açık oturumlar dahil
-- bir sonraki istekten itibaren erişim kesilir.
--
-- DURUM: Yalnızca yerel test veritabanında denendi. Canlıya uygulanmadı.
-- ============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- 0. Ayarlar ve denetim kaydı
-- ---------------------------------------------------------------------------
create table public.app_config (
  id boolean primary key default true check (id),
  payment_env text not null default 'simulation' check (payment_env in ('simulation', 'sandbox', 'live')),
  cancel_free_hours int not null default 24 check (cancel_free_hours between 0 and 168),
  invite_ttl_hours int not null default 72 check (invite_ttl_hours between 1 and 336),
  updated_at timestamptz not null default now()
);
insert into public.app_config default values;
alter table public.app_config enable row level security;

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  acting_as text,
  action text not null,
  entity text not null,
  entity_id uuid,
  meta jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
alter table public.audit_log enable row level security;

create function public.audit(p_action text, p_entity text, p_id uuid, p_as text, p_meta jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = public, pg_temp as $$
  insert into public.audit_log (actor, acting_as, action, entity, entity_id, meta)
  values (auth.uid(), p_as, p_action, p_entity, p_id, coalesce(p_meta, '{}'::jsonb));
$$;
revoke all on function public.audit(text, text, uuid, text, jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Roller (bir kişi hem yönetici hem koç olabilir)
-- ---------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin', 'coach')),
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;

create function public.has_role(p_role text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = p_role)
$$;

-- Eski yönetim paneli "yonetim" rolüyle çalışmaya devam eder; yeni yönetici rolü de kabul edilir.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select role = 'yonetim' from public.profiles where id = auth.uid()), false)
      or public.has_role('admin')
$$;

-- Öğrencinin doğum tarihi (bilinmiyorsa reşit değil kabul edilir; kendi adına satın alamaz).
alter table public.profiles add column if not exists birth_date date;

create function public.is_adult(p_student uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select birth_date <= (current_date - interval '18 years')::date from public.profiles where id = p_student), false)
$$;

-- ---------------------------------------------------------------------------
-- 2. Veli bağlantısı: işletme doğrular, veli tek kullanımlık davetle bağlanır
-- ---------------------------------------------------------------------------
create table public.guardian_links (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  guardian_id uuid references public.profiles(id) on delete cascade,
  invite_email text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  can_purchase boolean not null default true,
  can_view_calendar boolean not null default true,
  adult_consent_at timestamptz,
  verified_by uuid not null references public.profiles(id),
  verified_at timestamptz not null default now(),
  verification_note text check (char_length(verification_note) <= 300),
  activated_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id)
);
create unique index guardian_links_one_active on public.guardian_links (student_id, guardian_id) where status = 'active';
alter table public.guardian_links enable row level security;

create table public.guardian_invites (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.guardian_links(id) on delete cascade,
  token_hash text not null unique,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.profiles(id),
  revoked_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.guardian_invites enable row level security;

-- Veli erişimi: aktif bağlantı ve (öğrenci reşitse) öğrencinin açık onayı.
create function public.is_active_guardian(p_student uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.guardian_links l
     where l.student_id = p_student and l.guardian_id = auth.uid() and l.status = 'active'
       and (not public.is_adult(p_student) or l.adult_consent_at is not null))
$$;
create function public.guardian_can(p_student uuid, p_what text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.guardian_links l
     where l.student_id = p_student and l.guardian_id = auth.uid() and l.status = 'active'
       and (not public.is_adult(p_student) or l.adult_consent_at is not null)
       and case p_what when 'purchase' then l.can_purchase when 'calendar' then l.can_view_calendar else false end)
$$;

-- Eski "veli" kontrolü de yeni bağlantıyı tanır; eski otomatik eşleşme kapatılır (aşağıda).
create or replace function public.is_parent_of(student uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_active_guardian(student)
$$;

-- Yönetici: veliyi doğruladığını kaydeder ve davet oluşturur. Ham anahtar yalnızca bir kez döner.
create function public.admin_create_guardian_invite(p_student uuid, p_email text, p_note text default null)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare v_link uuid; v_token text; v_ttl int;
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = p_student and role = 'ogrenci') then
    raise exception 'ogrenci_bulunamadi'; end if;
  if coalesce(trim(p_email), '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'eposta_gecersiz'; end if;
  select invite_ttl_hours into v_ttl from public.app_config;
  insert into public.guardian_links (student_id, invite_email, verified_by, verification_note)
  values (p_student, lower(trim(p_email)), auth.uid(), left(p_note, 300)) returning id into v_link;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.guardian_invites (link_id, token_hash, email, expires_at, created_by)
  values (v_link, encode(extensions.digest(v_token, 'sha256'), 'hex'), lower(trim(p_email)), now() + make_interval(hours => v_ttl), auth.uid());
  perform public.audit('veli_dogrulandi_davet_olusturuldu', 'guardian_link', v_link, 'admin', jsonb_build_object('student', p_student));
  return v_token;
end $$;

-- Veli: daveti kabul eder. Bütün başarısızlıklar aynı genel hatayı verir (bilgi sızdırmamak için).
create function public.accept_guardian_invite(p_token text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare inv public.guardian_invites; lnk public.guardian_links; me_email text; me_confirmed timestamptz; me_role text;
begin
  if auth.uid() is null then raise exception 'davet_gecersiz'; end if;
  select * into inv from public.guardian_invites
   where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') for update;
  if inv.id is null or inv.used_at is not null or inv.revoked_at is not null or inv.expires_at <= now() then
    raise exception 'davet_gecersiz'; end if;
  select * into lnk from public.guardian_links where id = inv.link_id for update;
  select email, email_confirmed_at into me_email, me_confirmed from auth.users where id = auth.uid();
  select role into me_role from public.profiles where id = auth.uid();
  if lnk.status <> 'pending' or me_confirmed is null or lower(me_email) <> inv.email
     or me_role <> 'veli' or auth.uid() = lnk.student_id then
    raise exception 'davet_gecersiz'; end if;
  update public.guardian_links set guardian_id = auth.uid(), status = 'active', activated_at = now() where id = lnk.id;
  update public.guardian_invites set used_at = now(), used_by = auth.uid() where id = inv.id;
  perform public.audit('veli_baglantisi_aktif', 'guardian_link', lnk.id, 'veli', '{}'::jsonb);
  return lnk.id;
end $$;

create function public.admin_revoke_guardian_link(p_link uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.guardian_links set status = 'revoked', revoked_at = now(), revoked_by = auth.uid() where id = p_link and status <> 'revoked';
  update public.guardian_invites set revoked_at = now() where link_id = p_link and used_at is null and revoked_at is null;
  perform public.audit('veli_baglantisi_kaldirildi', 'guardian_link', p_link, 'admin', '{}'::jsonb);
end $$;

-- Reşit öğrenci, velisinin erişimine kendisi onay verir (ya da vermez).
create function public.student_set_guardian_consent(p_link uuid, p_allow boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.guardian_links set adult_consent_at = case when p_allow then now() else null end
   where id = p_link and student_id = auth.uid() and status = 'active';
  if not found then raise exception 'yetki_yok' using errcode = '42501'; end if;
  perform public.audit(case when p_allow then 'resit_ogrenci_onay_verdi' else 'resit_ogrenci_onayi_geri_aldi' end, 'guardian_link', p_link, 'ogrenci', '{}'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- 3. Koç ataması
-- ---------------------------------------------------------------------------
create table public.coach_assignments (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.profiles(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  active boolean not null default true,
  assigned_by uuid not null references public.profiles(id),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index coach_assignments_one_active on public.coach_assignments (coach_id, student_id) where active;
alter table public.coach_assignments enable row level security;

create function public.is_assigned_coach(p_student uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.has_role('coach') and exists (
    select 1 from public.coach_assignments a where a.student_id = p_student and a.coach_id = auth.uid() and a.active)
$$;

create function public.admin_assign_coach(p_coach uuid, p_student uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid;
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if not exists (select 1 from public.user_roles where user_id = p_coach and role = 'coach') then raise exception 'koc_degil'; end if;
  if not exists (select 1 from public.profiles where id = p_student and role = 'ogrenci') then raise exception 'ogrenci_bulunamadi'; end if;
  insert into public.coach_assignments (coach_id, student_id, assigned_by) values (p_coach, p_student, auth.uid()) returning id into v;
  perform public.audit('koc_atandi', 'coach_assignment', v, 'admin', jsonb_build_object('coach', p_coach, 'student', p_student));
  return v;
end $$;

create function public.admin_end_assignment(p_assignment uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.coach_assignments set active = false, ended_at = now() where id = p_assignment and active;
  perform public.audit('koc_atamasi_bitti', 'coach_assignment', p_assignment, 'admin', '{}'::jsonb);
end $$;

create function public.admin_grant_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  insert into public.user_roles (user_id, role, granted_by) values (p_user, p_role, auth.uid()) on conflict do nothing;
  perform public.audit('rol_verildi', 'user', p_user, 'admin', jsonb_build_object('role', p_role));
end $$;
create function public.admin_revoke_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if p_role = 'admin' and p_user = auth.uid() then raise exception 'kendi_yoneticiligini_kaldiramaz'; end if;
  delete from public.user_roles where user_id = p_user and role = p_role;
  perform public.audit('rol_kaldirildi', 'user', p_user, 'admin', jsonb_build_object('role', p_role));
end $$;

-- İlk yönetici: yalnızca sunucu anahtarıyla (service_role) ve hiç yönetici yokken.
create function public.bootstrap_first_admin(p_email text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid;
begin
  if exists (select 1 from public.user_roles where role = 'admin') then raise exception 'yonetici_zaten_var'; end if;
  select p.id into v from public.profiles p join auth.users u on u.id = p.id
   where lower(p.email) = lower(trim(p_email)) and u.email_confirmed_at is not null;
  if v is null then raise exception 'dogrulanmis_hesap_bulunamadi'; end if;
  insert into public.user_roles (user_id, role) values (v, 'admin'), (v, 'coach');
  insert into public.audit_log (actor, acting_as, action, entity, entity_id) values (null, 'sistem', 'ilk_yonetici', 'user', v);
  return v;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Paketler ve sürümleri (eski satın almalar sonraki değişikliklerden etkilenmez)
-- ---------------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9-]{2,40}$'),
  title text not null,
  kind text not null check (kind in ('ogrenci', 'davranis', 'test')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.package_versions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.packages(id) on delete restrict,
  version int not null,
  price_kurus int not null check (price_kurus > 0),
  currency text not null default 'TRY' check (currency = 'TRY'),
  session_count int not null check (session_count between 1 and 200),
  validity_days int not null check (validity_days between 1 and 730),
  summary text not null default '',
  terms text not null default '',
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (package_id, version)
);
create unique index package_versions_one_active on public.package_versions (package_id) where active;
alter table public.packages enable row level security;
alter table public.package_versions enable row level security;

create function public.admin_publish_package_version(p_key text, p_title text, p_kind text, p_price_kurus int,
  p_sessions int, p_validity_days int, p_summary text, p_terms text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_pkg uuid; v_ver int; v_id uuid;
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  insert into public.packages (key, title, kind) values (p_key, p_title, p_kind)
  on conflict (key) do update set title = excluded.title returning id into v_pkg;
  select coalesce(max(version), 0) + 1 into v_ver from public.package_versions where package_id = v_pkg;
  update public.package_versions set active = false where package_id = v_pkg and active;
  insert into public.package_versions (package_id, version, price_kurus, session_count, validity_days, summary, terms, created_by)
  values (v_pkg, v_ver, p_price_kurus, p_sessions, p_validity_days, coalesce(p_summary, ''), coalesce(p_terms, ''), auth.uid())
  returning id into v_id;
  perform public.audit('paket_surumu_yayinlandi', 'package_version', v_id, 'admin', jsonb_build_object('key', p_key, 'version', v_ver, 'price_kurus', p_price_kurus));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Sipariş (sunucuda oluşturulur, fiyat tarayıcıdan alınmaz)
-- ---------------------------------------------------------------------------
alter table public.orders
  add column if not exists student_id uuid references public.profiles(id),
  add column if not exists package_version_id uuid references public.package_versions(id),
  add column if not exists amount_kurus int,
  add column if not exists currency text,
  add column if not exists credits int,
  add column if not exists validity_days int,
  add column if not exists env text,
  add column if not exists buyer_relation text check (buyer_relation in ('veli', 'kendisi')),
  add column if not exists provider text,
  add column if not exists failure_code text;
create unique index if not exists orders_provider_payment_unique on public.orders (provider, payment_id) where payment_id is not null;

-- Eski "yönetim sipariş ekler/günceller" kuralları kalkar; siparişler yalnızca fonksiyonlarla değişir.
drop policy if exists "siparis yonetim ekle" on public.orders;
drop policy if exists "siparis yonetim guncelle" on public.orders;
revoke insert, update, delete on public.orders from authenticated, anon;
drop policy if exists "siparis oku" on public.orders;
create policy "siparis oku" on public.orders for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin') or public.is_admin());

create function public.create_order(p_version uuid, p_student uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v public.package_versions; pk public.packages; rel text; v_env text; v_id uuid;
begin
  if auth.uid() is null then raise exception 'giris_gerekli'; end if;
  select * into v from public.package_versions where id = p_version and active;
  select * into pk from public.packages where id = v.package_id and active;
  if v.id is null or pk.id is null then raise exception 'paket_bulunamadi'; end if;
  if public.guardian_can(p_student, 'purchase') then rel := 'veli';
  elsif auth.uid() = p_student and public.is_adult(p_student) then rel := 'kendisi';
  else raise exception 'yetki_yok' using errcode = '42501'; end if;
  -- Aynı alıcı, öğrenci ve paket için 30 dakika içinde bekleyen sipariş varsa onu döndür (çift ödeme önlemi).
  select id into v_id from public.orders
   where user_id = auth.uid() and student_id = p_student and package_version_id = p_version
     and status = 'bekliyor' and created_at > now() - interval '30 minutes'
   order by created_at desc limit 1;
  if v_id is not null then return v_id; end if;
  select payment_env into v_env from public.app_config;
  insert into public.orders (user_id, student_id, package_version_id, product_key, product_title, amount, amount_kurus,
                             currency, credits, validity_days, env, buyer_relation, provider)
  values (auth.uid(), p_student, p_version, pk.key, pk.title, v.price_kurus / 100.0, v.price_kurus,
          v.currency, v.session_count, v.validity_days, v_env, rel, case v_env when 'simulation' then 'simulasyon' else 'iyzico' end)
  returning id into v_id;
  perform public.audit('siparis_olusturuldu', 'order', v_id, rel, jsonb_build_object('student', p_student, 'version', p_version, 'env', v_env));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Haklar ve hak hareketleri
-- ---------------------------------------------------------------------------
create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id),
  student_id uuid not null references public.profiles(id) on delete cascade,
  total int not null check (total > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create table public.credit_ledger (
  id bigint generated always as identity primary key,
  entitlement_id uuid not null references public.entitlements(id),
  student_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid,
  delta int not null check (delta <> 0),
  reason text not null check (reason in ('kazanim', 'rezervasyon', 'iade_hakki', 'telafi', 'duzeltme', 'iade_para')),
  actor uuid,
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create unique index credit_ledger_once_per_session on public.credit_ledger (session_id, reason) where session_id is not null;
create unique index credit_ledger_one_grant on public.credit_ledger (entitlement_id) where reason = 'kazanim';
alter table public.entitlements enable row level security;
alter table public.credit_ledger enable row level security;

create function public.entitlement_remaining(p_ent uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(sum(delta), 0)::int from public.credit_ledger where entitlement_id = p_ent
$$;

-- Ödeme onayı: YALNIZCA sunucu (service_role) çağırır, ödeme sağlayıcısından teyit aldıktan sonra.
create function public.confirm_payment(p_order uuid, p_provider text, p_payment_id text, p_paid_kurus int,
  p_currency text, p_env text, p_success boolean) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.orders; v_cfg text; v_ent uuid;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then return 'siparis_yok'; end if;
  if o.status = 'odendi' then return 'zaten_odendi'; end if;
  if o.status <> 'bekliyor' then return 'siparis_kapali'; end if;
  select payment_env into v_cfg from public.app_config;
  if not p_success then
    update public.orders set status = 'basarisiz', failure_code = 'saglayici_basarisiz' where id = o.id;
    insert into public.audit_log (acting_as, action, entity, entity_id) values ('sistem', 'odeme_basarisiz', 'order', o.id);
    return 'basarisiz';
  end if;
  if o.env is distinct from p_env or p_env is distinct from v_cfg or o.provider is distinct from p_provider then
    update public.orders set failure_code = 'ortam_uyusmuyor' where id = o.id;
    return 'ortam_uyusmuyor';
  end if;
  if p_currency is distinct from o.currency or p_paid_kurus is distinct from o.amount_kurus then
    update public.orders set failure_code = 'tutar_uyusmuyor' where id = o.id;
    insert into public.audit_log (acting_as, action, entity, entity_id) values ('sistem', 'odeme_tutar_uyusmuyor', 'order', o.id);
    return 'tutar_uyusmuyor';
  end if;
  if coalesce(p_payment_id, '') = '' then return 'odeme_no_yok'; end if;
  update public.orders set status = 'odendi', payment_id = p_payment_id, paid_at = now(), failure_code = null where id = o.id;
  insert into public.entitlements (order_id, student_id, total, expires_at)
  values (o.id, o.student_id, o.credits, now() + make_interval(days => o.validity_days)) returning id into v_ent;
  insert into public.credit_ledger (entitlement_id, student_id, delta, reason) values (v_ent, o.student_id, o.credits, 'kazanim');
  insert into public.audit_log (acting_as, action, entity, entity_id, meta)
  values ('sistem', 'odeme_dogrulandi_hak_tanimlandi', 'order', o.id, jsonb_build_object('credits', o.credits));
  return 'odendi';
end $$;

-- ---------------------------------------------------------------------------
-- 7. Seanslar
-- ---------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id),
  entitlement_id uuid not null references public.entitlements(id),
  kind text not null default 'ogrenci' check (kind in ('ogrenci', 'veli', 'ortak')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'planlandi' check (status in ('planlandi', 'tamamlandi', 'iptal', 'gelmedi')),
  created_by uuid references public.profiles(id),
  completed_at timestamptz,
  cancelled_at timestamptz,
  check (ends_at > starts_at),
  constraint sessions_coach_no_overlap exclude using gist (coach_id with =, tstzrange(starts_at, ends_at) with &&) where (status in ('planlandi', 'tamamlandi')),
  constraint sessions_student_no_overlap exclude using gist (student_id with =, tstzrange(starts_at, ends_at) with &&) where (status in ('planlandi', 'tamamlandi'))
);
-- Görüşme bağlantısı ayrı tabloda: yalnızca öğrenci ve koç görür (veli görmez).
create table public.session_links (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  meeting_url text not null check (meeting_url ~ '^https://[^\s]+$' and char_length(meeting_url) <= 500)
);
alter table public.sessions enable row level security;
alter table public.session_links enable row level security;

create function public.schedule_session(p_student uuid, p_starts timestamptz, p_minutes int, p_kind text, p_url text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare e record; v_ent uuid; v_id uuid;
begin
  if not public.is_assigned_coach(p_student) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if p_starts <= now() then raise exception 'gecmis_zaman'; end if;
  if p_minutes not between 15 and 180 then raise exception 'sure_gecersiz'; end if;
  -- Öğrencinin geçerli haklarını kilitle (eşzamanlı rezervasyonlar sırayla işlenir).
  for e in select id from public.entitlements where student_id = p_student and expires_at > p_starts
           order by expires_at, created_at for update loop
    if public.entitlement_remaining(e.id) > 0 then v_ent := e.id; exit; end if;
  end loop;
  if v_ent is null then raise exception 'hak_yok'; end if;
  insert into public.sessions (student_id, coach_id, entitlement_id, kind, starts_at, ends_at, created_by)
  values (p_student, auth.uid(), v_ent, coalesce(p_kind, 'ogrenci'), p_starts, p_starts + make_interval(mins => p_minutes), auth.uid())
  returning id into v_id;
  if coalesce(p_url, '') <> '' then insert into public.session_links (session_id, meeting_url) values (v_id, p_url); end if;
  insert into public.credit_ledger (entitlement_id, student_id, session_id, delta, reason, actor) values (v_ent, p_student, v_id, -1, 'rezervasyon', auth.uid());
  perform public.audit('seans_planlandi', 'session', v_id, 'koc', '{}'::jsonb);
  return v_id;
exception when exclusion_violation then raise exception 'saat_dolu';
end $$;

create function public.complete_session(p_session uuid, p_attended boolean default true) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.sessions;
begin
  select * into s from public.sessions where id = p_session for update;
  if s.id is null or s.coach_id <> auth.uid() or not public.is_assigned_coach(s.student_id) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if s.status <> 'planlandi' then raise exception 'seans_zaten_kapali'; end if;
  update public.sessions set status = case when p_attended then 'tamamlandi' else 'gelmedi' end, completed_at = now() where id = s.id;
  perform public.audit(case when p_attended then 'seans_tamamlandi' else 'seans_gelmedi' end, 'session', s.id, 'koc', '{}'::jsonb);
end $$;

-- İptal: başlangıçtan yeterince önce yapılırsa hak geri döner; geç iptalde hak düşer.
-- NOT: Bu kural işletme onayı bekleyen bir varsayılandır (app_config.cancel_free_hours).
create function public.cancel_session(p_session uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.sessions; v_hours int; v_as text;
begin
  select * into s from public.sessions where id = p_session for update;
  if s.id is null then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if s.coach_id = auth.uid() and public.is_assigned_coach(s.student_id) then v_as := 'koc';
  elsif public.has_role('admin') then v_as := 'admin';
  else raise exception 'yetki_yok' using errcode = '42501'; end if;
  if s.status <> 'planlandi' then raise exception 'seans_zaten_kapali'; end if;
  select cancel_free_hours into v_hours from public.app_config;
  update public.sessions set status = 'iptal', cancelled_at = now() where id = s.id;
  if s.starts_at - now() >= make_interval(hours => v_hours) then
    insert into public.credit_ledger (entitlement_id, student_id, session_id, delta, reason, actor) values (s.entitlement_id, s.student_id, s.id, 1, 'iade_hakki', auth.uid());
    perform public.audit('seans_iptal_hak_iade', 'session', s.id, v_as, '{}'::jsonb);
    return 'hak_iade_edildi';
  end if;
  perform public.audit('seans_gec_iptal', 'session', s.id, v_as, '{}'::jsonb);
  return 'gec_iptal_hak_dustu';
end $$;

-- Öğrenci/veli/koç için hak özeti.
create function public.credit_summary(p_student uuid)
returns table (entitlement_id uuid, total int, remaining int, expires_at timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not (auth.uid() = p_student or public.is_active_guardian(p_student) or public.is_assigned_coach(p_student) or public.has_role('admin')) then
    raise exception 'yetki_yok' using errcode = '42501'; end if;
  return query select e.id, e.total, public.entitlement_remaining(e.id), e.expires_at
    from public.entitlements e where e.student_id = p_student order by e.expires_at;
end $$;

-- ---------------------------------------------------------------------------
-- 8. Görevler ve notlar (taslak otomatik paylaşılmaz)
-- ---------------------------------------------------------------------------
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 1 and 200),
  details text check (char_length(details) <= 2000),
  due_on date,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  coach_id uuid not null references public.profiles(id),
  audience text not null check (audience in ('ogrenci', 'veli')),
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'taslak' check (status in ('taslak', 'paylasildi')),
  shared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tasks enable row level security;
alter table public.notes enable row level security;

create function public.complete_task(p_task uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.tasks set done_at = now() where id = p_task and student_id = auth.uid() and done_at is null;
  if not found then raise exception 'yetki_yok' using errcode = '42501'; end if;
end $$;

create function public.share_note(p_note uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.notes;
begin
  select * into n from public.notes where id = p_note for update;
  if n.id is null or n.coach_id <> auth.uid() or not public.is_assigned_coach(n.student_id) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if n.status <> 'taslak' then raise exception 'zaten_paylasildi'; end if;
  update public.notes set status = 'paylasildi', shared_at = now(), updated_at = now() where id = n.id;
  perform public.audit('not_paylasildi', 'note', n.id, 'koc', jsonb_build_object('audience', n.audience));
end $$;

-- ---------------------------------------------------------------------------
-- 9. Okuma ve yazma kuralları
-- ---------------------------------------------------------------------------
create policy roles_oku on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role('admin'));
create policy audit_oku on public.audit_log for select to authenticated using (public.has_role('admin'));

create policy veli_baglanti_oku on public.guardian_links for select to authenticated
  using (guardian_id = auth.uid() or student_id = auth.uid() or public.has_role('admin'));
create policy davet_oku on public.guardian_invites for select to authenticated using (public.has_role('admin'));
create policy atama_oku on public.coach_assignments for select to authenticated
  using (coach_id = auth.uid() or student_id = auth.uid() or public.has_role('admin'));

create policy paket_oku_ziyaretci on public.packages for select to anon using (active);
create policy paket_surum_oku_ziyaretci on public.package_versions for select to anon using (active);
create policy paket_oku on public.packages for select to authenticated using (active or public.has_role('admin'));
create policy paket_surum_oku on public.package_versions for select to authenticated using (active or public.has_role('admin'));

create policy hak_oku on public.entitlements for select to authenticated
  using (student_id = auth.uid() or public.is_active_guardian(student_id) or public.is_assigned_coach(student_id) or public.has_role('admin'));
create policy hak_hareket_oku on public.credit_ledger for select to authenticated
  using (student_id = auth.uid() or public.is_active_guardian(student_id) or public.is_assigned_coach(student_id) or public.has_role('admin'));

create policy seans_oku on public.sessions for select to authenticated
  using (student_id = auth.uid() or public.is_assigned_coach(student_id) or public.guardian_can(student_id, 'calendar') or public.has_role('admin'));
create policy seans_baglanti_oku on public.session_links for select to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id
                 and (s.student_id = auth.uid() or (s.coach_id = auth.uid() and public.is_assigned_coach(s.student_id)))));

create policy gorev_oku on public.tasks for select to authenticated
  using (student_id = auth.uid() or public.is_assigned_coach(student_id));
create policy gorev_koc_ekle on public.tasks for insert to authenticated
  with check (coach_id = auth.uid() and public.is_assigned_coach(student_id) and done_at is null);
create policy gorev_koc_guncelle on public.tasks for update to authenticated
  using (coach_id = auth.uid() and public.is_assigned_coach(student_id))
  with check (coach_id = auth.uid() and public.is_assigned_coach(student_id));

-- Notlar: yönetici rolü tek başına koç notlarını göremez.
create policy not_koc_oku on public.notes for select to authenticated
  using (coach_id = auth.uid() and public.is_assigned_coach(student_id));
create policy not_ogrenci_oku on public.notes for select to authenticated
  using (audience = 'ogrenci' and status = 'paylasildi' and student_id = auth.uid());
create policy not_veli_oku on public.notes for select to authenticated
  using (audience = 'veli' and status = 'paylasildi' and public.is_active_guardian(student_id));
create policy not_koc_taslak_ekle on public.notes for insert to authenticated
  with check (coach_id = auth.uid() and public.is_assigned_coach(student_id) and status = 'taslak' and shared_at is null);
create policy not_koc_taslak_guncelle on public.notes for update to authenticated
  using (coach_id = auth.uid() and public.is_assigned_coach(student_id) and status = 'taslak')
  with check (coach_id = auth.uid() and public.is_assigned_coach(student_id) and status = 'taslak' and shared_at is null);
create policy not_koc_taslak_sil on public.notes for delete to authenticated
  using (coach_id = auth.uid() and public.is_assigned_coach(student_id) and status = 'taslak');

-- Profil görünürlüğü: aktif veli ve atanmış koç, öğrencinin profilini görebilir.
drop policy if exists "profil oku" on public.profiles;
create policy "profil oku" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.is_active_guardian(id) or public.is_assigned_coach(id)
         or exists (select 1 from public.guardian_links l where l.guardian_id = id and l.student_id = auth.uid() and l.status = 'active'));

-- Tablo yetkileri: istemci yalnızca kuralların izin verdiğini yapabilir; geri kalan her şey fonksiyonlarla.
revoke all on public.app_config, public.audit_log, public.user_roles, public.guardian_links, public.guardian_invites,
  public.coach_assignments, public.packages, public.package_versions, public.entitlements, public.credit_ledger,
  public.sessions, public.session_links, public.tasks, public.notes from anon, authenticated;
grant select on public.packages, public.package_versions to anon, authenticated;
grant select on public.audit_log, public.user_roles, public.guardian_links, public.guardian_invites, public.coach_assignments,
  public.entitlements, public.credit_ledger, public.sessions, public.session_links to authenticated;
grant select, insert, update on public.tasks to authenticated;
revoke update on public.tasks from authenticated;
grant update (title, details, due_on) on public.tasks to authenticated;
grant select, insert, delete on public.notes to authenticated;
grant update (body, audience, updated_at) on public.notes to authenticated;

-- Fonksiyon yetkileri
do $$ declare f text; begin
  foreach f in array array[
    'has_role(text)', 'is_adult(uuid)', 'is_active_guardian(uuid)', 'guardian_can(uuid,text)', 'is_assigned_coach(uuid)',
    'admin_create_guardian_invite(uuid,text,text)', 'accept_guardian_invite(text)', 'admin_revoke_guardian_link(uuid)',
    'student_set_guardian_consent(uuid,boolean)', 'admin_assign_coach(uuid,uuid)', 'admin_end_assignment(uuid)',
    'admin_grant_role(uuid,text)', 'admin_revoke_role(uuid,text)', 'admin_publish_package_version(text,text,text,int,int,int,text,text)',
    'create_order(uuid,uuid)', 'entitlement_remaining(uuid)', 'schedule_session(uuid,timestamptz,int,text,text)',
    'complete_session(uuid,boolean)', 'cancel_session(uuid)', 'credit_summary(uuid)', 'complete_task(uuid)', 'share_note(uuid)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
revoke all on function public.confirm_payment(uuid,text,text,int,text,text,boolean) from public, anon, authenticated;
grant execute on function public.confirm_payment(uuid,text,text,int,text,text,boolean) to service_role;
revoke all on function public.bootstrap_first_admin(text) from public, anon, authenticated;
grant execute on function public.bootstrap_first_admin(text) to service_role;

-- ---------------------------------------------------------------------------
-- 10. Eski riskli davranışların kapatılması
-- ---------------------------------------------------------------------------
-- (a) Kayıt sırasında e-posta yazarak veli-öğrenci otomatik eşleşmesi kapatıldı.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(new.raw_user_meta_data->>'role', 'veli');
begin
  if r not in ('ogrenci', 'veli') then r := 'veli'; end if;  -- kayıtla yönetici/koç olunamaz
  insert into public.profiles (id, role, full_name, email, phone, grade)
  values (new.id, r, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120), coalesce(new.email, ''),
          left(new.raw_user_meta_data->>'phone', 40), left(new.raw_user_meta_data->>'grade', 40));
  return new;
end $$;
-- (b) Öğrencinin e-postayla veli bağlaması kapatıldı (yerine işletme doğrulaması + davet).
create or replace function public.link_parent(p_email text) returns text
language sql security definer set search_path = public, pg_temp as $$ select 'kapali'::text $$;
-- (c) Testlere erişim yeni paket anahtarlarıyla ve öğrenci adına alınan siparişlerle çalışır.
create or replace function public.has_access(p_key text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_admin() or exists (
    select 1 from public.orders o where o.status = 'odendi'
      and (o.user_id = auth.uid() or o.student_id = auth.uid())
      and (o.product_key = p_key or (p_key = 'testler' and o.product_key in ('ogrenci-aylik', 'ogrenci-tam'))))
$$;
