-- Ödeme mutabakatı, iade talepleri, sözleşme onay kayıtları, veri talepleri ve davet deneme sınırı.

-- 1. Tutarı ya da ortamı uyuşmayan ödemenin numarası kaybolmasın (elle inceleme için saklanır; hak açılmaz).
alter table public.orders add column review_payment_id text;
alter table public.orders add column refunded_at timestamptz;
create or replace function public.confirm_payment(p_order uuid, p_provider text, p_payment_id text, p_paid_kurus int,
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
    update public.orders set failure_code = 'ortam_uyusmuyor', review_payment_id = nullif(p_payment_id, '') where id = o.id;
    insert into public.audit_log (acting_as, action, entity, entity_id) values ('sistem', 'odeme_ortam_uyusmuyor', 'order', o.id);
    return 'ortam_uyusmuyor';
  end if;
  if p_currency is distinct from o.currency or p_paid_kurus is distinct from o.amount_kurus then
    update public.orders set failure_code = 'tutar_uyusmuyor', review_payment_id = nullif(p_payment_id, '') where id = o.id;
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

-- 2. Davet deneme sınırı. Geçersiz davet artık hata yerine boş sonuç döner; böylece deneme kaydı geri alınmaz.
create table public.invite_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  at timestamptz not null default now()
);
create index invite_attempts_user_at on public.invite_attempts (user_id, at);
alter table public.invite_attempts enable row level security;
create or replace function public.accept_guardian_invite(p_token text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare inv public.guardian_invites; lnk public.guardian_links; me_email text; me_confirmed timestamptz; me_role text;
begin
  if auth.uid() is null then raise exception 'davet_gecersiz'; end if;
  -- Deneme sınırı: bir hesap saatte en fazla 10 geçersiz deneme yapabilir.
  if (select count(*) from public.invite_attempts where user_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    raise exception 'cok_fazla_deneme'; end if;
  select * into inv from public.guardian_invites
   where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') for update;
  if inv.id is null or inv.used_at is not null or inv.revoked_at is not null or inv.expires_at <= now() then
    insert into public.invite_attempts (user_id) values (auth.uid()); return null; end if;
  select * into lnk from public.guardian_links where id = inv.link_id for update;
  select email, email_confirmed_at into me_email, me_confirmed from auth.users where id = auth.uid();
  select role into me_role from public.profiles where id = auth.uid();
  if lnk.status <> 'pending' or me_confirmed is null or lower(me_email) <> inv.email
     or me_role <> 'veli' or auth.uid() = lnk.student_id then
    insert into public.invite_attempts (user_id) values (auth.uid()); return null; end if;
  update public.guardian_links set guardian_id = auth.uid(), status = 'active', activated_at = now() where id = lnk.id;
  update public.guardian_invites set used_at = now(), used_by = auth.uid() where id = inv.id;
  perform public.audit('veli_baglantisi_aktif', 'guardian_link', lnk.id, 'veli', '{}'::jsonb);
  return lnk.id;
end $$;

-- 3. Yasal metin sürümleri ve onay kayıtları.
create table public.legal_versions (
  key text primary key check (key in ('on-bilgilendirme', 'mesafeli-satis', 'iade', 'kvkk')),
  version text not null,
  published_at timestamptz not null default now()
);
insert into public.legal_versions (key, version) values
  ('on-bilgilendirme', '2026-12-22-taslak'), ('mesafeli-satis', '2026-12-22-taslak'),
  ('iade', '2026-12-22-taslak'), ('kvkk', '2026-12-22-taslak');
alter table public.legal_versions enable row level security;
create policy yasal_surum_oku on public.legal_versions for select to anon, authenticated using (true);

create table public.legal_acceptances (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_id uuid references public.orders(id),
  doc_key text not null,
  doc_version text not null,
  accepted_at timestamptz not null default now(),
  unique (order_id, doc_key)
);
alter table public.legal_acceptances enable row level security;
create policy onay_oku on public.legal_acceptances for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));

create function public.accept_legal(p_order uuid, p_keys text[]) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from public.orders where id = p_order and user_id = auth.uid() and status = 'bekliyor') then
    raise exception 'yetki_yok' using errcode = '42501'; end if;
  insert into public.legal_acceptances (user_id, order_id, doc_key, doc_version)
  select auth.uid(), p_order, v.key, v.version from public.legal_versions v where v.key = any(p_keys)
  on conflict (order_id, doc_key) do nothing;
end $$;

