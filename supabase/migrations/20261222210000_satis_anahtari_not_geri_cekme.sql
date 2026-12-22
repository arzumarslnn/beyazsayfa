-- Satış anahtarı: varsayılan KAPALI. Yönetici açmadan hiçbir paket için sipariş açılamaz.
-- Sorun olduğunda tek hamlede kapatılır; ödeme sayfasındaki kişinin işlemi ve mevcut haklar etkilenmez.
alter table public.app_config add column sales_open boolean not null default false;

create function public.admin_set_sales(p_open boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  update public.app_config set sales_open = p_open, updated_at = now();
  perform public.audit(case when p_open then 'satis_acildi' else 'satis_kapatildi' end, 'app_config', null, 'yonetici', '{}'::jsonb);
end $$;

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
  if not (select sales_open from public.app_config) then raise exception 'satis_kapali'; end if;
  insert into public.orders (user_id, student_id, package_version_id, product_key, product_title, amount, amount_kurus,
                             currency, credits, validity_days, env, buyer_relation, provider)
  values (auth.uid(), p_student, p_version, pk.key, pk.title, v.price_kurus / 100.0, v.price_kurus,
          v.currency, v.session_count, v.validity_days, v_env, rel, case v_env when 'simulation' then 'simulasyon' else 'iyzico' end)
  returning id into v_id;
  perform public.audit('siparis_olusturuldu', 'order', v_id, rel, jsonb_build_object('student', p_student, 'version', p_version, 'env', v_env));
  return v_id;
end $$;

-- Paylaşılmış notu geri çekme (yanlış kişiye paylaşım için): alıcı artık göremez; metin silinmez, kayıt tutulur.
alter table public.notes drop constraint notes_status_check;
alter table public.notes add constraint notes_status_check check (status in ('taslak', 'paylasildi', 'geri_cekildi'));
alter table public.notes add column retracted_at timestamptz;

create function public.retract_note(p_note uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare n public.notes; v_as text;
begin
  select * into n from public.notes where id = p_note for update;
  if n.id is null then raise exception 'yetki_yok' using errcode = '42501'; end if;
  if n.coach_id = auth.uid() and public.is_assigned_coach(n.student_id) then v_as := 'koc';
  elsif public.has_role('admin') then v_as := 'yonetici';
  else raise exception 'yetki_yok' using errcode = '42501'; end if;
  if n.status <> 'paylasildi' then raise exception 'paylasilmamis'; end if;
  update public.notes set status = 'geri_cekildi', retracted_at = now(), updated_at = now() where id = n.id;
  perform public.audit('not_geri_cekildi', 'note', n.id, v_as, jsonb_build_object('audience', n.audience));
end $$;

do $$ declare f text; begin
  foreach f in array array['admin_set_sales(boolean)', 'retract_note(uuid)']
  loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
