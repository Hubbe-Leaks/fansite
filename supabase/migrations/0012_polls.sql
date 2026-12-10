-- =====================================================================
-- Leaks — enquete na publicação.
--
-- - Uma publicação pode ter de 2 a 4 opções. O texto das opções passa pela fila junto com o post.
-- - Quem está logado vota uma vez por enquete e pode trocar o voto.
-- - Contagem pública pela view public_poll_options (sem expor quem votou em quê).
-- =====================================================================

create table poll_options (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references posts (id) on delete cascade,
    position smallint not null check (position between 0 and 3),
    label text not null check (char_length(btrim(label)) between 1 and 60),
    unique (post_id, position)
);

create table poll_votes (
    post_id uuid not null references posts (id) on delete cascade,
    option_id uuid not null references poll_options (id) on delete cascade,
    user_id uuid not null references profiles (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (post_id, user_id)
);
create index poll_votes_option_idx on poll_votes (option_id);

alter table poll_options enable row level security;
alter table poll_votes enable row level security;

-- Opções: o autor registra as do PRÓPRIO post enquanto ele é novo (anônimas entram pelo servidor).
create policy "autor registra opções do próprio post novo" on poll_options for insert to authenticated
    with check (exists (
        select 1 from posts p where p.id = post_id and p.author_id = auth.uid() and p.status = 'new' and not p.is_anonymous
    ));
-- Leitura: de posts públicos; a equipe vê as da fila; o autor vê as do próprio post.
create policy "opções de posts públicos" on poll_options for select using (
    exists (select 1 from public_posts pp where pp.id = post_id)
    or current_role_is_staff()
    or exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid())
);

-- Votos: cada pessoa só vê e mexe no próprio (a contagem pública vem da view).
create policy "membro vê o próprio voto" on poll_votes for select using (user_id = auth.uid());
create policy "membro vota" on poll_votes for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from poll_options o where o.id = option_id and o.post_id = poll_votes.post_id)
    and exists (select 1 from public_posts pp where pp.id = post_id and pp.body is not null)
    and not exists (select 1 from profiles where id = auth.uid() and (banned_at is not null or suspended_until > now()))
);
create policy "membro troca o voto" on poll_votes for update using (user_id = auth.uid()) with check (
    user_id = auth.uid()
    and exists (select 1 from poll_options o where o.id = option_id and o.post_id = poll_votes.post_id)
);
create policy "membro tira o voto" on poll_votes for delete using (user_id = auth.uid());

-- Contagem pública por opção (só de posts publicados e já revelados).
create view public_poll_options with (security_barrier = true) as
select
    o.id,
    o.post_id,
    o.position,
    o.label,
    (select count(*) from poll_votes v where v.option_id = o.id) as vote_count
from poll_options o
join public_posts pp on pp.id = o.post_id and pp.body is not null;

grant select on public_poll_options to anon, authenticated;
