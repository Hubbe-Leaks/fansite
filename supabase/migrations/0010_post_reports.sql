-- =====================================================================
-- Leaks — denúncia de publicações e exclusão de publicação pelo admin.
--
-- - Quem está logado denuncia uma publicação pública (uma vez por publicação).
-- - A equipe vê as denúncias no Painel → Denúncias e decide: manter (arquiva as denúncias) ou apagar.
-- - Só admin apaga publicação (menu ⋯ do post ou pelo painel). Fica registrado no log.
-- =====================================================================

create table post_reports (
    post_id uuid references posts (id) on delete cascade,
    reporter_id uuid references profiles (id) on delete cascade,
    created_at timestamptz not null default now(),
    resolved_at timestamptz,
    primary key (post_id, reporter_id)
);

alter table post_reports enable row level security;

-- Só denuncia o que está publicado; a equipe lê. Resolver é só pelas funções abaixo.
create policy "membro denuncia publicação" on post_reports for insert to authenticated
    with check (reporter_id = auth.uid() and exists (select 1 from public_posts pp where pp.id = post_id));
create policy "equipe vê denúncias de publicações" on post_reports for select using (current_role_is_staff());

-- ---------------------------------------------------------------------
-- Apagar publicação (só admin). Imagens vão para a fila de limpeza do Storage (trigger da 0006).
-- ---------------------------------------------------------------------
create function delete_post(p_post uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if not current_role_is_admin() then
        raise exception 'Apenas admins podem apagar publicações';
    end if;
    select * into target from posts where id = p_post for update;
    if not found then
        raise exception 'Publicação não encontrada';
    end if;
    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), 'post_deleted', 'post', p_post, moderation_label(target));
    delete from posts where id = p_post;
end;
$$;
revoke all on function delete_post(uuid) from public, anon;
grant execute on function delete_post(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Manter a publicação denunciada: arquiva as denúncias pendentes (equipe).
-- ---------------------------------------------------------------------
create function dismiss_post_reports(p_post uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    target posts;
begin
    if not current_role_is_staff() then
        raise exception 'Apenas a equipe pode resolver denúncias';
    end if;
    select * into target from posts where id = p_post;
    if not found then
        raise exception 'Publicação não encontrada';
    end if;
    update post_reports set resolved_at = now() where post_id = p_post and resolved_at is null;
    insert into moderation_log (actor_id, action, target_type, target_id, target_label)
    values (auth.uid(), 'post_reports_dismissed', 'post', p_post, moderation_label(target));
end;
$$;
revoke all on function dismiss_post_reports(uuid) from public, anon;
grant execute on function dismiss_post_reports(uuid) to authenticated;
