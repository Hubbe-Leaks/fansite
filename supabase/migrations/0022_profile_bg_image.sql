-- Recompensa suprema: além da cor, uma imagem de fundo na página do perfil (os blocos continuam só com cor).
-- O arquivo fica em profile-media/<id>/background-<uuid>.webp, como a foto e o banner.

alter table profiles add column profile_bg_path text
    check (profile_bg_path ~ ('^' || id::text || '/background-[0-9a-f-]{36}\.webp$'));

create or replace view public_profiles with (security_barrier = true) as
select id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified_at is not null as hubbe_verified,
       (suspended_until is not null and suspended_until > now()) as is_suspended,
       profile_bg,
       profile_panel_bg,
       profile_bg_path
from profiles
where banned_at is null;

-- Cor de fundo, cor dos blocos ou imagem de fundo só mudam para quem tem a recompensa suprema (tirar é sempre liberado).
create or replace function guard_profile_bg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null or current_setting('leaks.system', true) = 'on' then
        return new;
    end if;
    if ((new.profile_bg is not null and new.profile_bg is distinct from old.profile_bg)
        or (new.profile_panel_bg is not null and new.profile_panel_bg is distinct from old.profile_panel_bg)
        or (new.profile_bg_path is not null and new.profile_bg_path is distinct from old.profile_bg_path))
        and not exists (select 1 from user_rewards where user_id = new.id and reward_id = 'profile_background') then
        raise exception 'Fundo do perfil ainda não desbloqueado';
    end if;
    return new;
end;
$$;

drop trigger profiles_guard_bg on profiles;
create trigger profiles_guard_bg before update of profile_bg, profile_panel_bg, profile_bg_path on profiles
    for each row execute function guard_profile_bg();

-- Conta excluída → foto, banner e imagem de fundo vão para a fila de limpeza do Storage.
create or replace function queue_profile_files() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into storage_cleanup_queue (bucket, path)
    select 'profile-media', p from unnest(array[old.avatar_path, old.banner_path, old.profile_bg_path]) as p where p is not null
    on conflict do nothing;
    return old;
end;
$$;
