-- =====================================================================
-- Dados de exemplo do Leaks — SÓ para o Supabase local (npm run db:reset).
-- NUNCA rode em produção: as contas abaixo têm a senha pública "leaks123".
-- (`supabase db push` não envia este arquivo para a nuvem.)
-- =====================================================================

-- Funções internas (guard de perfil, anti-farm) aceitam escrita do sistema com esta flag.
select set_config('leaks.system', 'on', false);

-- ---------------------------------------------------------------------
-- Contas de exemplo (o trigger handle_new_user cria o perfil)
-- ---------------------------------------------------------------------
create function pg_temp.seed_user(p_id uuid, p_email text, p_nickname text) returns void
language plpgsql as $$
begin
    insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
        '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
        extensions.crypt('leaks123', extensions.gen_salt('bf')), now(),
        '{"provider":"email","providers":["email"]}', jsonb_build_object('nickname', p_nickname),
        now() - interval '200 days', now(), '', '', '', ''
    );
    insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
        gen_random_uuid(), p_id::text, p_id,
        jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
        'email', now(), now(), now()
    );
end;
$$;

select pg_temp.seed_user('00000000-0000-4000-a000-000000000001', 'admin@leaks.com', 'Leaks');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000002', 'editor@leaks.com', 'DudaEditora');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000003', 'rafa@leaks.com', 'Rafa.Raros');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000004', 'bia@leaks.com', 'BiaFofoca');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000005', 'lucas@leaks.com', 'lucas_bug');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000006', 'solido@leaks.com', 'Mari.Cores');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000007', 'brilho@leaks.com', 'Nina.Brilho');
select pg_temp.seed_user('00000000-0000-4000-a000-000000000008', 'gradiente@leaks.com', 'LendaDoHotel');

-- Contas antigas (o anti-farm ignora contas com menos de 24 h)
update profiles set created_at = now() - interval '200 days';

-- Papéis e cores fixas
update profiles set role = 'admin', nick_color = 'staff', is_owner = true where nickname = 'Leaks';
update profiles set role = 'editor', nick_color = 'staff' where nickname = 'DudaEditora';
update profiles set nick_color = 'blue' where nickname = 'Rafa.Raros';
update profiles set nick_color = 'mint' where nickname = 'BiaFofoca';

-- Insígnias
insert into user_badges (user_id, badge_id)
select p.id, b.badge
from profiles p
join (values
    ('Rafa.Raros', 'newcomer'), ('Rafa.Raros', 'first_word'), ('Rafa.Raros', 'reporter'), ('Rafa.Raros', 'nervous_finger'),
    ('Rafa.Raros', 'gossip'), ('Rafa.Raros', 'hotel_heart'),
    ('BiaFofoca', 'newcomer'), ('BiaFofoca', 'first_word'), ('BiaFofoca', 'gossip'), ('BiaFofoca', 'popular'),
    ('lucas_bug', 'newcomer'),
    ('DudaEditora', 'newcomer'), ('DudaEditora', 'first_word'), ('DudaEditora', 'gossip'),
    ('Mari.Cores', 'newcomer'), ('Mari.Cores', 'first_word'), ('Mari.Cores', 'reporter'), ('Mari.Cores', 'nervous_finger'), ('Mari.Cores', 'gossip'),
    ('Nina.Brilho', 'newcomer'), ('Nina.Brilho', 'first_word'), ('Nina.Brilho', 'reporter'), ('Nina.Brilho', 'gossip'),
    ('Nina.Brilho', 'popular'), ('Nina.Brilho', 'hotel_heart'),
    ('LendaDoHotel', 'newcomer'), ('LendaDoHotel', 'first_word'), ('LendaDoHotel', 'reporter'), ('LendaDoHotel', 'nervous_finger'),
    ('LendaDoHotel', 'scoop'), ('LendaDoHotel', 'gossip'), ('LendaDoHotel', 'popular'), ('LendaDoHotel', 'hotel_heart'),
    ('LendaDoHotel', 'sharp_tongue'), ('LendaDoHotel', 'veteran')
) as b (nickname, badge) on b.nickname = p.nickname;

-- Recompensas que as insígnias liberam (mesma regra de evaluate_progress)
select evaluate_progress(id) from profiles;

-- Cores escolhidas pelas contas de exemplo (níveis 1, 2 e 3)
update profiles set nick_color = 'custom', nick_color_from = '#ff6b9a' where nickname = 'Mari.Cores';
update profiles set nick_color = 'glow', nick_color_from = '#21b4f3' where nickname = 'Nina.Brilho';
update profiles set nick_color = 'gradient', nick_color_from = '#f7a21b', nick_color_to = '#b45cff' where nickname = 'LendaDoHotel';
update profiles set like_style = 'blue_heart' where nickname = 'Rafa.Raros';

