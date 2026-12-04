-- =====================================================================
-- Leaks — schema inicial (Supabase / PostgreSQL)
-- Regra principal: publicação anônima NUNCA guarda autor, IP ou sessão.
-- Rode com: supabase db push   (ou cole no SQL Editor do painel)
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists unaccent;
create extension if not exists pg_trgm;
-- pg_cron: habilite em Database > Extensions antes de rodar a parte final.
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type user_role as enum ('member', 'editor', 'admin');
create type post_category as enum ('event', 'controversy', 'bug', 'rare', 'featured_room', 'other');
create type post_status as enum ('new', 'in_review', 'approved', 'rejected');
create type rejection_reason as enum ('personal_data', 'offense', 'spam', 'off_topic', 'illegible_image');
create type badge_tier as enum ('bronze', 'silver', 'gold');
create type calendar_type as enum ('rare', 'launch', 'event', 'meeting');
-- Níveis de nick colorido: custom = cor sólida; glow = cor sólida com brilho; gradient = duas cores com brilho (máxima).
create type nick_color as enum ('default', 'blue', 'mint', 'special', 'staff', 'custom', 'glow', 'gradient');
create type like_style as enum ('default', 'blue_heart', 'leak_magnifier', 'animated', 'founder');
create type sanction_type as enum ('notice', 'warning', 'suspension', 'ban');

-- ---------------------------------------------------------------------
-- Perfis (1:1 com auth.users)
-- ---------------------------------------------------------------------
create table profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    nickname text not null check (nickname ~ '^[A-Za-z0-9._-]{3,20}$'),
    nick_color nick_color not null default 'default',
    -- Cores escolhidas (#RRGGBB). O site ajusta o tom por tema para manter contraste 4.5:1.
    nick_color_from text check (nick_color_from ~ '^#[0-9a-fA-F]{6}$'),
    nick_color_to text check (nick_color_to ~ '^#[0-9a-fA-F]{6}$'),
    like_style like_style not null default 'default',
    -- Foto e banner (livres para todos). Caminho no bucket profile-media, gravado só pelo servidor
    -- depois do sharp: <id>/avatar-<uuid>.webp e <id>/banner-<uuid>.webp.
    avatar_path text check (avatar_path ~ ('^' || id::text || '/avatar-[0-9a-f-]{36}\.webp$')),
    banner_path text check (banner_path ~ ('^' || id::text || '/banner-[0-9a-f-]{36}\.webp$')),
    role user_role not null default 'member',
    nickname_changes_left int not null default 1,
    hubbe_nickname text,
    hubbe_motto text,
    hubbe_verified_at timestamptz,
    suspended_until timestamptz,
    banned_at timestamptz,
    login_streak int not null default 0,
    last_seen_on date,
    created_at timestamptz not null default now(),
    constraint nick_paint_matches_kind check (
        (nick_color in ('custom', 'glow') and nick_color_from is not null and nick_color_to is null)
        or (nick_color = 'gradient' and nick_color_from is not null and nick_color_to is not null)
        or (nick_color not in ('custom', 'glow', 'gradient') and nick_color_from is null and nick_color_to is null)
    )
);
create unique index profiles_nickname_key on profiles (lower(nickname));

-- Cria o perfil quando a conta é criada (o apelido vem em raw_user_meta_data).
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into profiles (id, nickname) values (new.id, new.raw_user_meta_data ->> 'nickname');
    return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- Papel do usuário logado (usado pelas políticas RLS).
create function current_role_is_staff() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from profiles where id = auth.uid() and role in ('editor', 'admin'));
$$;

