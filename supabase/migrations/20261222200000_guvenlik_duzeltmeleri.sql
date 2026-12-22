-- Bağımsız güvenlik incelemesinin (docs/GUVENLIK_INCELEMESI.md) bulgularına göre düzeltmeler.

-- Y2/Y3: Eski görüşme ve koç notu tabloları yeni yetki modeline bağlanır.
-- "Koç" eski panelde yönetim rolüydü: artık iki adımlı doğrulamalı yönetici ya da atanmış koç gerekir.
create or replace function public.degeriz_is_coach()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_admin()
$$;
-- Veli: yalnızca doğrulanmış ve aktif bağlantı (reşit öğrencide öğrencinin izni). Eski parent_id artık yetki vermez.
create or replace function public.degeriz_is_parent_of(p_student uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_active_guardian(p_student)
$$;
drop policy if exists gorusmeler_okuma on public.gorusmeler;
create policy gorusmeler_okuma on public.gorusmeler for select to authenticated
  using (public.degeriz_is_coach() or public.is_assigned_coach(student_id) or student_id = auth.uid() or public.degeriz_is_parent_of(student_id));
drop policy if exists koc_notlari_okuma on public.koc_notlari;
create policy koc_notlari_okuma on public.koc_notlari for select to authenticated
  using (public.degeriz_is_coach() or public.is_assigned_coach(student_id)
         or (audience = 'ogrenci' and student_id = auth.uid())
         or (audience = 'veli' and public.degeriz_is_parent_of(student_id)));

-- Eski otomatik eşleşmeden kalan veli bağları temizlenir; aileler yeniden doğrulanıp davetle bağlanır.
-- (Değişiklik denetim kaydına yazılır; kaç bağın kaldırıldığı görülebilir.)
do $$ declare n int; begin
  update public.profiles set parent_id = null where parent_id is not null;
  get diagnostics n = row_count;
  insert into public.audit_log (acting_as, action, entity, meta) values ('sistem', 'eski_veli_baglari_temizlendi', 'profile', jsonb_build_object('adet', n));
end $$;

-- Y4: Başarısız bir bildirimden sonra gelen gerçek (doğrulanmış) ödeme kaybolmaz.
--     Başarısızlık yalnızca bekleyen siparişi kapatır; başarısız siparişe sonradan gelen doğrulanmış ödeme kabul edilir.
create or replace function public.confirm_payment(p_order uuid, p_provider text, p_payment_id text, p_paid_kurus int,
  p_currency text, p_env text, p_success boolean) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare o public.orders; v_cfg text; v_ent uuid;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null then return 'siparis_yok'; end if;
  if o.status = 'odendi' then return 'zaten_odendi'; end if;
  if o.status not in ('bekliyor', 'basarisiz') then return 'siparis_kapali'; end if;
  select payment_env into v_cfg from public.app_config;
  if not p_success then
    if o.status = 'basarisiz' then return 'basarisiz'; end if;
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

-- O: Seans başlamadan "tamamlandı" ya da "katılmadı" işaretlenemez.
create or replace function public.complete_session(p_session uuid, p_attended boolean default true) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare s public.sessions;
begin
  select * into s from public.sessions where id = p_session for update;
  if s.id is null or s.coach_id <> auth.uid() or not public.is_assigned_coach(s.student_id) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if s.status <> 'planlandi' then raise exception 'seans_zaten_kapali'; end if;
  if s.starts_at > now() then raise exception 'seans_baslamadi'; end if;
  update public.sessions set status = case when p_attended then 'tamamlandi' else 'gelmedi' end, completed_at = now() where id = s.id;
  perform public.audit(case when p_attended then 'seans_tamamlandi' else 'seans_gelmedi' end, 'session', s.id, 'koc', '{}'::jsonb);
end $$;

-- O: Koç kaynaklı iptal (koç gelemedi, teknik sorun) öğrencinin hakkını yakmaz.
drop function public.cancel_session(uuid);
create function public.cancel_session(p_session uuid, p_koc_kaynakli boolean default false) returns text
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
  if p_koc_kaynakli or s.starts_at - now() >= make_interval(hours => v_hours) then
    insert into public.credit_ledger (entitlement_id, student_id, session_id, delta, reason, actor) values (s.entitlement_id, s.student_id, s.id, 1, 'iade_hakki', auth.uid());
    perform public.audit('seans_iptal_hak_iade', 'session', s.id, v_as, jsonb_build_object('koc_kaynakli', p_koc_kaynakli));
    return 'hak_iade_edildi';
  end if;
  perform public.audit('seans_gec_iptal', 'session', s.id, v_as, '{}'::jsonb);
  return 'gec_iptal_hak_dustu';
end $$;

-- O: Reşit olmadan önce verilen izin 18 yaşından sonra geçerli sayılmaz; izni yalnızca reşit öğrenci verir.
create or replace function public.is_active_guardian(p_student uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.guardian_links l
      join public.profiles p on p.id = l.student_id
     where l.student_id = p_student and l.guardian_id = auth.uid() and l.status = 'active'
       and (not public.is_adult(p_student)
            or (l.adult_consent_at is not null and l.adult_consent_at >= (p.birth_date + interval '18 years'))))
$$;
create or replace function public.student_set_guardian_consent(p_link uuid, p_allow boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_allow and not public.is_adult(auth.uid()) then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.guardian_links set adult_consent_at = case when p_allow then now() else null end
   where id = p_link and student_id = auth.uid() and status = 'active';
  if not found then raise exception 'yetki_yok' using errcode = '42501'; end if;
  perform public.audit(case when p_allow then 'resit_ogrenci_onay_verdi' else 'resit_ogrenci_onayi_geri_aldi' end, 'guardian_link', p_link, 'ogrenci', '{}'::jsonb);
end $$;

-- O: Doğum tarihi koç ve veliye gösterilmez (veri azaltma). Yalnızca yönetici fonksiyonla görür.
revoke select on public.profiles from authenticated;
grant select (id, role, full_name, email, phone, grade, notify, parent_id, created_at) on public.profiles to authenticated;
create function public.admin_birth_dates() returns table (id uuid, birth_date date)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  return query select p.id, p.birth_date from public.profiles p where p.role = 'ogrenci';
end $$;

-- O: Her ödeme sayfası denemesinin token'ı ayrı saklanır; yeni deneme eskisinin izini silmez.
create table public.payment_attempts (
  token text primary key check (char_length(token) <= 200),
  order_id uuid not null references public.orders(id),
  created_at timestamptz not null default now()
);
create index payment_attempts_order on public.payment_attempts (order_id);
alter table public.payment_attempts enable row level security;  -- politika yok: yalnızca sunucu anahtarı

do $$ declare f text; begin
  foreach f in array array['cancel_session(uuid,boolean)', 'admin_birth_dates()']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
