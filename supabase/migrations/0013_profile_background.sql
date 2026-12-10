-- =====================================================================
-- Leaks — recompensa suprema: cor de fundo da página de perfil inteira.
--
-- - Desbloqueia ao completar a coleção: TODAS as insígnias (decidido pela usuária em 10/12/2026).
-- - A pessoa escolhe qualquer cor (#rrggbb); a grade do hotel continua por cima, tingida. null = fundo padrão.
-- - Só muda quem tem a recompensa (trigger abaixo); o servidor (service role / SQL) pode tudo.
-- =====================================================================

alter table rewards drop constraint rewards_kind_check;
alter table rewards add constraint rewards_kind_check
    check (kind in ('nick_color', 'like_style', 'nickname_change', 'profile_background'));

insert into rewards (id, name, kind, value)
values ('profile_background', 'Fundo do perfil (recompensa suprema)', 'profile_background', null);

alter table profiles add column profile_bg text check (profile_bg ~ '^#[0-9a-f]{6}$');

-- Visão pública: mesmas colunas + a cor de fundo no fim (create or replace só permite acrescentar).
create or replace view public_profiles with (security_barrier = true) as
select id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified_at is not null as hubbe_verified,
       (suspended_until is not null and suspended_until > now()) as is_suspended,
       profile_bg
from profiles
where banned_at is null;

-- Guarda: trocar a cor de fundo exige a recompensa (remover, voltando ao padrão, é sempre permitido).
create function guard_profile_bg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null or current_setting('leaks.system', true) = 'on' then
        return new;
    end if;
    if new.profile_bg is not null and new.profile_bg is distinct from old.profile_bg and not exists (
        select 1 from user_rewards where user_id = new.id and reward_id = 'profile_background'
    ) then
        raise exception 'Fundo do perfil ainda não desbloqueado';
    end if;
    return new;
end;
$$;
create trigger profiles_guard_bg before update of profile_bg on profiles for each row execute function guard_profile_bg();

-- Coleção completa (todas as insígnias, sem as retiradas) libera a recompensa suprema.
create function grant_supreme_reward() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(distinct ub.badge_id) from user_badges ub where ub.user_id = new.user_id and ub.revoked_at is null)
        >= (select count(*) from badges) then
        insert into user_rewards (user_id, reward_id) values (new.user_id, 'profile_background') on conflict do nothing;
    end if;
    return new;
end;
$$;
create trigger user_badges_supreme_reward after insert on user_badges for each row execute function grant_supreme_reward();

-- Quem já tem a coleção completa recebe agora.
insert into user_rewards (user_id, reward_id)
select ub.user_id, 'profile_background'
from user_badges ub
where ub.revoked_at is null
group by ub.user_id
having count(distinct ub.badge_id) >= (select count(*) from badges)
on conflict do nothing;