create function current_role_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------
-- Publicações
-- ---------------------------------------------------------------------
create table posts (
    id uuid primary key default gen_random_uuid(),
    slug text not null unique,
    title text check (char_length(title) <= 120),
    body text not null check (char_length(body) between 1 and 2000),
    category post_category not null,
    -- Anônima: is_anonymous = true e author_id SEMPRE nulo.
    -- Com perfil cuja conta foi excluída: is_anonymous = false e author_id nulo ("Conta excluída").
    is_anonymous boolean not null,
    author_id uuid references profiles (id) on delete set null,
    reply_to_id uuid references posts (id) on delete set null,
    status post_status not null default 'new',
    rejection_reason rejection_reason,
    is_leak boolean not null default false,
    is_pinned boolean not null default false,
    scheduled_at timestamptz,          -- posts LEAK: só aparecem a partir desta hora
    teaser_until timestamptz,          -- posts LEAK: conteúdo escondido até esta hora
    tracking_code_hash text unique,    -- só anônimas: sha256 do código HL-XXXX
    submitted_at timestamptz not null default now(),
    approved_at timestamptz,           -- é o horário exibido nas anônimas
    search tsvector generated always as (
        to_tsvector('portuguese', coalesce(title, '') || ' ' || body)
    ) stored,
    constraint anonymous_has_no_author check (not is_anonymous or author_id is null),
    constraint anonymous_is_not_leak check (not (is_anonymous and is_leak))
);
create index posts_feed_idx on posts (status, approved_at desc);
create index posts_reply_idx on posts (reply_to_id);
create index posts_author_idx on posts (author_id);
create index posts_search_idx on posts using gin (search);
create index posts_trgm_idx on posts using gin (body gin_trgm_ops);

-- Depois de aprovada, a publicação não pode ser editada (nem pela equipe) e o modo nunca muda.
create function guard_post_update() returns trigger language plpgsql as $$
begin
    if new.is_anonymous <> old.is_anonymous or new.author_id is distinct from old.author_id and new.author_id is not null then
        raise exception 'O modo da publicação (perfil/anônimo) não pode ser alterado';
    end if;
    if old.status = 'approved' and (new.title is distinct from old.title or new.body <> old.body) then
        raise exception 'Publicações aprovadas não podem ser editadas';
    end if;
    if new.status = 'approved' and old.status <> 'approved' then
        new.approved_at := now();
    end if;
    return new;
end;
$$;
create trigger posts_guard_update before update on posts for each row execute function guard_post_update();

create table post_images (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references posts (id) on delete cascade,
    storage_path text not null,        -- nome aleatório, gerado no servidor
    width int not null,
    height int not null,
    alt text not null default '',
    position smallint not null default 0
);
create index post_images_post_idx on post_images (post_id);

-- ---------------------------------------------------------------------
-- Comentários, curtidas e denúncias
-- ---------------------------------------------------------------------
create table comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references posts (id) on delete cascade,
    parent_id uuid references comments (id) on delete cascade,
    author_id uuid references profiles (id) on delete set null,
    body text not null check (char_length(body) between 1 and 1000),
    is_hidden boolean not null default false,
    created_at timestamptz not null default now(),
    removed_at timestamptz
);
create index comments_post_idx on comments (post_id, created_at);

-- Só um nível de resposta.
create function guard_comment_depth() returns trigger language plpgsql as $$
begin
    if new.parent_id is not null and exists (select 1 from comments where id = new.parent_id and parent_id is not null) then
        raise exception 'Só é possível responder a comentários de primeiro nível';
    end if;
    return new;
end;
$$;
create trigger comments_guard_depth before insert on comments for each row execute function guard_comment_depth();