-- ---------------------------------------------------------------------
-- Publicações (já aprovadas)
-- ---------------------------------------------------------------------
create function pg_temp.seed_post(
    p_slug text, p_title text, p_body text, p_category post_category, p_author text,
    p_hours_ago int, p_is_leak boolean default false, p_is_pinned boolean default false,
    p_teaser_hours int default null, p_reply_to text default null
) returns void
language plpgsql as $$
begin
    insert into posts (slug, title, body, category, is_anonymous, author_id, reply_to_id, status, is_leak, is_pinned,
                       teaser_until, submitted_at, approved_at)
    values (
        p_slug, p_title, p_body, p_category, p_author is null,
        (select id from profiles where nickname = p_author),
        (select id from posts where slug = p_reply_to),
        'approved', p_is_leak, p_is_pinned,
        case when p_teaser_hours is null then null else now() + make_interval(hours => p_teaser_hours) end,
        now() - make_interval(hours => p_hours_ago + 1), now() - make_interval(hours => p_hours_ago)
    );
end;
$$;

select pg_temp.seed_post('novo-raro-chega-sexta', 'Novo raro chega na sexta!',
    'A equipe confirmou: o Trono de Neon chega na loja na sexta às 18h. Só 50 unidades, então prepara as moedas.',
    'rare', 'Leaks', 30, true, true);
select pg_temp.seed_post('evento-misterioso-revelado-em-breve', 'Evento misterioso vem aí',
    'Tem coisa grande chegando no hotel. Revelação em breve.', 'event', 'Leaks', 3, true, false, 50);
select pg_temp.seed_post('treta-no-quarto-da-piscina', null,
    'Rolou uma treta feia no quarto da piscina ontem à noite: dois grupos disputando o palco do show. A staff precisou intervir.',
    'controversy', null, 5);
select pg_temp.seed_post('bug-do-elevador-voltou', 'Bug do elevador voltou',
    'Quem entra no elevador do lobby está sendo teleportado pro quarto errado. Já reportei pra staff.', 'bug', 'lucas_bug', 20);
select pg_temp.seed_post('atualizacao-trono-de-neon', 'Atualização: horário mudou',
    'Correção: o Trono de Neon chega às 20h, não às 18h. A equipe do hotel atualizou o anúncio.', 'rare', 'BiaFofoca', 2,
    p_reply_to => 'novo-raro-chega-sexta');
select pg_temp.seed_post('quarto-jardim-suspenso', 'Quarto destaque: Jardim Suspenso',
    'O quarto mais bonito da semana tem cascata, ponte de madeira e até um laguinho com peixes. Vale a visita!',
    'featured_room', 'Rafa.Raros', 50);
select pg_temp.seed_post('fila-gigante-na-recepcao', 'Fila gigante na recepção',
    'A recepção do hotel está lotada desde cedo: todo mundo esperando o novo pacote de boas-vindas. Alguém sabe se vale a pena?',
    'other', 'BiaFofoca', 26);
select pg_temp.seed_post('quarto-neon-da-lenda', 'Quarto destaque: Neon Arcade',
    'Montei um fliperama inteiro no meu quarto, com pista de dança e placar ao vivo. Passa lá e deixa seu recorde!',
    'featured_room', 'LendaDoHotel', 4);
select pg_temp.seed_post('evento-baile-de-mascaras-confirmado', 'Baile de máscaras volta neste fim de semana',
    'A staff confirmou no quarto de eventos: o baile de máscaras volta no sábado, com prêmio para a fantasia mais criativa.',
    'event', 'Nina.Brilho', 6);

-- ---------------------------------------------------------------------
-- Comentários, curtidas e calendário
-- ---------------------------------------------------------------------
insert into comments (id, post_id, parent_id, author_id, body, created_at)
select c.id::uuid, (select id from posts where slug = c.slug), c.parent::uuid, (select id from profiles where nickname = c.author), c.body,
       now() - make_interval(mins => c.mins_ago)
from (values
    ('10000000-0000-4000-a000-000000000001', 'novo-raro-chega-sexta', null, 'Rafa.Raros', 'Finalmente! Esperando esse raro faz meses.', 600),
    ('10000000-0000-4000-a000-000000000002', 'novo-raro-chega-sexta', '10000000-0000-4000-a000-000000000001', 'BiaFofoca', 'Vai esgotar em 5 minutos, pode apostar.', 550),
    ('10000000-0000-4000-a000-000000000003', 'novo-raro-chega-sexta', '10000000-0000-4000-a000-000000000001', 'lucas_bug', 'Alguém sabe se vai ter limite por conta?', 500),
    ('10000000-0000-4000-a000-000000000004', 'novo-raro-chega-sexta', '10000000-0000-4000-a000-000000000001', 'Leaks', 'Vai ter sim: uma unidade por conta. Atualizamos o post com o horário novo!', 450),
    ('10000000-0000-4000-a000-000000000005', 'novo-raro-chega-sexta', null, 'lucas_bug', 'Alguém sabe se vai ter na troca também?', 400),
    ('10000000-0000-4000-a000-000000000006', 'treta-no-quarto-da-piscina', null, 'Rafa.Raros', 'Eu estava lá, foi bem tenso mesmo.', 200),
    ('10000000-0000-4000-a000-000000000007', 'quarto-neon-da-lenda', null, 'Mari.Cores', 'Que quarto lindo! Já passei lá e bati o recorde da pista.', 100)
) as c (id, slug, parent, author, body, mins_ago);

