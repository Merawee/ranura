-- Carrera online en salas (2026-12-08, a petición del usuario; sustituye al Reto del día).
-- Solo añade tablas y funciones: no toca scores, players, saves ni mode_scores.
-- Copia previa: backups/scores-2026-12-08-online.json.
--
-- Flujo: room_join (te mete en una sala pública con sitio, o crea una con semilla nueva) → cada piloto
-- pulsa LISTO (room_ready) → con 2 o más y todos listos, la sala pasa a 'race' y empieza a los 4 s
-- (si hay al menos 2 listos y alguien no lo está en 30 s, se le saca y se corre con los listos)
-- → cada uno corre en su móvil y manda su tiempo (room_finish) → la sala acaba cuando todos han
-- llegado o abandonado, o 45 s después del primero. Las posiciones en directo van por Realtime
-- (canal de broadcast), no por la base de datos. Las monedas las da el cliente, como en el resto del juego.
-- Los clientes llaman a room_state cada 1–2 s: quien deja de llamar 10 s (sala) o 15 s (carrera) sale.

create table if not exists public.rooms (
  id bigserial primary key,
  seed text not null,
  status text not null default 'wait' check (status in ('wait', 'race', 'done')),
  created_at timestamptz not null default now(),
  ready_since timestamptz,          -- desde cuándo hay 2 o más listos (cuenta atrás para los que no lo están)
  start_at timestamptz,
  first_fin timestamptz,
  done_at timestamptz
);
create index if not exists rooms_status on public.rooms (status, created_at);
create table if not exists public.room_players (
  room_id bigint not null references public.rooms(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  name text not null, avatar integer not null default 0, car integer not null default 0,
  ready boolean not null default false,
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  fin_ms integer, crashes integer,
  left_at timestamptz,
  primary key (room_id, player_id)
);
create index if not exists room_players_player on public.room_players (player_id);
alter table public.rooms enable row level security;          -- sin políticas: solo por RPC
alter table public.room_players enable row level security;
revoke all on public.rooms from anon, authenticated;
revoke all on public.room_players from anon, authenticated;

create or replace function public._room_tidy(p_room bigint) returns void
language plpgsql security definer set search_path = public as $$
declare r public.rooms; n int; nr int;
begin
  select * into r from public.rooms where id = p_room for update;
  if not found or r.status = 'done' then return; end if;
  if r.status = 'wait' then
    delete from public.room_players where room_id = p_room and seen_at < now() - interval '10 seconds';
    select count(*), count(*) filter (where ready) into n, nr from public.room_players where room_id = p_room;
    if n = 0 then delete from public.rooms where id = p_room; return; end if;
    if nr >= 2 and r.ready_since is null then update public.rooms set ready_since = now() where id = p_room;
    elsif nr < 2 and r.ready_since is not null then update public.rooms set ready_since = null where id = p_room; end if;
    if nr >= 2 and (nr = n or r.ready_since < now() - interval '30 seconds') then
      delete from public.room_players where room_id = p_room and not ready;
      update public.rooms set status = 'race', start_at = now() + interval '4 seconds' where id = p_room;
    end if;
  else
    update public.room_players set left_at = now()
      where room_id = p_room and fin_ms is null and left_at is null and seen_at < now() - interval '15 seconds';
    if not exists (select 1 from public.room_players where room_id = p_room and fin_ms is null and left_at is null)
       or (r.first_fin is not null and r.first_fin < now() - interval '45 seconds')
       or r.start_at < now() - interval '6 minutes' then
      update public.rooms set status = 'done', done_at = now() where id = p_room;
    end if;
  end if;
end $$;
revoke all on function public._room_tidy(bigint) from public, anon, authenticated;

-- estado de la sala para el cliente; start_in = ms que faltan para la salida (relativo: no depende del reloj del móvil)
create or replace function public._room_json(p_room bigint, p_id uuid) returns json
language sql security definer set search_path = public as $$
  select json_build_object('ok', true, 'id', r.id, 'seed', r.seed, 'status', r.status,
    'start_in', case when r.start_at is null then null else round(extract(epoch from (r.start_at - now())) * 1000) end,
    'kick_in', case when r.status = 'wait' and r.ready_since is not null then round(extract(epoch from (r.ready_since + interval '30 seconds' - now())) * 1000) end,
    'me', exists (select 1 from public.room_players q where q.room_id = r.id and q.player_id = p_id),
    'players', coalesce((select json_agg(json_build_object('id', q.player_id, 'name', q.name, 'avatar', q.avatar, 'car', q.car,
        'ready', q.ready, 'fin', q.fin_ms, 'crashes', q.crashes, 'left', q.left_at is not null) order by q.joined_at)
      from public.room_players q where q.room_id = r.id), '[]'::json))
  from public.rooms r where r.id = p_room;
$$;
revoke all on function public._room_json(bigint, uuid) from public, anon, authenticated;

-- sale de las salas en las que esté (en espera: se va; en carrera sin llegar: abandona)
create or replace function public._room_quit(p_id uuid, p_except bigint) returns void
language plpgsql security definer set search_path = public as $$
declare x record;
begin
  for x in select q.room_id, r.status from public.room_players q join public.rooms r on r.id = q.room_id
           where q.player_id = p_id and q.room_id <> coalesce(p_except, -1) and r.status <> 'done' loop
    if x.status = 'wait' then delete from public.room_players where room_id = x.room_id and player_id = p_id;
    else update public.room_players set left_at = coalesce(left_at, now()) where room_id = x.room_id and player_id = p_id and fin_ms is null; end if;
    perform public._room_tidy(x.room_id);
  end loop;
end $$;
revoke all on function public._room_quit(uuid, bigint) from public, anon, authenticated;

create or replace function public.room_join(p_id uuid, p_secret text, p_car integer, p_avatar integer)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; rid bigint; x record;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  perform pg_advisory_xact_lock(7240812);   -- una entrada a la vez: así no se crean dos salas medio vacías
  perform public._room_quit(p_id, null);
  for x in select id from public.rooms where status <> 'done' loop perform public._room_tidy(x.id); end loop;
  delete from public.rooms where status = 'done' and done_at < now() - interval '7 days';
  select r.id into rid from public.rooms r
    where r.status = 'wait' and (select count(*) from public.room_players q where q.room_id = r.id) < 6
    order by (select count(*) from public.room_players q where q.room_id = r.id) desc, r.created_at limit 1;
  if rid is null then
    insert into public.rooms (seed) values ('online-' || encode(extensions.gen_random_bytes(6), 'hex')) returning id into rid;
  end if;
  insert into public.room_players (room_id, player_id, name, avatar, car)
    values (rid, p_id, v.name, least(greatest(coalesce(p_avatar, 0), 0), 2000000), least(greatest(coalesce(p_car, 0), 0), 255));
  return public._room_json(rid, p_id);
end $$;

create or replace function public.room_ready(p_id uuid, p_secret text, p_room bigint, p_ready boolean)
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  update public.room_players q set ready = coalesce(p_ready, false), seen_at = now()
    from public.rooms r where r.id = q.room_id and q.room_id = p_room and q.player_id = p_id and r.status = 'wait';
  perform public._room_tidy(p_room);
  return coalesce(public._room_json(p_room, p_id), json_build_object('ok', false, 'error', 'gone'));
end $$;

-- latido: marca que sigues ahí y devuelve el estado
create or replace function public.room_state(p_id uuid, p_secret text, p_room bigint)
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  update public.room_players set seen_at = now() where room_id = p_room and player_id = p_id;
  perform public._room_tidy(p_room);
  return coalesce(public._room_json(p_room, p_id), json_build_object('ok', false, 'error', 'gone'));
end $$;

create or replace function public.room_leave(p_id uuid, p_secret text, p_room bigint)
returns json language plpgsql security definer set search_path = public as $$
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  perform public._room_quit(p_id, null);
  return json_build_object('ok', true);
end $$;

create or replace function public.room_finish(p_id uuid, p_secret text, p_room bigint, p_ms integer, p_crashes integer)
returns json language plpgsql security definer set search_path = public as $$
declare r public.rooms;
begin
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  perform public._room_tidy(p_room);
  select * into r from public.rooms where id = p_room;
  if not found then return json_build_object('ok', false, 'error', 'gone'); end if;
  if r.status <> 'race' then return json_build_object('ok', false, 'error', 'state'); end if;
  -- no se puede llegar antes de lo que ha pasado desde la salida (5 s de margen por la red)
  if p_ms is null or p_ms < 5000 or p_ms > extract(epoch from (now() - r.start_at)) * 1000 + 5000 then
    return json_build_object('ok', false, 'error', 'time');
  end if;
  update public.room_players set fin_ms = p_ms, crashes = least(greatest(coalesce(p_crashes, 0), 0), 999), seen_at = now()
    where room_id = p_room and player_id = p_id and fin_ms is null and left_at is null;
  if not found then return json_build_object('ok', false, 'error', 'state'); end if;
  update public.rooms set first_fin = coalesce(first_fin, now()) where id = p_room;
  perform public._room_tidy(p_room);
  return public._room_json(p_room, p_id);
end $$;

-- cuántos pilotos esperan ahora mismo en salas (para el botón del inicio); público, sin datos de nadie
create or replace function public.room_count() returns integer
language sql security definer set search_path = public as $$
  select count(*)::int from public.room_players q join public.rooms r on r.id = q.room_id
  where r.status = 'wait' and q.seen_at > now() - interval '10 seconds';
$$;

grant execute on function public.room_join(uuid, text, integer, integer) to anon, authenticated;
grant execute on function public.room_ready(uuid, text, bigint, boolean) to anon, authenticated;
grant execute on function public.room_state(uuid, text, bigint) to anon, authenticated;
grant execute on function public.room_leave(uuid, text, bigint) to anon, authenticated;
grant execute on function public.room_finish(uuid, text, bigint, integer, integer) to anon, authenticated;
grant execute on function public.room_count() to anon, authenticated;
