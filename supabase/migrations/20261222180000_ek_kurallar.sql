-- Yönetici ve koç yetkileri yalnızca iki adımlı doğrulama (MFA, oturum düzeyi aal2) ile çalışır.
-- Ekran tarafı da aynı kuralı uygular; bu satırlar ekran atlansa bile yetkinin açılmamasını sağlar.
create or replace function public.mfa_ok() returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

create or replace function public.has_role(p_role text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.mfa_ok() and exists (select 1 from public.user_roles where user_id = auth.uid() and role = p_role)
$$;

-- Eski "yonetim" profili de iki adımlı doğrulama olmadan yönetici sayılmaz.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.mfa_ok() and (
    coalesce((select role = 'yonetim' from public.profiles where id = auth.uid()), false)
    or exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'))
$$;

revoke execute on function public.mfa_ok() from public, anon;
grant execute on function public.mfa_ok() to authenticated;

-- Koçun eklediği görevler de işlem kaydına yazılır (görev metni yazılmaz).
create or replace function public.audit_task_insert() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.audit_log (actor, acting_as, action, entity, entity_id) values (auth.uid(), 'koc', 'gorev_eklendi', 'task', new.id);
  return new;
end $$;
create trigger tasks_audit_insert after insert on public.tasks
  for each row execute function public.audit_task_insert();

revoke execute on function public.audit_task_insert() from public, anon, authenticated;

-- Test paketleri ödeme ortamı canlıdayken satılamaz.
create or replace function public.create_order(p_version uuid, p_student uuid) returns uuid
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
  if pk.kind = 'test' and v_env = 'live' then raise exception 'paket_bulunamadi'; end if;
  insert into public.orders (user_id, student_id, package_version_id, product_key, product_title, amount, amount_kurus,
                             currency, credits, validity_days, env, buyer_relation, provider)
  values (auth.uid(), p_student, p_version, pk.key, pk.title, v.price_kurus / 100.0, v.price_kurus,
          v.currency, v.session_count, v.validity_days, v_env, rel, case v_env when 'simulation' then 'simulasyon' else 'iyzico' end)
  returning id into v_id;
  perform public.audit('siparis_olusturuldu', 'order', v_id, rel, jsonb_build_object('student', p_student, 'version', p_version, 'env', v_env));
  return v_id;
end $$;

-- Ayarları yalnızca yönetici görür; değişiklik yalnızca sunucu anahtarıyla (kurulum adımı) yapılır.
create policy ayar_oku on public.app_config for select to authenticated using (public.has_role('admin'));
grant select on public.app_config to authenticated;

-- Öğrencinin doğum tarihini yalnızca yönetici girer (18 yaş kuralı buna dayanır; öğrenci kendisi değiştiremez).
create or replace function public.admin_set_birth_date(p_student uuid, p_birth date) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if p_birth is not null and (p_birth > current_date or p_birth < current_date - interval '100 years') then raise exception 'tarih_gecersiz'; end if;
  update public.profiles set birth_date = p_birth where id = p_student and role = 'ogrenci';
  if not found then raise exception 'ogrenci_bulunamadi'; end if;
  perform public.audit('dogum_tarihi_girildi', 'profile', p_student, 'yonetici', '{}'::jsonb);
end $$;
revoke all on function public.admin_set_birth_date(uuid, date) from public, anon;
grant execute on function public.admin_set_birth_date(uuid, date) to authenticated;
