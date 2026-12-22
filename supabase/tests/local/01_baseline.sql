-- YALNIZCA YEREL TEST İÇİN: canlı veritabanındaki mevcut yapının (22.12.2026 itibarıyla)
-- bu çalışmayla ilgili bölümünün yeniden kurulmuş hâli. Kaynak: canlıdan salt okunur sorgular.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'veli' check (role in ('ogrenci','veli','yonetim')),
  full_name text not null default '',
  email text not null default '',
  phone text,
  grade text,
  notify text not null default 'ikisi' check (notify in ('eposta','whatsapp','ikisi')),
  parent_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_key text not null,
  product_title text not null,
  amount numeric not null,
  status text not null default 'bekliyor' check (status in ('bekliyor','odendi','basarisiz','iptal')),
  method text not null default 'kart' check (method in ('kart','havale','hediye')),
  iyzico_token text,
  payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create table public.test_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  test text not null, scores jsonb not null, dominant text not null,
  shared boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  to_user uuid not null, from_user uuid, subject text not null, body text not null,
  read boolean not null default false, created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'yonetim' from profiles where id = auth.uid()), false)
$$;
create function public.my_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;
create function public.my_parent_id() returns uuid language sql stable security definer set search_path = public as $$
  select parent_id from profiles where id = auth.uid()
$$;
create function public.is_parent_of(student uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = student and parent_id = auth.uid())
$$;
create function public.has_access(p_key text) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from orders o where o.status = 'odendi'
      and (o.user_id = auth.uid() or o.user_id = public.my_parent_id())
      and (o.product_key = p_key or (p_key = 'testler' and o.product_key in ('kesif','gelisim','aile-programi'))))
$$;
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'veli');
  link text := nullif(trim(coalesce(new.raw_user_meta_data->>'link_email', '')), '');
  pid uuid;
begin
  if r not in ('ogrenci','veli') then r := 'veli'; end if;
  if r = 'ogrenci' and link is not null then
    select id into pid from profiles where lower(email) = lower(link) and role = 'veli' limit 1;
  end if;
  insert into profiles (id, role, full_name, email, phone, grade, parent_id)
  values (new.id, r, coalesce(new.raw_user_meta_data->>'full_name', ''), coalesce(new.email, ''),
          new.raw_user_meta_data->>'phone', new.raw_user_meta_data->>'grade', pid);
  if r = 'veli' and link is not null then
    update profiles set parent_id = new.id where lower(email) = lower(link) and role = 'ogrenci' and parent_id is null;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create function public.link_parent(p_email text) returns text language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if public.my_role() <> 'ogrenci' then return 'sadece_ogrenci'; end if;
  select id into pid from profiles where lower(email) = lower(trim(p_email)) and role = 'veli' limit 1;
  if pid is null then return 'bulunamadi'; end if;
  update profiles set parent_id = pid where id = auth.uid();
  return 'ok';
end $$;

alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.test_results enable row level security;
alter table public.messages enable row level security;

create policy "profil oku" on public.profiles for select to authenticated
  using (id = auth.uid() or is_admin() or id = my_parent_id() or parent_id = auth.uid());
create policy "profil guncelle" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "siparis oku" on public.orders for select to authenticated using (user_id = auth.uid() or is_admin());
create policy "siparis yonetim ekle" on public.orders for insert to authenticated with check (is_admin());
create policy "siparis yonetim guncelle" on public.orders for update to authenticated using (is_admin()) with check (is_admin());
create policy "test oku" on public.test_results for select to authenticated
  using (user_id = auth.uid() or is_admin() or (shared and is_parent_of(user_id)));
create policy "mesaj oku" on public.messages for select to authenticated using (to_user = auth.uid() or is_admin());

-- Canlıdaki sütun yetkileri: rol ve veli alanı kullanıcı tarafından değiştirilemez.
-- Canlıdaki yetkiler (22.12.2026'da salt okunur sorguyla görüldü): Supabase varsayılanı tüm tablolarda
-- anon ve authenticated'a geniş yetki verir; profiles'ta tablo düzeyi UPDATE kaldırılmış, yalnızca 4 sütun açık.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, grade, notify) on public.profiles to authenticated;
