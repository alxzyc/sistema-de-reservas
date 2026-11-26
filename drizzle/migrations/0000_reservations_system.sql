create extension if not exists btree_gist;

create type public.app_role as enum ('admin', 'user');
create type public.reservation_status as enum ('pendente','confirmada','cancelada','concluida','no_show');

-- ===== Roles =====
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- First user to sign up becomes admin
create or replace function public.handle_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created_first_admin after insert on auth.users
  for each row execute function public.handle_first_admin();

-- ===== Tables =====
create table public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  number int not null unique check (number > 0),
  capacity int not null check (capacity between 1 and 50),
  area text not null default 'Salão' check (char_length(area) between 1 and 40),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.restaurant_tables to authenticated;
grant all on public.restaurant_tables to service_role;
alter table public.restaurant_tables enable row level security;
create policy "Admins manage tables" on public.restaurant_tables for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ===== Settings (single row) =====
create table public.settings (
  id int primary key default 1 check (id = 1),
  restaurant_name text not null default 'Brasa & Vinho',
  phone text not null default '(11) 3000-0000',
  timezone text not null default 'America/Sao_Paulo',
  slot_interval_min int not null default 30 check (slot_interval_min between 5 and 240),
  duration_min int not null default 90 check (duration_min between 15 and 480),
  buffer_min int not null default 15 check (buffer_min between 0 and 120),
  min_advance_min int not null default 120 check (min_advance_min between 0 and 10080),
  max_advance_days int not null default 60 check (max_advance_days between 1 and 365),
  max_party int not null default 10 check (max_party between 1 and 50),
  opening_hours jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.settings to anon;
grant select, update on public.settings to authenticated;
grant all on public.settings to service_role;
alter table public.settings enable row level security;
create policy "Anyone reads settings" on public.settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.settings for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ===== Closed days =====
create table public.closed_days (
  day date primary key,
  reason text not null default '' check (char_length(reason) <= 120)
);
grant select on public.closed_days to anon;
grant select, insert, update, delete on public.closed_days to authenticated;
grant all on public.closed_days to service_role;
alter table public.closed_days enable row level security;
create policy "Anyone reads closed days" on public.closed_days for select to anon, authenticated using (true);
create policy "Admins manage closed days" on public.closed_days for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- ===== Reservations =====
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  manage_token uuid not null unique default gen_random_uuid(),
  table_id uuid not null references public.restaurant_tables(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  blocked_until timestamptz not null,
  party_size int not null check (party_size between 1 and 50),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 8 and 20),
  email text not null check (char_length(email) between 5 and 255),
  notes text not null default '' check (char_length(notes) <= 500),
  status public.reservation_status not null default 'pendente',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at and blocked_until >= ends_at),
  -- Prevents overbooking at the database level: no two active reservations overlap on the same table
  constraint no_overlap exclude using gist (
    table_id with =, tstzrange(starts_at, blocked_until) with &&
  ) where (status in ('pendente','confirmada'))
);
create index reservations_starts_idx on public.reservations (starts_at);
grant select, update, delete on public.reservations to authenticated;
grant all on public.reservations to service_role;
alter table public.reservations enable row level security;
create policy "Admins read reservations" on public.reservations for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins update reservations" on public.reservations for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete reservations" on public.reservations for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- ===== Internal helpers =====
-- Validates a slot against business rules; returns the end time. Raises friendly errors.
create or replace function public._check_slot(p_start timestamptz, p_party int, p_enforce_advance boolean)
returns timestamptz language plpgsql stable security definer set search_path = public as $$
declare
  s public.settings; lt timestamp; d date; tm int; om int; cm int; win jsonb; ok boolean := false;
begin
  select * into s from public.settings where id = 1;
  if p_party is null or p_party < 1 then raise exception 'Número de pessoas inválido.'; end if;
  if p_party > s.max_party then
    raise exception 'Para grupos acima de % pessoas, entre em contato direto pelo telefone %.', s.max_party, s.phone;
  end if;
  if p_enforce_advance then
    if p_start < now() + make_interval(mins => s.min_advance_min) then
      raise exception 'Reservas precisam de pelo menos % minutos de antecedência.', s.min_advance_min;
    end if;
    if p_start > now() + make_interval(days => s.max_advance_days) then
      raise exception 'Reservas podem ser feitas com até % dias de antecedência.', s.max_advance_days;
    end if;
  end if;
  lt := p_start at time zone s.timezone;
  d := lt::date;
  tm := extract(hour from lt)::int * 60 + extract(minute from lt)::int;
  if exists (select 1 from public.closed_days where day = d) then
    raise exception 'O restaurante estará fechado nesta data.';
  end if;
  for win in select * from jsonb_array_elements(coalesce(s.opening_hours -> (extract(dow from d)::int)::text, '[]'::jsonb)) loop
    om := (extract(epoch from (win->>'open')::time) / 60)::int;
    cm := (extract(epoch from (win->>'close')::time) / 60)::int;
    if cm = 0 then cm := 1440; end if;
    if tm >= om and tm + s.duration_min <= cm and (tm - om) % s.slot_interval_min = 0 then ok := true; end if;
  end loop;
  if not ok then raise exception 'Horário fora do funcionamento do restaurante.'; end if;
  return p_start + make_interval(mins => s.duration_min);
