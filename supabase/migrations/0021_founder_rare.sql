-- Fundador vira insígnia rara (fora de Bronze/Prata/Ouro) e só para as 50 primeiras contas criadas.
-- Raras não contam para as cores do nick nem para a coleção completa (só as 50 primeiras pessoas poderiam completá-la).

update badges set tier = 'rare', description = 'Estar entre as 50 primeiras contas criadas' where id = 'founder';

create or replace function grant_founder() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(*) from profiles where created_at <= new.created_at) <= 50 then
        perform grant_badge(new.id, 'founder');
    end if;
    return new;
end;
$$;

-- Coleção completa = insígnias Bronze, Prata e Ouro (sem Verificado, que depende do Hubbe, e sem as raras).
create or replace function grant_supreme_reward() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(distinct ub.badge_id) from user_badges ub join badges b on b.id = ub.badge_id
        where ub.user_id = new.user_id and ub.revoked_at is null and ub.badge_id <> 'verified' and b.tier <> 'rare')
        >= (select count(*) from badges where id <> 'verified' and tier <> 'rare') then
        insert into user_rewards (user_id, reward_id) values (new.user_id, 'profile_background') on conflict do nothing;
    end if;
    return new;
end;
$$;

-- Fundador só fica com as 50 primeiras contas; quem perdeu a insígnia perde a curtida Fundador ligada a ela.
delete from user_badges
where badge_id = 'founder' and user_id not in (select id from profiles order by created_at limit 50);
delete from user_rewards ur
where ur.reward_id = 'like_founder'
    and not exists (select 1 from user_badges ub where ub.user_id = ur.user_id and ub.badge_id = 'founder' and ub.revoked_at is null);

-- Cores que só tinham sido liberadas porque Fundador contava como Ouro: retira quem não cumpre nem a regra antiga
-- (2 Ouro) nem a nova (1 Ouro + 2 Prata ou Ouro); o recálculo abaixo devolve a quem tiver direito.
with counts as (
    select ub.user_id,
        count(*) filter (where b.tier = 'gold') as gold,
        count(*) filter (where b.tier in ('silver', 'gold')) as silver_or_gold
    from user_badges ub join badges b on b.id = ub.badge_id
    where ub.revoked_at is null
    group by ub.user_id
)
delete from user_rewards ur
where (ur.reward_id = 'color_gradient'
        and not exists (select 1 from counts c where c.user_id = ur.user_id and (c.gold >= 2 or (c.gold >= 1 and c.silver_or_gold >= 3))))
    or (ur.reward_id = 'color_glow'
        and not exists (select 1 from counts c where c.user_id = ur.user_id and c.silver_or_gold >= 2));

select evaluate_progress(id) from profiles;

-- Quem estava usando uma cor que perdeu volta para a melhor cor que ainda tem liberada.
select set_config('leaks.system', 'on', true);
update profiles p
set nick_color = case
    when exists (select 1 from user_rewards ur where ur.user_id = p.id and ur.reward_id = 'color_glow') then 'glow'::nick_color
    when exists (select 1 from user_rewards ur where ur.user_id = p.id and ur.reward_id = 'color_custom') then 'custom'::nick_color
    else 'default'::nick_color
end
where (p.nick_color = 'gradient' and not exists (select 1 from user_rewards ur where ur.user_id = p.id and ur.reward_id = 'color_gradient'))
    or (p.nick_color = 'glow' and not exists (select 1 from user_rewards ur where ur.user_id = p.id and ur.reward_id = 'color_glow'));
select set_config('leaks.system', 'off', true);

insert into user_rewards (user_id, reward_id)
select ub.user_id, 'profile_background'
from user_badges ub join badges b on b.id = ub.badge_id
where ub.revoked_at is null and ub.badge_id <> 'verified' and b.tier <> 'rare'
group by ub.user_id
having count(distinct ub.badge_id) >= (select count(*) from badges where id <> 'verified' and tier <> 'rare')
on conflict do nothing;
