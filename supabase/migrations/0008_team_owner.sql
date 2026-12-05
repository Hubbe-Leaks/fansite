-- =====================================================================
-- Leaks — tela "Equipe" e conta oficial (dona do site).
--
-- Regras:
-- - Só a CONTA OFICIAL (is_owner) concede ou retira acesso ao painel e publica posts LEAK.
-- - Os demais admins/editores moderam: aprovam e reprovam publicações, resolvem denúncias.
-- - Ninguém se promove sozinho, nem um admin promove outro: a troca de papel passa por set_member_role,
--   que confere se quem chama é a conta oficial. A marca is_owner só muda pelo servidor (service role / SQL).
-- =====================================================================

alter table profiles add column is_owner boolean not null default false;

-- No máximo UMA conta oficial.
create unique index profiles_single_owner on profiles (is_owner) where is_owner;

-- A conta oficial é o perfil "Leaks" (admin) que já publica os posts LEAK.
update profiles set is_owner = true where lower(nickname) = 'leaks' and role = 'admin';

create function current_user_is_owner() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from profiles where id = auth.uid() and is_owner and role = 'admin' and banned_at is null);
$$;
revoke all on function current_user_is_owner() from public, anon;
grant execute on function current_user_is_owner() to authenticated;

-- ---------------------------------------------------------------------
-- Guarda dos perfis: papel e conta oficial deixam de poder ser trocados por qualquer admin.
-- ---------------------------------------------------------------------
create or replace function guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    -- Servidor (service role / SQL do painel do Supabase) e funções internas podem tudo.
    if auth.uid() is null or current_setting('leaks.system', true) = 'on' then
        return new;
    end if;
    -- A marca de conta oficial só muda pelo servidor.
    if new.is_owner is distinct from old.is_owner then
        raise exception 'Campo não pode ser alterado pelo usuário';
    end if;
    -- Papel: só via set_member_role (que liga leaks.team = on depois de conferir a conta oficial).
    if new.role <> old.role and current_setting('leaks.team', true) is distinct from 'on' then
        raise exception 'Só a conta oficial Leaks pode mudar o acesso da equipe';
    end if;
    if current_role_is_admin() then
        return new;
    end if;
    if new.banned_at is distinct from old.banned_at
        or new.suspended_until is distinct from old.suspended_until
        or new.hubbe_verified_at is distinct from old.hubbe_verified_at
        or new.login_streak <> old.login_streak then
        raise exception 'Campo não pode ser alterado pelo usuário';
    end if;
    if new.nickname <> old.nickname then
        if old.nickname_changes_left <= 0 then
            raise exception 'Sem trocas de apelido disponíveis';
        end if;
        new.nickname_changes_left := old.nickname_changes_left - 1;
    elsif new.nickname_changes_left <> old.nickname_changes_left then
        raise exception 'Campo não pode ser alterado pelo usuário';
    end if;
    -- Trocar o tipo ou as cores escolhidas exige a recompensa correspondente (custom/gradient).
    if (new.nick_color <> old.nick_color
        or new.nick_color_from is distinct from old.nick_color_from
        or new.nick_color_to is distinct from old.nick_color_to)
        and new.nick_color <> 'default' and not exists (
        select 1 from user_rewards ur join rewards r on r.id = ur.reward_id
        where ur.user_id = new.id and r.kind = 'nick_color' and r.value = new.nick_color::text
    ) then
        raise exception 'Cor do nick ainda não desbloqueada';
    end if;
    if new.like_style <> old.like_style and new.like_style <> 'default' and not exists (
        select 1 from user_rewards ur join rewards r on r.id = ur.reward_id
        where ur.user_id = new.id and r.kind = 'like_style' and r.value = new.like_style::text
    ) then
        raise exception 'Estilo de curtida ainda não desbloqueado';
    end if;
    return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Conceder / retirar acesso (tela Equipe). Só a conta oficial; registra no log.
-- ---------------------------------------------------------------------
create function set_member_role(p_profile_id uuid, p_role user_role) returns void
language plpgsql security definer set search_path = public as $$
declare
    target profiles;
begin
    if not current_user_is_owner() then
        raise exception 'Só a conta oficial Leaks pode mudar o acesso da equipe';
    end if;
    select * into target from profiles where id = p_profile_id for update;
    if target.id is null then
        raise exception 'Conta não encontrada';
    end if;
    if target.is_owner then
        raise exception 'O acesso da conta oficial não pode ser alterado';
    end if;
    if target.banned_at is not null then
        raise exception 'Conta banida não pode receber acesso';
    end if;
    if target.role = p_role then
        return;
    end if;

    perform set_config('leaks.team', 'on', true);
    update profiles set role = p_role where id = p_profile_id;
    perform set_config('leaks.team', 'off', true);

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), case when p_role = 'member' then 'access_revoked' else 'access_granted' end, 'profile', target.id,
            '@' || target.nickname);
end;
$$;
revoke all on function set_member_role(uuid, user_role) from public, anon;
grant execute on function set_member_role(uuid, user_role) to authenticated;

-- ---------------------------------------------------------------------
-- Post LEAK: agora só a conta oficial publica (e publica como ela mesma).
-- ---------------------------------------------------------------------
create or replace function create_leak_post(
    p_slug text,
    p_title text,
    p_body text,
    p_category post_category,
    p_publish_at timestamptz default null,
    p_teaser_until timestamptz default null,
    p_calendar_date date default null,
    p_calendar_type calendar_type default null,
    p_calendar_title text default null
) returns text
language plpgsql security definer set search_path = public as $$
declare
    new_post posts;
begin
    if not current_user_is_owner() then
        raise exception 'Só a conta oficial Leaks pode publicar posts LEAK';
    end if;
    if p_publish_at is not null and p_publish_at < now() - interval '1 minute' then
        raise exception 'A data de publicação precisa ser no futuro';
    end if;
    if p_teaser_until is not null and p_teaser_until <= coalesce(p_publish_at, now()) then
        raise exception 'A revelação precisa ser depois da publicação';
    end if;

    insert into posts (slug, title, body, category, is_anonymous, author_id, status, is_leak,
                       scheduled_at, teaser_until, approved_at)
    values (p_slug, p_title, p_body, p_category, false, auth.uid(), 'approved', true,
            p_publish_at, p_teaser_until, now())
    returning * into new_post;

    if p_calendar_date is not null and p_calendar_type is not null then
        insert into calendar_dates (post_id, date, type, title)
        values (new_post.id, p_calendar_date, p_calendar_type, coalesce(nullif(btrim(p_calendar_title), ''), coalesce(p_title, left(p_body, 60))));
    end if;

    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), case when p_publish_at is not null then 'scheduled' else 'approved' end, 'post', new_post.id,
            moderation_label(new_post));
    return new_post.slug;
end;
$$;