end $$;

-- Smallest free active table that fits the party
create or replace function public._find_table(p_start timestamptz, p_block_end timestamptz, p_party int, p_exclude uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select t.id from public.restaurant_tables t
  where t.active and t.capacity >= p_party
    and not exists (
      select 1 from public.reservations r
      where r.table_id = t.id and r.status in ('pendente','confirmada')
        and (p_exclude is null or r.id <> p_exclude)
        and tstzrange(r.starts_at, r.blocked_until) && tstzrange(p_start, p_block_end)
    )
  order by t.capacity, t.number limit 1
$$;

revoke execute on function public._check_slot(timestamptz, int, boolean) from public, anon, authenticated;
revoke execute on function public._find_table(timestamptz, timestamptz, int, uuid) from public, anon, authenticated;

-- ===== Public API =====
create or replace function public.get_available_slots(p_date date, p_party int)
returns setof timestamptz language plpgsql stable security definer set search_path = public as $$
declare
  s public.settings; win jsonb; om int; cm int; m int; ts timestamptz;
begin
  select * into s from public.settings where id = 1;
  if p_party < 1 or p_party > s.max_party then return; end if;
  if exists (select 1 from public.closed_days where day = p_date) then return; end if;
  for win in select * from jsonb_array_elements(coalesce(s.opening_hours -> (extract(dow from p_date)::int)::text, '[]'::jsonb)) loop
    om := (extract(epoch from (win->>'open')::time) / 60)::int;
    cm := (extract(epoch from (win->>'close')::time) / 60)::int;
    if cm = 0 then cm := 1440; end if;
    m := om;
    while m + s.duration_min <= cm loop
      ts := (p_date::timestamp + make_interval(mins => m)) at time zone s.timezone;
      if ts >= now() + make_interval(mins => s.min_advance_min)
         and ts <= now() + make_interval(days => s.max_advance_days)
         and public._find_table(ts, ts + make_interval(mins => s.duration_min + s.buffer_min), p_party, null) is not null then
        return next ts;
      end if;
      m := m + s.slot_interval_min;
    end loop;
  end loop;
end $$;

create or replace function public.create_reservation(
  p_starts_at timestamptz, p_party int, p_name text, p_phone text, p_email text, p_notes text
) returns json language plpgsql security definer set search_path = public as $$
declare
  s public.settings; v_end timestamptz; v_table uuid; v_code text; v_token uuid;
begin
  if char_length(trim(coalesce(p_name,''))) < 2 then raise exception 'Informe seu nome.'; end if;
  if coalesce(p_email,'') !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  if char_length(regexp_replace(coalesce(p_phone,''), '\D', '', 'g')) < 8 then raise exception 'Telefone inválido.'; end if;
  -- Serialize all bookings: avoids two concurrent requests taking the last table
  perform pg_advisory_xact_lock(hashtext('reservations_booking'));
  select * into s from public.settings where id = 1;
  v_end := public._check_slot(p_starts_at, p_party, true);
  v_table := public._find_table(p_starts_at, v_end + make_interval(mins => s.buffer_min), p_party, null);
  if v_table is null then raise exception 'Este horário acabou de ser preenchido. Escolha outro.'; end if;
  v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.reservations (code, table_id, starts_at, ends_at, blocked_until, party_size, name, phone, email, notes)
  values (v_code, v_table, p_starts_at, v_end, v_end + make_interval(mins => s.buffer_min), p_party,
          trim(p_name), trim(p_phone), lower(trim(p_email)), left(coalesce(trim(p_notes), ''), 500))
  returning manage_token into v_token;
  return json_build_object('code', v_code, 'token', v_token);
end $$;

create or replace function public.get_reservation_by_token(p_token uuid)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('code', r.code, 'starts_at', r.starts_at, 'party_size', r.party_size,
    'name', r.name, 'status', r.status, 'notes', r.notes, 'area', t.area)
  from public.reservations r join public.restaurant_tables t on t.id = r.table_id
  where r.manage_token = p_token
$$;

create or replace function public.cancel_reservation_by_token(p_token uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.reservations set status = 'cancelada', updated_at = now()
  where manage_token = p_token and status in ('pendente','confirmada') and starts_at > now();
  if not found then raise exception 'Esta reserva não pode mais ser cancelada.'; end if;
end $$;

create or replace function public.reschedule_reservation_by_token(p_token uuid, p_starts_at timestamptz, p_party int)
returns void language plpgsql security definer set search_path = public as $$
declare r public.reservations; s public.settings; v_end timestamptz; v_table uuid;
begin
  perform pg_advisory_xact_lock(hashtext('reservations_booking'));
  select * into r from public.reservations where manage_token = p_token;
  if not found or r.status not in ('pendente','confirmada') or r.starts_at <= now() then
    raise exception 'Esta reserva não pode mais ser alterada.';
  end if;
  select * into s from public.settings where id = 1;
  v_end := public._check_slot(p_starts_at, p_party, true);
  v_table := public._find_table(p_starts_at, v_end + make_interval(mins => s.buffer_min), p_party, r.id);
  if v_table is null then raise exception 'Sem mesas disponíveis neste horário.'; end if;
  update public.reservations set starts_at = p_starts_at, ends_at = v_end,
    blocked_until = v_end + make_interval(mins => s.buffer_min), party_size = p_party,
    table_id = v_table, status = 'pendente', updated_at = now()
  where id = r.id;
end $$;

-- Admin reschedule (skips the advance-time rule)
create or replace function public.admin_reschedule(p_id uuid, p_starts_at timestamptz, p_party int)
returns void language plpgsql security definer set search_path = public as $$
declare s public.settings; v_end timestamptz; v_table uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Acesso negado.'; end if;
  perform pg_advisory_xact_lock(hashtext('reservations_booking'));
  select * into s from public.settings where id = 1;
  v_end := public._check_slot(p_starts_at, p_party, false);
  v_table := public._find_table(p_starts_at, v_end + make_interval(mins => s.buffer_min), p_party, p_id);
  if v_table is null then raise exception 'Sem mesas disponíveis neste horário.'; end if;
  update public.reservations set starts_at = p_starts_at, ends_at = v_end,
    blocked_until = v_end + make_interval(mins => s.buffer_min), party_size = p_party,
    table_id = v_table, updated_at = now()
  where id = p_id;
end $$;

grant execute on function public.get_available_slots(date, int) to anon, authenticated;
grant execute on function public.create_reservation(timestamptz, int, text, text, text, text) to anon, authenticated;
grant execute on function public.get_reservation_by_token(uuid) to anon, authenticated;
grant execute on function public.cancel_reservation_by_token(uuid) to anon, authenticated;
grant execute on function public.reschedule_reservation_by_token(uuid, timestamptz, int) to anon, authenticated;
grant execute on function public.admin_reschedule(uuid, timestamptz, int) to authenticated;

-- ===== Seed =====
insert into public.settings (id, opening_hours) values (1, '{
  "0": [{"open":"12:00","close":"16:00"}],
  "1": [],
  "2": [{"open":"12:00","close":"15:00"},{"open":"19:00","close":"23:00"}],
  "3": [{"open":"12:00","close":"15:00"},{"open":"19:00","close":"23:00"}],
  "4": [{"open":"12:00","close":"15:00"},{"open":"19:00","close":"23:00"}],
  "5": [{"open":"12:00","close":"15:00"},{"open":"19:00","close":"23:59"}],
  "6": [{"open":"12:00","close":"16:00"},{"open":"19:00","close":"23:59"}]
}'::jsonb);

insert into public.restaurant_tables (number, capacity, area) values
 (1,2,'Salão'),(2,2,'Salão'),(3,4,'Salão'),(4,4,'Salão'),(5,6,'Salão'),
 (6,2,'Varanda'),(7,4,'Varanda'),(8,4,'Varanda'),(9,8,'Mezanino'),(10,10,'Mezanino');

insert into public.reservations (code, table_id, starts_at, ends_at, blocked_until, party_size, name, phone, email, notes, status)
select v.code, t.id,
  ((current_date + v.d)::timestamp + v.tm) at time zone 'America/Sao_Paulo',
  ((current_date + v.d)::timestamp + v.tm + interval '90 minutes') at time zone 'America/Sao_Paulo',
  ((current_date + v.d)::timestamp + v.tm + interval '105 minutes') at time zone 'America/Sao_Paulo',
  v.party, v.name, v.phone, v.email, v.notes, v.status::public.reservation_status
from (values
  ('DEMO0001', 1, 0, time '19:00', 2, 'Ana Souza', '(11) 98888-1111', 'ana@example.com', 'Aniversário de casamento', 'confirmada'),
  ('DEMO0002', 3, 0, time '19:30', 4, 'Carlos Lima', '(11) 97777-2222', 'carlos@example.com', 'Alergia a amendoim', 'pendente'),
  ('DEMO0003', 7, 0, time '20:00', 3, 'Juliana Reis', '(11) 96666-3333', 'ju@example.com', '', 'confirmada'),
  ('DEMO0004', 9, 1, time '12:30', 7, 'Marcos Prado', '(11) 95555-4444', 'marcos@example.com', 'Almoço da empresa', 'pendente'),
  ('DEMO0005', 2, 1, time '20:00', 2, 'Beatriz Alves', '(11) 94444-5555', 'bia@example.com', '', 'confirmada'),
  ('DEMO0006', 5, 2, time '19:00', 5, 'Rafael Costa', '(11) 93333-6666', 'rafa@example.com', 'Cadeira de bebê', 'pendente')
) as v(code, tnum, d, tm, party, name, phone, email, notes, status)
join public.restaurant_tables t on t.number = v.tnum;