-- 4. İade talepleri: para iadesi iyzico panelinden elle yapılır; sistem yalnızca talebi ve kalan hakların kapatılmasını izler.
create table public.refund_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  requested_by uuid not null references public.profiles(id),
  reason text not null check (char_length(reason) between 1 and 500),
  status text not null default 'acik' check (status in ('acik', 'iade_edildi', 'reddedildi')),
  admin_note text check (char_length(admin_note) <= 300),
  handled_by uuid references public.profiles(id),
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index refund_one_open on public.refund_requests (order_id) where status = 'acik';
alter table public.refund_requests enable row level security;
create policy iade_oku on public.refund_requests for select to authenticated
  using (requested_by = auth.uid() or public.has_role('admin'));

create function public.request_refund(p_order uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.orders where id = p_order and user_id = auth.uid() and status = 'odendi' and refunded_at is null) then
    raise exception 'yetki_yok' using errcode = '42501'; end if;
  if exists (select 1 from public.refund_requests where order_id = p_order and status = 'acik') then raise exception 'talep_zaten_var'; end if;
  insert into public.refund_requests (order_id, requested_by, reason) values (p_order, auth.uid(), left(p_reason, 500)) returning id into v_id;
  perform public.audit('iade_talebi', 'refund_request', v_id, 'alici', '{}'::jsonb);
  return v_id;
end $$;

-- Yönetici iade edildi derse siparişin kullanılmamış hakları kapatılır (planlı seanslar önce iptal edilmelidir).
create function public.admin_resolve_refund(p_request uuid, p_refunded boolean, p_note text) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.refund_requests; e public.entitlements; v_left int := 0;
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  select * into r from public.refund_requests where id = p_request and status = 'acik' for update;
  if r.id is null then raise exception 'talep_bulunamadi'; end if;
  if p_refunded then
    select * into e from public.entitlements where order_id = r.order_id for update;
    if e.id is not null then
      if exists (select 1 from public.sessions where entitlement_id = e.id and status = 'planlandi') then
        raise exception 'planli_seans_var'; end if;
      v_left := public.entitlement_remaining(e.id);
      if v_left > 0 then
        insert into public.credit_ledger (entitlement_id, student_id, delta, reason, actor, note)
        values (e.id, e.student_id, -v_left, 'iade_para', auth.uid(), 'iade talebi');
      end if;
    end if;
    update public.orders set refunded_at = now() where id = r.order_id;
  end if;
  update public.refund_requests set status = case when p_refunded then 'iade_edildi' else 'reddedildi' end,
    admin_note = left(p_note, 300), handled_by = auth.uid(), handled_at = now() where id = r.id;
  perform public.audit(case when p_refunded then 'iade_onaylandi' else 'iade_reddedildi' end, 'refund_request', r.id, 'yonetici',
    jsonb_build_object('kapanan_hak', v_left));
  return v_left;
end $$;

-- 5. Kişisel veri talepleri (KVKK m.11 başvurusu). İçerik denetim kaydına yazılmaz.
create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('erisim', 'duzeltme', 'silme', 'itiraz')),
  note text check (char_length(note) <= 1000),
  status text not null default 'acik' check (status in ('acik', 'kapandi')),
  created_at timestamptz not null default now(),
  closed_by uuid references public.profiles(id),
  closed_at timestamptz
);
alter table public.data_requests enable row level security;
create policy veri_talebi_oku on public.data_requests for select to authenticated
  using (user_id = auth.uid() or public.has_role('admin'));
create policy veri_talebi_ekle on public.data_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'acik' and closed_by is null and closed_at is null);

create function public.admin_close_data_request(p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.data_requests set status = 'kapandi', closed_by = auth.uid(), closed_at = now() where id = p_id and status = 'acik';
  perform public.audit('veri_talebi_kapandi', 'data_request', p_id, 'yonetici', '{}'::jsonb);
end $$;

-- Yetkiler
grant select on public.legal_versions to anon, authenticated;
grant select on public.legal_acceptances, public.refund_requests, public.data_requests to authenticated;
grant insert (kind, note, user_id) on public.data_requests to authenticated;
do $$ declare f text; begin
  foreach f in array array['accept_legal(uuid,text[])', 'request_refund(uuid,text)', 'admin_resolve_refund(uuid,boolean,text)', 'admin_close_data_request(uuid)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Ödeme ortamı ve iptal süresi gizli değildir; giriş yapmış herkes okuyabilir (koç ekranı iptal kuralını gösterir).
drop policy ayar_oku on public.app_config;
create policy ayar_oku on public.app_config for select to authenticated using (true);
