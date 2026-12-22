-- Güvenlik yeniden incelemesi (Y-1, Y-3, Y-6): yeni tablolarda varsayılan yetkiler kapatılır, yalnızca gerekenler açılır.
-- Supabase, public şemadaki yeni tablolara anon/authenticated için varsayılan yetki verir; RLS'ye ek olarak bunlar daraltılır.
revoke all on public.invite_attempts, public.legal_versions, public.legal_acceptances, public.refund_requests,
              public.data_requests, public.payment_attempts from anon, authenticated;
grant select on public.legal_versions to anon, authenticated;
grant select on public.legal_acceptances to authenticated;
-- İade talebinde yöneticinin iç notu talep sahibine gösterilmez.
grant select (id, order_id, requested_by, reason, status, handled_at, created_at) on public.refund_requests to authenticated;
grant select on public.data_requests to authenticated;
grant insert (kind, note, user_id) on public.data_requests to authenticated;

create function public.admin_refund_notes() returns table (id uuid, admin_note text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.has_role('admin') then raise exception 'yetki_yok' using errcode = '42501'; end if;
  return query select r.id, r.admin_note from public.refund_requests r;
end $$;
revoke all on function public.admin_refund_notes() from public, anon;
grant execute on function public.admin_refund_notes() to authenticated;

-- İade edilmiş sipariş erişim vermez.
create or replace function public.has_access(p_key text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.is_admin() or exists (
    select 1 from public.orders o where o.status = 'odendi' and o.refunded_at is null
      and (o.user_id = auth.uid() or o.student_id = auth.uid())
      and (o.product_key = p_key or (p_key = 'testler' and o.product_key in ('ogrenci-aylik', 'ogrenci-tam'))))
$$;

-- Kişisel tablolarda giriş yapmamış ziyaretçinin (anon) hiçbir yetkisi olmaz; satır kurallarına ek savunma.
-- TRUNCATE satır kurallarını atladığı için uygulama rollerinden tamamen kaldırılır.
do $$ declare t text; begin
  foreach t in array array['profiles', 'orders', 'test_results', 'messages', 'behavior_programs', 'abc_logs', 'daily_logs',
    'gorusmeler', 'koc_notlari', 'denemeler', 'form_entries', 'guardian_links', 'guardian_invites', 'coach_assignments',
    'user_roles', 'entitlements', 'credit_ledger', 'sessions', 'session_links', 'tasks', 'notes', 'audit_log', 'app_config']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke all on public.%I from anon', t);
    end if;
  end loop;
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, trigger, references on public.%I from anon, authenticated', t);
  end loop;
end $$;
