-- Insígnias da v1 (decidido em 15/12/2026, docs/insignias-pendencias-v1.pdf):
-- coleção completa sem Verificado (fora da v1); Fundador para as 500 primeiras contas; Sempre por aqui conta dias seguidos
-- com interação; Recém-chegado depois das 24 h de carência; novas regras das cores do nick, com o primeiro degrau rápido
-- (2 Bronze), o segundo de médio prazo (2 Prata ou Ouro) e o máximo exigente sem depender de 1 ano de conta (1 Ouro + 2 Prata/Ouro).

alter table profiles add column last_active_on date;

-- Registra o dia de atividade (horário de Brasília) e mantém a sequência de dias seguidos.
-- Ao chegar em 30 dias, recalcula o progresso para conceder "Sempre por aqui".
create function register_activity(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    today date := (now() at time zone 'America/Sao_Paulo')::date;
    p profiles;
    streak int;
begin
    if p_user is null then
        return;
    end if;
    select * into p from profiles where id = p_user;
    if not found or p.last_active_on = today then
        return;
    end if;
    streak := case when p.last_active_on = today - 1 then p.login_streak + 1 else 1 end;
    perform set_config('leaks.system', 'on', true);
    update profiles set login_streak = streak, last_active_on = today where id = p_user;
    perform set_config('leaks.system', 'off', true);
    if streak >= 30 then
        perform evaluate_progress(p_user);
    end if;
end;
$$;

-- Gatilho de atividade: quem comenta, curte, reposta, vota ou publica com perfil.
create function on_activity() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if tg_table_name in ('comments', 'posts') then
        perform register_activity(new.author_id);
    else
        perform register_activity(new.user_id);
    end if;
    return new;
end;
$$;
create trigger comments_activity after insert on comments for each row execute function on_activity();
create trigger post_likes_activity after insert on post_likes for each row execute function on_activity();
create trigger comment_likes_activity after insert on comment_likes for each row execute function on_activity();
create trigger reposts_activity after insert on reposts for each row execute function on_activity();
create trigger poll_votes_activity after insert on poll_votes for each row execute function on_activity();
create trigger posts_activity after insert on posts for each row when (not new.is_anonymous) execute function on_activity();

-- Recalcula insígnias e recompensas. Igual à versão anterior, mais: Recém-chegado depois da carência de 24 h
-- e as novas regras das cores do nick.
create or replace function evaluate_progress(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    p profiles;
    comment_total int;
    likes_given int;
    likes_received int;
    profile_posts int;
    bronze int;
    silver_or_gold int;
    gold int;
begin
    select * into p from profiles where id = p_user;
    if not found or p.created_at > now() - interval '24 hours' or p.banned_at is not null
        or (p.suspended_until is not null and p.suspended_until > now()) then
        return;
    end if;

    select count(*) into comment_total from (
        select date_trunc('day', created_at) as day, row_number() over (partition by date_trunc('day', created_at) order by created_at) as n
        from comments where author_id = p_user and removed_at is null and char_length(body) >= 10
    ) c where c.n <= 50;

    select count(*) into likes_given from (
        select row_number() over (partition by date_trunc('day', first_liked_at) order by first_liked_at) as n
        from like_ledger where user_id = p_user
    ) l where l.n <= 200;

    select count(*) into likes_received from comment_likes cl join comments c on c.id = cl.comment_id where c.author_id = p_user;
    select count(*) into profile_posts from posts where author_id = p_user and not is_anonymous and status = 'approved';

    perform grant_badge(p_user, 'newcomer');
    if comment_total >= 1 then perform grant_badge(p_user, 'first_word'); end if;
    if comment_total >= 50 then perform grant_badge(p_user, 'gossip'); end if;
    if comment_total >= 500 then perform grant_badge(p_user, 'sharp_tongue'); end if;
    if likes_given >= 100 then perform grant_badge(p_user, 'nervous_finger'); end if;
    if likes_given >= 1000 then perform grant_badge(p_user, 'hotel_heart'); end if;
    if likes_received >= 100 then perform grant_badge(p_user, 'popular'); end if;
    if profile_posts >= 1 then perform grant_badge(p_user, 'reporter'); end if;
    if profile_posts >= 20 then perform grant_badge(p_user, 'correspondent'); end if;
    if p.login_streak >= 30 then perform grant_badge(p_user, 'always_here'); end if;
    if p.created_at <= now() - interval '1 year' then perform grant_badge(p_user, 'veteran'); end if;

    select count(*) filter (where b.tier = 'bronze'), count(*) filter (where b.tier in ('silver', 'gold')), count(*) filter (where b.tier = 'gold')
    into bronze, silver_or_gold, gold
    from user_badges ub join badges b on b.id = ub.badge_id where ub.user_id = p_user and ub.revoked_at is null;

    if bronze >= 2 then insert into user_rewards values (p_user, 'color_custom') on conflict do nothing; end if;
    if silver_or_gold >= 2 then insert into user_rewards values (p_user, 'color_glow') on conflict do nothing; end if;
    if gold >= 1 and silver_or_gold >= 3 then insert into user_rewards values (p_user, 'color_gradient') on conflict do nothing; end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'nervous_finger') then
        insert into user_rewards values (p_user, 'like_blue_heart') on conflict do nothing;
    end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'scoop') then
        insert into user_rewards values (p_user, 'like_leak_magnifier') on conflict do nothing;
    end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'hotel_heart') then
        insert into user_rewards values (p_user, 'like_animated') on conflict do nothing;
    end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'founder') then
        insert into user_rewards values (p_user, 'like_founder') on conflict do nothing;
    end if;
    perform set_config('leaks.system', 'on', true);
    update profiles set nickname_changes_left = greatest(nickname_changes_left, silver_or_gold) where id = p_user;
    perform set_config('leaks.system', 'off', true);
end;
$$;
revoke all on function evaluate_progress(uuid) from public, anon, authenticated;
revoke all on function register_activity(uuid) from public, anon, authenticated;

-- Coleção completa = todas as insígnias da v1 (sem Verificado, que depende da integração com o Hubbe).
create or replace function grant_supreme_reward() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(distinct ub.badge_id) from user_badges ub where ub.user_id = new.user_id and ub.revoked_at is null and ub.badge_id <> 'verified')
        >= (select count(*) from badges where id <> 'verified') then
        insert into user_rewards (user_id, reward_id) values (new.user_id, 'profile_background') on conflict do nothing;
    end if;
    return new;
end;
$$;

-- Fundador: as 500 primeiras contas criadas (equipe incluída), na hora do cadastro.
create function grant_founder() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(*) from profiles where created_at <= new.created_at) <= 500 then
        perform grant_badge(new.id, 'founder');
    end if;
    return new;
end;
$$;
create trigger profiles_founder after insert on profiles for each row execute function grant_founder();

-- Contas que já existem: Fundador para as 500 primeiras e recálculo de todas (cores e coleção com as regras novas).
insert into user_badges (user_id, badge_id)
select id, 'founder' from (select id from profiles order by created_at limit 500) first_accounts
on conflict do nothing;

select evaluate_progress(id) from profiles;

insert into user_rewards (user_id, reward_id)
select ub.user_id, 'profile_background'
from user_badges ub
where ub.revoked_at is null and ub.badge_id <> 'verified'
group by ub.user_id
having count(distinct ub.badge_id) >= (select count(*) from badges where id <> 'verified')
on conflict do nothing;
