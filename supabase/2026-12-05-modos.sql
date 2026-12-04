-- Modos nuevos (2026-12-05, a petición del usuario): Supervivencia y Freno prohibido.
-- Cada uno tiene una tabla diaria propia en `mode_scores` (no se toca `scores`):
--   sv + AAAAMMDD = Supervivencia: value = metros recorridos (más es mejor), sin fantasma
--   fp + AAAAMMDD = Freno prohibido: value = tiempo en ms (menos es mejor), con fantasma
-- Solo se aceptan los del día de hoy en España (el día cierra a las 00:00, como el mapa del día).
-- Solo añade cosas: no borra ni cambia filas de ninguna tabla.

create table if not exists public.mode_scores (
  board text not null,
  player_id uuid not null references public.players(id) on delete cascade,
  name text not null,
  value integer not null,
  car integer not null default 0,
  avatar integer not null default 0,
  ghost jsonb,
  updated_at timestamptz not null default now(),
  primary key (board, player_id)
);
create index if not exists mode_scores_board_value on public.mode_scores (board, value);
alter table public.mode_scores enable row level security;
drop policy if exists "mode_scores readable" on public.mode_scores;
create policy "mode_scores readable" on public.mode_scores for select to anon, authenticated using (true);
revoke insert, update, delete on public.mode_scores from anon, authenticated;

-- puesto de un jugador en una tabla de modo (sv: más metros primero; fp: menos tiempo primero)
create or replace function public.mode_rank(p_board text, p_id uuid)
returns json language sql stable security definer set search_path = public as $$
  with me as (select value, updated_at from public.mode_scores where board = p_board and player_id = p_id)
  select case when (select count(*) from me) = 0 then
    json_build_object('rank', null, 'total', (select count(*) from public.mode_scores where board = p_board))
  else json_build_object(
    'rank', 1 + (select count(*) from public.mode_scores s, me where s.board = p_board and (
      (p_board like 'sv%' and (s.value > me.value or (s.value = me.value and s.updated_at < me.updated_at))) or
      (p_board not like 'sv%' and (s.value < me.value or (s.value = me.value and s.updated_at < me.updated_at))))),
    'total', (select count(*) from public.mode_scores where board = p_board),
    'value', (select value from me))
  end
$$;

create or replace function public.mode_submit(p_id uuid, p_secret text, p_board text, p_value integer, p_car integer, p_avatar integer, p_ghost jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; d text := to_char((now() at time zone 'Europe/Madrid')::date, 'YYYYMMDD'); sv boolean;
begin
  select * into v from public.players where id = p_id;
  if not found then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  if p_board <> ('sv' || d) and p_board <> ('fp' || d) then return json_build_object('ok', false, 'error', 'track'); end if;
  sv := p_board like 'sv%';
  if sv and (p_value < 1 or p_value > 200000) then return json_build_object('ok', false, 'error', 'value'); end if;
  if not sv and (p_value < 8000 or p_value > 600000) then return json_build_object('ok', false, 'error', 'time'); end if;
  if not sv and (p_ghost is null or jsonb_typeof(p_ghost) <> 'array' or length(p_ghost::text) > 90000) then
    return json_build_object('ok', false, 'error', 'ghost');
  end if;
  insert into public.mode_scores (board, player_id, name, value, car, avatar, ghost, updated_at)
  values (p_board, p_id, v.name, p_value, greatest(0, least(coalesce(p_car, 0), 255)), greatest(0, least(coalesce(p_avatar, 0), 2000000)),
          case when sv then null else p_ghost end, now())
  on conflict (board, player_id) do update
    set value = excluded.value, car = excluded.car, avatar = excluded.avatar, ghost = excluded.ghost, name = excluded.name, updated_at = now()
    where (sv and public.mode_scores.value < excluded.value) or (not sv and public.mode_scores.value > excluded.value);
  return (select (public.mode_rank(p_board, p_id)::jsonb || '{"ok":true}'::jsonb)::json);
end $$;

revoke all on function public.mode_rank(text, uuid) from public;
revoke all on function public.mode_submit(uuid, text, text, integer, integer, integer, jsonb) from public;
grant execute on function public.mode_rank(text, uuid) to anon, authenticated;
grant execute on function public.mode_submit(uuid, text, text, integer, integer, integer, jsonb) to anon, authenticated;