create table post_likes (
    post_id uuid references posts (id) on delete cascade,
    user_id uuid references profiles (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (post_id, user_id)
);

create table comment_likes (
    comment_id uuid references comments (id) on delete cascade,
    user_id uuid references profiles (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (comment_id, user_id)
);

-- Histórico mínimo para as regras anti-farm (curtir/descurtir conta uma vez; 10 min por post).
create table like_ledger (
    post_id uuid references posts (id) on delete cascade,
    user_id uuid references profiles (id) on delete cascade,
    first_liked_at timestamptz not null default now(),
    last_toggled_at timestamptz not null default now(),
    primary key (post_id, user_id)
);

-- "Última curtida" de cada post. style <> 'default' = super curtida, que só outra super substitui.
create table post_last_like (
    post_id uuid primary key references posts (id) on delete cascade,
    user_id uuid references profiles (id) on delete set null,
    style like_style not null default 'default',
    liked_at timestamptz not null default now()
);

-- Super curtidas (estilo Discord Nitro): limite diário por pessoa, uma por post.
-- Escrita só pela função give_super_like (security definer).
create table super_likes (
    user_id uuid references profiles (id) on delete cascade,
    post_id uuid references posts (id) on delete cascade,
    style like_style not null check (style <> 'default'),
    created_at timestamptz not null default now(),
    primary key (user_id, post_id)
);
create index super_likes_user_day on super_likes (user_id, created_at);

create function on_post_like() returns trigger
language plpgsql security definer set search_path = public as $$
declare
    ledger like_ledger;
begin
    select * into ledger from like_ledger where post_id = new.post_id and user_id = new.user_id;
    if found and ledger.last_toggled_at > now() - interval '10 minutes' then
        raise exception 'Espere alguns minutos para curtir este post de novo';
    end if;
    insert into like_ledger (post_id, user_id) values (new.post_id, new.user_id)
    on conflict (post_id, user_id) do update set last_toggled_at = now();
    -- Curtida normal não apaga a super curtida que está em destaque.
    insert into post_last_like (post_id, user_id, liked_at) values (new.post_id, new.user_id, now())
    on conflict (post_id) do update set user_id = excluded.user_id, liked_at = excluded.liked_at
    where post_last_like.style = 'default';
    return new;
end;
$$;
create trigger post_likes_after_insert after insert on post_likes for each row execute function on_post_like();

-- Limite diário de super curtidas. O dia vira no horário de Brasília.
create function super_likes_left() returns int
language sql stable security definer set search_path = public as $$
    select greatest(0, 3 - count(*)::int)
    from super_likes
    where user_id = auth.uid()
      and (created_at at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date;
$$;

create function give_super_like(target_post uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
    uid uuid := auth.uid();
    chosen like_style;
begin
    if uid is null then
        raise exception 'Entre na sua conta para dar super curtidas';
    end if;
    -- O estilo já passou pela checagem de recompensa em guard_profile_update.
    select like_style into chosen from profiles where id = uid and banned_at is null;
    if chosen is null or chosen = 'default' then
        raise exception 'Escolha uma curtida personalizada no seu perfil';
    end if;
    -- Trava por pessoa: dois cliques ao mesmo tempo não passam do limite.
    perform pg_advisory_xact_lock(hashtext('super_like:' || uid::text));
    if super_likes_left() <= 0 then
        raise exception 'Suas super curtidas de hoje acabaram';
    end if;
    if not exists (select 1 from public_posts where id = target_post) then
        raise exception 'Publicação não encontrada';
    end if;
    insert into super_likes (user_id, post_id, style) values (uid, target_post, chosen);
    insert into post_likes (post_id, user_id) values (target_post, uid) on conflict do nothing;
    insert into post_last_like (post_id, user_id, style, liked_at) values (target_post, uid, chosen, now())
    on conflict (post_id) do update set user_id = excluded.user_id, style = excluded.style, liked_at = excluded.liked_at;
    return super_likes_left();
exception when unique_violation then
    raise exception 'Você já deu uma super curtida nesta publicação';
end;
$$;

revoke all on function give_super_like(uuid) from public;
grant execute on function give_super_like(uuid) to authenticated;
grant execute on function super_likes_left() to authenticated;

create table comment_reports (
    comment_id uuid references comments (id) on delete cascade,
    reporter_id uuid references profiles (id) on delete cascade,
    created_at timestamptz not null default now(),
    resolved_at timestamptz,
    primary key (comment_id, reporter_id)
);

-- Três denúncias escondem o comentário até a revisão.
create function on_comment_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if (select count(*) from comment_reports where comment_id = new.comment_id and resolved_at is null) >= 3 then
        update comments set is_hidden = true where id = new.comment_id;
    end if;
    return new;
end;
$$;
create trigger comment_reports_after_insert after insert on comment_reports for each row execute function on_comment_report();

-- ---------------------------------------------------------------------
-- Insígnias e recompensas
-- ---------------------------------------------------------------------
create table badges (
    id text primary key,
    name text not null,
    description text not null,
    tier badge_tier not null
);

create table user_badges (
    user_id uuid references profiles (id) on delete cascade,
    badge_id text references badges (id),
    earned_at timestamptz not null default now(),
    revoked_at timestamptz,
    primary key (user_id, badge_id)
);

create table rewards (
    id text primary key,
    name text not null,
    kind text not null check (kind in ('nick_color', 'like_style', 'nickname_change')),
    value text
);

create table user_rewards (
    user_id uuid references profiles (id) on delete cascade,
    reward_id text references rewards (id),
    unlocked_at timestamptz not null default now(),
    primary key (user_id, reward_id)
);

insert into badges (id, name, description, tier) values
    ('newcomer', 'Recém-chegado', 'Criar conta e confirmar o e-mail', 'bronze'),
    ('first_word', 'Primeira palavra', 'Primeiro comentário aprovado', 'bronze'),
    ('reporter', 'Repórter', 'Primeira publicação com perfil aprovada', 'bronze'),
    ('nervous_finger', 'Dedo nervoso', '100 curtidas dadas', 'bronze'),
    ('scoop', 'Furo de reportagem', 'Um dos 10 primeiros comentários num post LEAK', 'bronze'),
    ('gossip', 'Fofoqueiro', '50 comentários', 'silver'),
    ('popular', 'Popular', '100 curtidas recebidas nos seus comentários', 'silver'),
    ('correspondent', 'Correspondente', '20 publicações com perfil aprovadas', 'silver'),
    ('hotel_heart', 'Coração do hotel', '1.000 curtidas dadas', 'silver'),
    ('always_here', 'Sempre por aqui', 'Entrar no site 30 dias seguidos', 'silver'),
    ('sharp_tongue', 'Língua afiada', '500 comentários', 'gold'),
    ('veteran', 'Veterano', '1 ano de conta', 'gold'),
    ('founder', 'Fundador', 'Estar entre as 500 primeiras contas confirmadas', 'gold'),
    ('verified', 'Verificado', 'Vincular a conta do Hubbe', 'bronze');

insert into rewards (id, name, kind, value) values
    ('color_custom', 'Cor do nick livre', 'nick_color', 'custom'),
    ('color_glow', 'Nick brilhante', 'nick_color', 'glow'),
    ('color_gradient', 'Nick gradiente (recompensa máxima)', 'nick_color', 'gradient'),
    ('like_blue_heart', 'Curtida Coração azul', 'like_style', 'blue_heart'),
    ('like_leak_magnifier', 'Curtida Lupa LEAK', 'like_style', 'leak_magnifier'),
    ('like_animated', 'Curtida Confete', 'like_style', 'animated'),
    ('like_founder', 'Curtida Fundador', 'like_style', 'founder');

create function grant_badge(p_user uuid, p_badge text) returns void
language plpgsql security definer set search_path = public as $$
begin
    insert into user_badges (user_id, badge_id) values (p_user, p_badge) on conflict do nothing;
end;
$$;

-- Recalcula insígnias e recompensas de um usuário. Chamada pelos triggers abaixo.
-- Regras anti-farm: contas com menos de 24h não acumulam; banidos/suspensos não ganham;
-- comentários < 10 caracteres ou removidos não contam; limites diários de 50 comentários e 200 curtidas.
create function evaluate_progress(p_user uuid) returns void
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
    -- Publicações anônimas nunca contam: só is_anonymous = false.
    select count(*) into profile_posts from posts where author_id = p_user and not is_anonymous and status = 'approved';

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

    -- Recompensas
    select count(*) filter (where b.tier = 'bronze'), count(*) filter (where b.tier in ('silver', 'gold')), count(*) filter (where b.tier = 'gold')
    into bronze, silver_or_gold, gold
    from user_badges ub join badges b on b.id = ub.badge_id where ub.user_id = p_user and ub.revoked_at is null;

    -- Nível 1, cor do nick livre: 3 insígnias Bronze. Nível 2, nick brilhante: 2 Prata ou Ouro.
    -- Nível 3, nick gradiente (recompensa máxima): 2 insígnias Ouro.
    if bronze >= 3 then insert into user_rewards values (p_user, 'color_custom') on conflict do nothing; end if;
    if silver_or_gold >= 2 then insert into user_rewards values (p_user, 'color_glow') on conflict do nothing; end if;
    if gold >= 2 then insert into user_rewards values (p_user, 'color_gradient') on conflict do nothing; end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'nervous_finger') then
        insert into user_rewards values (p_user, 'like_blue_heart') on conflict do nothing;
    end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'scoop') then
        insert into user_rewards values (p_user, 'like_leak_magnifier') on conflict do nothing;
    end if;
    if exists (select 1 from user_badges where user_id = p_user and badge_id = 'hotel_heart') then
        insert into user_rewards values (p_user, 'like_animated') on conflict do nothing;
    end if;
    -- Trocas extras de apelido: uma por insígnia Prata ou Ouro (controle simples por contagem).
    perform set_config('leaks.system', 'on', true);
    update profiles set nickname_changes_left = greatest(nickname_changes_left, silver_or_gold) where id = p_user;
    perform set_config('leaks.system', 'off', true);
end;
$$;

create function on_comment_progress() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    -- "Furo de reportagem": um dos 10 primeiros comentários num post LEAK.
    if (select is_leak from posts where id = new.post_id)
        and (select count(*) from comments where post_id = new.post_id) <= 10 then
        perform grant_badge(new.author_id, 'scoop');
    end if;
    perform evaluate_progress(new.author_id);
    return new;
end;
$$;
create trigger comments_progress after insert on comments for each row execute function on_comment_progress();

create function on_like_progress() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform evaluate_progress(new.user_id);
    return new;
end;
$$;
create trigger post_likes_progress after insert on post_likes for each row execute function on_like_progress();

create function on_post_approved_progress() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.status = 'approved' and old.status <> 'approved' and not new.is_anonymous and new.author_id is not null then
        perform evaluate_progress(new.author_id);
    end if;
    return new;
end;
$$;
create trigger posts_progress after update on posts for each row execute function on_post_approved_progress();

-- ---------------------------------------------------------------------
-- Calendário, punições, auditoria, limite anônimo e notificações
-- ---------------------------------------------------------------------
create table calendar_dates (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references posts (id) on delete cascade,
    date date not null,
    type calendar_type not null,
    title text not null
);

create table sanctions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles (id) on delete cascade,
    type sanction_type not null,
    reason text not null,
    issued_by uuid references profiles (id) on delete set null,
    expires_at timestamptz,
    created_at timestamptz not null default now()
);

create table moderation_log (
    id bigint generated always as identity primary key,
    actor_id uuid references profiles (id) on delete set null,
    action text not null,
    target_type text not null,        -- 'post' | 'comment' | 'profile'
    target_id uuid,
    -- Para publicações anônimas o rótulo é sempre "Anônimo": nunca há autor para registrar.
    target_label text not null,
    created_at timestamptz not null default now()
);

-- Limite de envios anônimos por dispositivo. Guarda só um hash diário (sem IP, sem conta).
create table anonymous_rate_limits (
    device_hash text not null,
    day date not null default current_date,
    count int not null default 0,
    primary key (device_hash, day)
);

create table notifications (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references profiles (id) on delete cascade,
    kind text not null,               -- 'post_approved' | 'post_rejected' | 'reply' | 'badge' | 'sanction'
    payload jsonb not null default '{}',
    read_at timestamptz,
    created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Visão pública do feed (o front lê daqui, nunca de `posts` direto)
-- Esconde conteúdo de teaser, posts agendados e nunca expõe dados além do apelido.
-- ---------------------------------------------------------------------
create view public_posts with (security_barrier = true) as
select
    p.id,
    p.slug,
    p.title,
    case when p.teaser_until > now() then null else p.body end as body,
    p.category,
    p.is_anonymous,
    p.is_leak,
    p.is_pinned,
    p.teaser_until,
    p.reply_to_id,
    -- Anônimas exibem o horário da aprovação; LEAK agendados, o da publicação.
    greatest(p.approved_at, coalesce(p.scheduled_at, p.approved_at)) as published_at,
    case when p.is_anonymous then null else pr.id end as author_id,
    case when p.is_anonymous then null else pr.nickname end as author_nickname,
    case when p.is_anonymous then null else pr.nick_color end as author_nick_color,
    case when p.is_anonymous then null else pr.nick_color_from end as author_nick_color_from,
    case when p.is_anonymous then null else pr.nick_color_to end as author_nick_color_to,
    case when p.is_anonymous then null else pr.avatar_path end as author_avatar_path,
    case when p.is_anonymous then null else pr.role end as author_role,
    (not p.is_anonymous and p.author_id is null) as author_deleted,
    (select count(*) from post_likes l where l.post_id = p.id) as like_count,
    (select count(*) from comments c where c.post_id = p.id and not c.is_hidden and c.removed_at is null) as comment_count,
    (select count(*) from posts u where u.reply_to_id = p.id and u.status = 'approved') as update_count,
    p.search
from posts p
left join profiles pr on pr.id = p.author_id
where p.status = 'approved'
  and (p.scheduled_at is null or p.scheduled_at <= now());

grant select on public_posts to anon, authenticated;

-- Calendário público: datas de posts publicados e já revelados.
create view public_calendar_dates with (security_barrier = true) as
select d.id, d.date, d.type, d.title, p.slug as post_slug
from calendar_dates d
join posts p on p.id = d.post_id
where p.status = 'approved'
  and (p.scheduled_at is null or p.scheduled_at <= now())
  and (p.teaser_until is null or p.teaser_until <= now())
  and d.date >= current_date;

grant select on public_calendar_dates to anon, authenticated;

-- Perfil público: nunca e-mail, IP ou idade.
create view public_profiles with (security_barrier = true) as
select id, nickname, nick_color, nick_color_from, nick_color_to, avatar_path, banner_path, like_style, role, created_at, hubbe_nickname, hubbe_motto, hubbe_verified_at is not null as hubbe_verified,
       (suspended_until is not null and suspended_until > now()) as is_suspended
from profiles
where banned_at is null;

grant select on public_profiles to anon, authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table profiles enable row level security;
alter table posts enable row level security;
alter table post_images enable row level security;
alter table comments enable row level security;
alter table post_likes enable row level security;
alter table comment_likes enable row level security;
alter table like_ledger enable row level security;
alter table post_last_like enable row level security;
alter table super_likes enable row level security;
alter table comment_reports enable row level security;
alter table badges enable row level security;
alter table user_badges enable row level security;
alter table rewards enable row level security;
alter table user_rewards enable row level security;
alter table calendar_dates enable row level security;
alter table sanctions enable row level security;
alter table moderation_log enable row level security;
alter table anonymous_rate_limits enable row level security;  -- sem políticas: só service role
alter table notifications enable row level security;

-- profiles
create policy "dono lê o próprio perfil" on profiles for select using (id = auth.uid() or current_role_is_staff());
create policy "dono atualiza o próprio perfil" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin gerencia perfis" on profiles for all using (current_role_is_admin());

-- Campos sensíveis só mudam pelo admin ou pelo servidor (service role, auth.uid() nulo).
-- A cor do nick e a curtida só podem ser trocadas para recompensas desbloqueadas.
create function guard_profile_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    -- leaks.system = 'on' é ligado pelas funções internas (ex.: evaluate_progress).
    if auth.uid() is null or current_role_is_admin() or current_setting('leaks.system', true) = 'on' then
        return new;
    end if;
    if new.role <> old.role or new.banned_at is distinct from old.banned_at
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
create trigger profiles_guard_update before update on profiles for each row execute function guard_profile_update();

-- posts: leitura pública só pela view; o autor vê as próprias (com perfil); a equipe vê a fila.
create policy "autor vê as próprias" on posts for select using (author_id = auth.uid());
create policy "equipe vê tudo" on posts for select using (current_role_is_staff());
create policy "membro publica com perfil" on posts for insert to authenticated
    with check (author_id = auth.uid() and not is_anonymous and status = 'new' and not is_leak and not is_pinned);

-- Campos que só o servidor/equipe define: quem publica pelo site não consegue preenchê-los.
create function sanitize_member_post() returns trigger
language plpgsql as $$
begin
    if current_role_is_staff() or current_setting('leaks.system', true) = 'on' or auth.uid() is null then
        return new;
    end if;
    new.approved_at := null;
    new.scheduled_at := null;
    new.teaser_until := null;
    new.tracking_code_hash := null;
    new.rejection_reason := null;
    new.submitted_at := now();
    return new;
end;
$$;
create trigger posts_sanitize_member before insert on posts for each row execute function sanitize_member_post();
create policy "equipe modera" on posts for update using (current_role_is_staff());
create policy "admin apaga" on posts for delete using (current_role_is_admin());
-- Publicações anônimas e posts LEAK são inseridos SÓ pelo servidor com a service role.

-- imagens seguem a visibilidade do post
create policy "imagens de posts aprovados" on post_images for select using (
    exists (select 1 from public_posts pp where pp.id = post_id and pp.body is not null)
    or current_role_is_staff()
);

-- comentários
-- Só comentários de posts públicos (aprovados e já publicados); autor e equipe veem os próprios/ocultos.
create policy "comentários visíveis" on comments for select using (
    ((not is_hidden and removed_at is null) and exists (select 1 from public_posts pp where pp.id = post_id))
    or author_id = auth.uid() or current_role_is_staff()
);
create policy "membro comenta" on comments for insert to authenticated with check (
    author_id = auth.uid()
    -- Não dá para comentar em post que não está público (novo, reprovado, agendado ou em teaser).
    and exists (select 1 from public_posts pp where pp.id = post_id and pp.body is not null)
    and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
);
create policy "equipe modera comentários" on comments for update using (current_role_is_staff());

-- curtidas
create policy "curtidas públicas" on post_likes for select using (true);
create policy "membro curte" on post_likes for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public_posts pp where pp.id = post_id)
    and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
);
create policy "membro descurte" on post_likes for delete using (user_id = auth.uid());
create policy "curtidas de comentário públicas" on comment_likes for select using (true);
create policy "membro curte comentário" on comment_likes for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from comments c join public_posts pp on pp.id = c.post_id where c.id = comment_id and not c.is_hidden and c.removed_at is null)
    and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
);
create policy "membro descurte comentário" on comment_likes for delete using (user_id = auth.uid());
create policy "última curtida pública" on post_last_like for select using (true);
-- super curtidas: cada pessoa vê as próprias; a escrita é só pela função give_super_like
create policy "minhas super curtidas" on super_likes for select using (user_id = auth.uid());

