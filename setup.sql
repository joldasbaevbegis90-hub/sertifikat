-- Matematika EDU (yangi sayt). Supabase > SQL Editor ga to'liq qo'yib, Run bosing.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student','teacher')),
  paid_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.topics (
  number int primary key,
  title text not null,
  hidden boolean not null default true
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name',''), 100));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'teacher')
$$;

-- Faqat ustoz: obunani 30 kunga uzaytirish
create or replace function public.activate_student(student uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare result timestamptz;
begin
  if not public.is_teacher() then raise exception 'Ruxsat yo''q'; end if;
  update public.profiles
     set paid_until = greatest(coalesce(paid_until, now()), now()) + interval '30 days'
   where id = student and role = 'student'
   returning paid_until into result;
  return result;
end $$;

alter table public.profiles enable row level security;
alter table public.topics enable row level security;
revoke all on public.profiles, public.topics from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.topics to authenticated;
revoke execute on function public.activate_student(uuid), public.is_teacher() from public, anon;
grant execute on function public.activate_student(uuid), public.is_teacher() to authenticated;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_teacher());
drop policy if exists topics_read on public.topics;
create policy topics_read on public.topics for select to authenticated
  using (not hidden or public.is_teacher());
drop policy if exists topics_teacher on public.topics;
create policy topics_teacher on public.topics for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

insert into public.topics(number, title, hidden) values
 (1,'Natural sonlar va bo''linish belgilari',false),
 (2,'Kasrlar va ratsional sonlar',false),
 (5,'Darajalar va ko''rsatkichli ifodalar',false),
 (6,'Kvadrat ildizlar',false),
 (7,'Irratsional ifodalar',false),
 (8,'Arifmetik progressiya',false),
 (9,'Geometrik progressiya',false),
 (10,'Algebraik ifodaning qiymati',false)
on conflict (number) do nothing;

-- Saytda ro'yxatdan o'tgach, o'zingizni ustoz qilish (email'ni almashtirib, alohida Run qiling):
-- update public.profiles set role='teacher'
--  where id = (select id from auth.users where email = 'SIZNING_EMAIL');