-- Curtidas: o trigger registra a última curtida de cada post
insert into post_likes (post_id, user_id)
select (select id from posts where slug = l.slug), (select id from profiles where nickname = l.nickname)
from (values
    ('novo-raro-chega-sexta', 'BiaFofoca'), ('novo-raro-chega-sexta', 'lucas_bug'), ('novo-raro-chega-sexta', 'Mari.Cores'),
    ('quarto-jardim-suspenso', 'BiaFofoca'), ('quarto-jardim-suspenso', 'LendaDoHotel'),
    ('quarto-neon-da-lenda', 'Mari.Cores'), ('quarto-neon-da-lenda', 'Rafa.Raros'),
    ('atualizacao-trono-de-neon', 'BiaFofoca'), ('treta-no-quarto-da-piscina', 'Nina.Brilho'),
    ('evento-baile-de-mascaras-confirmado', 'LendaDoHotel')
) as l (slug, nickname);

-- Uma super curtida de exemplo (Coração azul do Rafa no post fixado)
insert into super_likes (user_id, post_id, style)
select (select id from profiles where nickname = 'Rafa.Raros'), id, 'blue_heart' from posts where slug = 'novo-raro-chega-sexta';
update post_last_like set user_id = (select id from profiles where nickname = 'Rafa.Raros'), style = 'blue_heart'
where post_id = (select id from posts where slug = 'novo-raro-chega-sexta');

insert into calendar_dates (post_id, date, type, title)
select (select id from posts where slug = 'novo-raro-chega-sexta'), current_date + d.days, d.type::calendar_type, d.title
from (values
    (3, 'rare', 'Trono de Neon na loja'),
    (6, 'event', 'Festival de verão'),
    (9, 'meeting', 'Reunião aberta da staff'),
    (14, 'launch', 'Nova área do hotel'),
    (9, 'rare', 'Poltrona Pixel Dourada'),
    (21, 'meeting', 'Encontro de criadores de conteúdo'),
    (33, 'event', 'Gincana de férias')
) as d (days, type, title);

-- ---------------------------------------------------------------------
-- Conta de vitrine: TUDO desbloqueado e em uso (inclui a recompensa suprema "Fundo do perfil")
-- ---------------------------------------------------------------------
select pg_temp.seed_user('00000000-0000-4000-a000-000000000009', 'supremo@leaks.com', 'Supremo');
update profiles
set created_at = now() - interval '400 days',
    login_streak = 30,
    hubbe_nickname = 'Supremo',
    hubbe_motto = 'Colecionador de raros',
    hubbe_verified_at = now()
where nickname = 'Supremo';

-- Coleção completa: todas as insígnias (o trigger da 0013 libera o fundo do perfil) e todas as recompensas.
insert into user_badges (user_id, badge_id)
select (select id from profiles where nickname = 'Supremo'), id from badges
on conflict do nothing;
insert into user_rewards (user_id, reward_id)
select (select id from profiles where nickname = 'Supremo'), id from rewards
on conflict do nothing;

-- Tudo em uso: nick gradiente, curtida Fundador e tema do perfil (fundo roxo + blocos roxo-noite).
update profiles
set nick_color = 'gradient', nick_color_from = '#f7a21b', nick_color_to = '#21b4f3',
    like_style = 'founder',
    profile_bg = '#5b2a86',
    profile_panel_bg = '#1b1030'
where nickname = 'Supremo';

-- Uma publicação com enquete, para o perfil não ficar vazio.
insert into posts (slug, title, body, category, is_anonymous, author_id, status, submitted_at, approved_at)
values ('colecao-completa-do-supremo', 'Coleção completa!',
        'Consegui todas as insígnias do Leaks e liberei o fundo do perfil. Qual raro vocês querem ver na próxima vitrine?',
        'featured_room', false, (select id from profiles where nickname = 'Supremo'), 'approved',
        now() - interval '13 hours', now() - interval '12 hours');
insert into poll_options (post_id, position, label)
select (select id from posts where slug = 'colecao-completa-do-supremo'), o.position, o.label
from (values (0, 'Trono de Neon'), (1, 'Poltrona Pixel Dourada'), (2, 'Sofá da Lenda')) as o (position, label);
insert into poll_votes (post_id, option_id, user_id)
select p.id, o.id, (select id from profiles where nickname = v.nickname)
from posts p
join poll_options o on o.post_id = p.id
join (values (0, 'Rafa.Raros'), (0, 'BiaFofoca'), (1, 'Mari.Cores')) as v (position, nickname) on v.position = o.position
where p.slug = 'colecao-completa-do-supremo';

select set_config('leaks.system', 'off', false);