-- denúncias: quem denunciou nunca é exposto ao denunciado
create policy "membro denuncia" on comment_reports for insert to authenticated with check (reporter_id = auth.uid());
create policy "equipe vê denúncias" on comment_reports for select using (current_role_is_staff());
create policy "equipe resolve denúncias" on comment_reports for update using (current_role_is_staff());

-- insígnias e recompensas: leitura pública, escrita só por funções security definer
create policy "insígnias públicas" on badges for select using (true);
create policy "insígnias de usuários públicas" on user_badges for select using (revoked_at is null);
create policy "recompensas públicas" on rewards for select using (true);
create policy "dono vê recompensas" on user_rewards for select using (user_id = auth.uid());

-- calendário, punições, log, notificações
create policy "equipe gerencia calendário" on calendar_dates for all using (current_role_is_staff());
create policy "dono vê as próprias punições" on sanctions for select using (user_id = auth.uid() or current_role_is_staff());
create policy "equipe aplica punições" on sanctions for insert with check (current_role_is_staff() and (type <> 'ban' or current_role_is_admin()));
create policy "equipe lê o log" on moderation_log for select using (current_role_is_staff());
create policy "equipe escreve no log" on moderation_log for insert with check (current_role_is_staff() and actor_id = auth.uid());
create policy "dono lê notificações" on notifications for select using (user_id = auth.uid());
create policy "dono marca como lida" on notifications for update using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Busca (sem acento + semelhança)
-- ---------------------------------------------------------------------
create function search_posts(term text) returns setof public_posts
language sql stable as $$
    select * from public_posts
    where search @@ websearch_to_tsquery('portuguese', unaccent(term))
       or unaccent(coalesce(title, '') || ' ' || coalesce(body, '')) ilike '%' || unaccent(term) || '%'
    order by published_at desc
    limit 50;
$$;

-- ---------------------------------------------------------------------
-- Rotinas agendadas (pg_cron)
-- Posts LEAK agendados NÃO precisam de cron: a view só mostra após scheduled_at.
-- ---------------------------------------------------------------------
-- Apaga publicações não aprovadas após 30 dias (as imagens no Storage: veja docs/backend.md).
select cron.schedule('delete-unapproved-posts', '15 3 * * *', $$
    delete from posts where status in ('new', 'in_review', 'rejected') and submitted_at < now() - interval '30 days';
$$);

-- Limpa o limite anônimo do dia anterior.
select cron.schedule('reset-anonymous-limits', '5 0 * * *', $$
    delete from anonymous_rate_limits where day < current_date;
$$);

-- Reavalia insígnias por tempo de conta (Veterano).
select cron.schedule('daily-progress', '30 4 * * *', $$
    select evaluate_progress(id) from profiles where created_at <= now() - interval '1 year';
$$);
