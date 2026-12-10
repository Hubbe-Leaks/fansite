-- =====================================================================
-- Leaks — recompensa suprema, parte 2: cor dos blocos do perfil (como o tema do perfil da Steam).
--
-- - Além do fundo da página (profile_bg), a pessoa escolhe a cor dos cards do perfil (profile_panel_bg).
-- - O site calcula a cor do texto, dos links e das bordas para manter o contraste (WCAG AA). null = padrão do tema.
-- - Mesma trava da 0013: só muda quem tem a recompensa "profile_background".
-- =====================================================================

alter table profiles add column profile_panel_bg text check (profile_panel_bg ~ '^#[0-9a-f]{6}$');

create or replace view public_profiles with (security_barrier = true) as
select id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified_at is not null as hubbe_verified,
       (suspended_until is not null and suspended_until > now()) as is_suspended,
       profile_bg,
       profile_panel_bg
from profiles
where banned_at is null;

create or replace function guard_profile_bg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if auth.uid() is null or current_setting('leaks.system', true) = 'on' then
        return new;
    end if;
    -- Escolher uma cor exige a recompensa suprema; voltar ao padrão (null) é sempre permitido.
    if ((new.profile_bg is not null and new.profile_bg is distinct from old.profile_bg)
        or (new.profile_panel_bg is not null and new.profile_panel_bg is distinct from old.profile_panel_bg))
        and not exists (select 1 from user_rewards where user_id = new.id and reward_id = 'profile_background') then
        raise exception 'Fundo do perfil ainda não desbloqueado';
    end if;
    return new;
end;
$$;

drop trigger profiles_guard_bg on profiles;
create trigger profiles_guard_bg before update of profile_bg, profile_panel_bg on profiles
    for each row execute function guard_profile_bg();
