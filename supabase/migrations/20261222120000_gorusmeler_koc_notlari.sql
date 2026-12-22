-- Değerİz: görüşme sayacı ve koç notları
-- Koç (role = 'yonetim') görüşmeleri ve notları girer.
-- Öğrenci kendi görüşmelerini ve kendisine yazılan notları görür.
-- Veli, bağlı çocuğunun görüşmelerini ve yalnızca veliye açık notları görür.

create or replace function public.degeriz_is_coach()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'yonetim');
$$;

create or replace function public.degeriz_is_parent_of(p_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = p_student and parent_id = auth.uid());
$$;

revoke all on function public.degeriz_is_coach() from public, anon;
revoke all on function public.degeriz_is_parent_of(uuid) from public, anon;
grant execute on function public.degeriz_is_coach() to authenticated;
grant execute on function public.degeriz_is_parent_of(uuid) to authenticated;

create table if not exists public.gorusmeler (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('ogrenci', 'veli', 'ortak')),
  held_on date not null default current_date,
  note text check (char_length(note) <= 500),
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists gorusmeler_student_day on public.gorusmeler (student_id, held_on desc);

create table if not exists public.koc_notlari (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  audience text not null check (audience in ('ogrenci', 'veli')),
  body text not null check (char_length(body) between 1 and 4000),
  created_by uuid references public.profiles(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists koc_notlari_student on public.koc_notlari (student_id, created_at desc);

alter table public.gorusmeler enable row level security;
alter table public.koc_notlari enable row level security;

drop policy if exists gorusmeler_okuma on public.gorusmeler;
create policy gorusmeler_okuma on public.gorusmeler for select to authenticated
  using (public.degeriz_is_coach() or student_id = auth.uid() or public.degeriz_is_parent_of(student_id));
drop policy if exists gorusmeler_koc on public.gorusmeler;
create policy gorusmeler_koc on public.gorusmeler for all to authenticated
  using (public.degeriz_is_coach()) with check (public.degeriz_is_coach());

drop policy if exists koc_notlari_okuma on public.koc_notlari;
create policy koc_notlari_okuma on public.koc_notlari for select to authenticated
  using (
    public.degeriz_is_coach()
    or (audience = 'ogrenci' and student_id = auth.uid())
    or (audience = 'veli' and public.degeriz_is_parent_of(student_id))
  );
drop policy if exists koc_notlari_koc on public.koc_notlari;
create policy koc_notlari_koc on public.koc_notlari for all to authenticated
  using (public.degeriz_is_coach()) with check (public.degeriz_is_coach());

revoke all on public.gorusmeler, public.koc_notlari from anon;
grant select, insert, update, delete on public.gorusmeler, public.koc_notlari to authenticated;
