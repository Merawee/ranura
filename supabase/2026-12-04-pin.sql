-- 2026-12-04, a petición del usuario: PIN de 4 números para entrar en una cuenta por su nombre.
-- Antes de ejecutar: copia en backups/scores-2026-12-04-pin.json. Solo añade una tabla y funciones; no toca filas.
-- El PIN va en una tabla aparte, sin acceso público, cifrado con bcrypt. 5 fallos seguidos bloquean
-- la cuenta 15 min (y el doble cada 5 fallos más, hasta 24 h); acertar pone el contador a cero.

create table if not exists public.player_pins (
  player_id uuid primary key references public.players(id) on delete cascade,
  pin_hash text not null,
  fails integer not null default 0,
  lock_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.player_pins enable row level security;   -- sin políticas: solo por RPC
revoke all on public.player_pins from anon, authenticated;

-- ¿Tiene ya PIN esta cuenta? (solo el propio dispositivo)
create or replace function public.has_pin(p_id uuid, p_secret text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from public.players where id = p_id) then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  return json_build_object('ok', true, 'pin', exists (select 1 from public.player_pins where player_id = p_id));
end $$;

-- Crear el PIN (desde un dispositivo de la cuenta). Para cambiarlo hace falta el PIN actual.
create or replace function public.set_pin(p_id uuid, p_secret text, p_pin text, p_old text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare k public.player_pins;
begin
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then return json_build_object('ok', false, 'error', 'invalid'); end if;
  if not exists (select 1 from public.players where id = p_id) then return json_build_object('ok', false, 'error', 'noplayer'); end if;
  if not public._auth(p_id, p_secret) then return json_build_object('ok', false, 'error', 'auth'); end if;
  select * into k from public.player_pins where player_id = p_id for update;
  if found and (p_old is null or k.pin_hash <> crypt(p_old, k.pin_hash)) then
    return json_build_object('ok', false, 'error', 'old');
  end if;
  insert into public.player_pins (player_id, pin_hash) values (p_id, crypt(p_pin, gen_salt('bf', 8)))
  on conflict (player_id) do update set pin_hash = excluded.pin_hash, fails = 0, lock_until = null, updated_at = now();
  return json_build_object('ok', true);
end $$;

-- Entrar en una cuenta existente con su nombre y su PIN: el dispositivo queda autorizado
create or replace function public.login_by_name(p_name text, p_secret text, p_pin text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare v public.players; s public.saves; k public.player_pins;
begin
  if length(coalesce(p_secret, '')) < 32 then return json_build_object('ok', false, 'error', 'invalid'); end if;
  select * into v from public.players where lower(name) = lower(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')));
  if not found then return json_build_object('ok', false, 'error', 'none'); end if;
  select * into k from public.player_pins where player_id = v.id for update;
  if not found then return json_build_object('ok', false, 'error', 'nopin'); end if;
  if k.lock_until is not null and k.lock_until > now() then
    return json_build_object('ok', false, 'error', 'locked', 'wait', ceil(extract(epoch from k.lock_until - now()))::int);
  end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' or k.pin_hash <> crypt(p_pin, k.pin_hash) then
    update public.player_pins set fails = fails + 1,
      lock_until = case when (fails + 1) % 5 = 0
        then now() + least(interval '24 hours', interval '15 minutes' * power(2, (fails + 1) / 5 - 1)) else lock_until end
      where player_id = v.id returning * into k;
    if k.fails % 5 = 0 then
      return json_build_object('ok', false, 'error', 'locked', 'wait', ceil(extract(epoch from k.lock_until - now()))::int);
    end if;
    return json_build_object('ok', false, 'error', 'pin', 'left', 5 - k.fails % 5);
  end if;
  update public.player_pins set fails = 0, lock_until = null where player_id = v.id;
  insert into public.player_keys (player_id, secret_hash) values (v.id, public._hash(p_secret)) on conflict do nothing;
  -- como mucho 50 dispositivos por cuenta: se olvidan los más antiguos
  delete from public.player_keys pk where pk.player_id = v.id and pk.secret_hash not in
    (select secret_hash from public.player_keys where player_id = v.id order by created_at desc limit 50);
  select * into s from public.saves where player_id = v.id;
  return json_build_object('ok', true, 'id', v.id, 'name', v.name, 'avatar', v.avatar, 'data', s.data, 'rev', coalesce(s.rev, 0));
end $$;

-- La entrada antigua sin PIN deja de funcionar (las copias viejas del juego verán «no se pudo entrar»)
create or replace function public.login_by_name(p_name text, p_secret text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('ok', false, 'error', 'update')
$$;

revoke all on function public.has_pin(uuid, text) from public;
revoke all on function public.set_pin(uuid, text, text, text) from public;
revoke all on function public.login_by_name(text, text, text) from public;
grant execute on function public.has_pin(uuid, text) to anon, authenticated;
grant execute on function public.set_pin(uuid, text, text, text) to anon, authenticated;
grant execute on function public.login_by_name(text, text, text) to anon, authenticated;
