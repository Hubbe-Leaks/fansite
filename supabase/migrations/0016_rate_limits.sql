-- Recusa a ação quando a pessoa logada já fez p_max registros dela em p_table dentro de p_window (anti-flood).
-- Equipe e servidor (service role) não têm limite. A mensagem chega ao site como erro amigável (P0001).
create function check_rate_limit(p_table text, p_user_column text, p_time_column text, p_max int, p_window interval, p_message text) returns void
language plpgsql security definer set search_path = public as $$
declare
    recent int;
begin
    if auth.uid() is null or current_role_is_staff() then
        return;
    end if;
    execute format('select count(*) from %I where %I = $1 and %I > now() - $2', p_table, p_user_column, p_time_column)
        into recent using auth.uid(), p_window;
    if recent >= p_max then
        raise exception '%', p_message;
    end if;
end;
$$;
revoke all on function check_rate_limit(text, text, text, int, interval, text) from public, anon, authenticated;

-- Comentários: no máximo 6 por minuto e 300 por dia.
create function limit_comments() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('comments', 'author_id', 'created_at', 6, interval '1 minute', 'Muitos comentários seguidos. Espere um minuto e tente de novo.');
    perform check_rate_limit('comments', 'author_id', 'created_at', 300, interval '1 day', 'Você chegou ao limite de comentários de hoje. Volte amanhã.');
    return new;
end;
$$;
create trigger comments_rate_limit before insert on comments for each row execute function limit_comments();

-- Publicações com perfil: no máximo 5 a cada 10 minutos e 30 por dia.
create function limit_posts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if new.is_anonymous then
        return new;
    end if;
    perform check_rate_limit('posts', 'author_id', 'submitted_at', 5, interval '10 minutes', 'Muitas publicações seguidas. Espere alguns minutos e tente de novo.');
    perform check_rate_limit('posts', 'author_id', 'submitted_at', 30, interval '1 day', 'Você chegou ao limite de publicações de hoje. Volte amanhã.');
    return new;
end;
$$;
create trigger posts_rate_limit before insert on posts for each row execute function limit_posts();

-- Curtidas (posts e comentários): no máximo 60 por minuto, contra robôs que curtem e descurtem sem parar.
create function limit_post_likes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('post_likes', 'user_id', 'created_at', 60, interval '1 minute', 'Muitas curtidas seguidas. Espere um pouco e tente de novo.');
    return new;
end;
$$;
create trigger post_likes_rate_limit before insert on post_likes for each row execute function limit_post_likes();

create function limit_comment_likes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('comment_likes', 'user_id', 'created_at', 60, interval '1 minute', 'Muitas curtidas seguidas. Espere um pouco e tente de novo.');
    return new;
end;
$$;
create trigger comment_likes_rate_limit before insert on comment_likes for each row execute function limit_comment_likes();

-- Reposts: no máximo 20 a cada 10 minutos.
create function limit_reposts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('reposts', 'user_id', 'created_at', 20, interval '10 minutes', 'Muitos reposts seguidos. Espere alguns minutos e tente de novo.');
    return new;
end;
$$;
create trigger reposts_rate_limit before insert on reposts for each row execute function limit_reposts();

-- Denúncias (posts e comentários): no máximo 20 por hora.
create function limit_post_reports() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('post_reports', 'reporter_id', 'created_at', 20, interval '1 hour', 'Muitas denúncias seguidas. Espere um pouco; a equipe já está revisando.');
    return new;
end;
$$;
create trigger post_reports_rate_limit before insert on post_reports for each row execute function limit_post_reports();

create function limit_comment_reports() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    perform check_rate_limit('comment_reports', 'reporter_id', 'created_at', 20, interval '1 hour', 'Muitas denúncias seguidas. Espere um pouco; a equipe já está revisando.');
    return new;
end;
$$;
create trigger comment_reports_rate_limit before insert on comment_reports for each row execute function limit_comment_reports();

create index comments_author_time_idx on comments (author_id, created_at desc);
create index posts_author_time_idx on posts (author_id, submitted_at desc);
create index post_likes_user_time_idx on post_likes (user_id, created_at desc);
create index comment_likes_user_time_idx on comment_likes (user_id, created_at desc);
create index reposts_user_time_idx on reposts (user_id, created_at desc);
create index post_reports_reporter_time_idx on post_reports (reporter_id, created_at desc);
create index comment_reports_reporter_time_idx on comment_reports (reporter_id, created_at desc);
create index posts_anonymous_time_idx on posts (submitted_at desc) where is_anonymous;
