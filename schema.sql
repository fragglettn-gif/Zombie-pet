-- Базовая серверная модель общей комнаты и питомца.
-- Важно: это основа backend. Перед публичным запуском проведи аудит RLS,
-- лимитов и проверки Telegram initData на сервере.

create extension if not exists pgcrypto;

create table if not exists public.pet_rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text unique not null,
  pet_name text not null default 'Офисный зомби',
  coins bigint not null default 0 check (coins >= 0),
  level integer not null default 1 check (level >= 1),
  xp bigint not null default 0 check (xp >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  hunger integer not null default 100 check (hunger between 0 and 100),
  mood integer not null default 100 check (mood between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.pet_room_members (
  room_id uuid not null references public.pet_rooms(id) on delete cascade,
  user_id uuid not null,
  nickname text not null default 'Хозяин',
  joined_at timestamptz not null default now(),
  primary key(room_id, user_id)
);

alter table public.pet_rooms enable row level security;
alter table public.pet_room_members enable row level security;

-- Прямой доступ закрыт. В дальнейшем клиент должен обращаться к проверенным
-- RPC-функциям, а не менять баланс таблицы напрямую.
revoke all on public.pet_rooms from anon, authenticated;
revoke all on public.pet_room_members from anon, authenticated;

-- Для MVP-разработки: создание комнаты через серверную функцию.
create or replace function public.create_pet_room(p_code text, p_nickname text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_room_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  if length(trim(p_code)) < 5 or length(trim(p_code)) > 12 then
    raise exception 'Room code must be 5-12 characters';
  end if;
  insert into pet_rooms(room_code) values (upper(trim(p_code)))
    returning id into new_room_id;
  insert into pet_room_members(room_id,user_id,nickname)
    values(new_room_id,auth.uid(),left(trim(coalesce(p_nickname,'Хозяин')),18));
  return new_room_id;
end;
$$;

create or replace function public.join_pet_room(p_code text, p_nickname text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  found_room_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select id into found_room_id from pet_rooms where room_code=upper(trim(p_code));
  if found_room_id is null then raise exception 'Room not found'; end if;
  insert into pet_room_members(room_id,user_id,nickname)
    values(found_room_id,auth.uid(),left(trim(coalesce(p_nickname,'Хозяин')),18))
    on conflict(room_id,user_id) do update set nickname=excluded.nickname;
  return found_room_id;
end;
$$;

grant execute on function public.create_pet_room(text,text) to authenticated;
grant execute on function public.join_pet_room(text,text) to authenticated;
