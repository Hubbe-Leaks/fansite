-- =====================================================================
-- Leaks — repostar publicações (como no Twitter/LinkedIn).
--
-- - Repostar: compartilha a publicação no feed com "@apelido repostou". Não cria conteúdo novo,
--   então não passa pela fila. Uma vez por pessoa; dá para desfazer.
-- - Repostar com comentário: é uma publicação nova (passa pela fila) que cita outra (quote_of_id).
--   Diferente de "atualização" (reply_to_id), que marca uma novidade/correção da mesma história.
-- - O feed passa a ordenar pela atividade: o repost mais recente sobe a publicação para o topo.
-- =====================================================================

create table reposts (
    user_id uuid not null references profiles (id) on delete cascade,
    post_id uuid not null references posts (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (user_id, post_id)
);
create index reposts_post_idx on reposts (post_id, created_at desc);

alter table reposts enable row level security;

-- Quem repostou é público (como as curtidas).
create policy "reposts públicos" on reposts for select using (true);
create policy "membro reposta" on reposts for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public_posts pp where pp.id = post_id and pp.body is not null)
    and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
);
create policy "membro desfaz repost" on reposts for delete using (user_id = auth.uid());

-- Publicação que cita outra ("repostar com comentário").
alter table posts add column quote_of_id uuid references posts (id) on delete set null;
create index posts_quote_idx on posts (quote_of_id);

-- Mesmas colunas de antes + as novas no fim (create or replace só permite acrescentar).
create or replace view public_posts with (security_barrier = true) as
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
    p.search,
    p.quote_of_id,
    (select count(*) from reposts r where r.post_id = p.id) as repost_count,
    lr.created_at as reposted_at,
    lr.nickname as reposted_by,
    greatest(greatest(p.approved_at, coalesce(p.scheduled_at, p.approved_at)), lr.created_at) as activity_at
from posts p
left join profiles pr on pr.id = p.author_id
left join lateral (
    select r.created_at, rp.nickname
    from reposts r
    join profiles rp on rp.id = r.user_id
    where r.post_id = p.id
    order by r.created_at desc
    limit 1
) lr on true
where p.status = 'approved'
  and (p.scheduled_at is null or p.scheduled_at <= now());
