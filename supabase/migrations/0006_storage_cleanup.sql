-- =====================================================================
-- Leaks — limpeza de arquivos do Storage que deixaram de ser usados.
--
-- Por que uma fila: apagar a linha de storage.objects pelo SQL NÃO apaga o arquivo em si (ele continuaria
-- ocupando o 1 GB gratuito). Quem apaga é a rota /api/cron/storage-cleanup, pela API do Storage,
-- agendada no Cron da Vercel (gratuito no plano Hobby). O banco só anota o que pode ser apagado.
-- =====================================================================

create table storage_cleanup_queue (
    id bigint generated always as identity primary key,
    bucket text not null check (bucket in ('post-images', 'profile-media')),
    path text not null,
    queued_at timestamptz not null default now(),
    attempts int not null default 0,
    unique (bucket, path)
);
alter table storage_cleanup_queue enable row level security;  -- sem políticas: só a service role

-- Imagem de post removida (post apagado pelo cron de 30 dias, pela equipe ou por reprovação) → arquivos na fila.
create function queue_post_image_files() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into storage_cleanup_queue (bucket, path)
    select 'post-images', p from unnest(array[old.storage_path, old.blur_path]) as p where p is not null
    on conflict do nothing;
    return old;
end;
$$;
create trigger post_images_queue_files after delete on post_images for each row execute function queue_post_image_files();

-- Conta excluída → foto e banner na fila.
create function queue_profile_files() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    insert into storage_cleanup_queue (bucket, path)
    select 'profile-media', p from unnest(array[old.avatar_path, old.banner_path]) as p where p is not null
    on conflict do nothing;
    return old;
end;
$$;
create trigger profiles_queue_files after delete on profiles for each row execute function queue_profile_files();

-- Entrega um lote para apagar. Antes, solta as imagens de posts REPROVADOS há mais de 10 minutos
-- (depois da janela do "Desfazer"): podem conter dados pessoais, então não esperam os 30 dias do post.
-- O post em si continua até o cron de 30 dias, para o rastreio pelo código mostrar o motivo.
create function claim_storage_cleanup(p_limit int default 100)
returns table (id bigint, bucket text, path text)
language plpgsql security definer set search_path = public as $$
begin
    delete from post_images pi
    using posts p
    where p.id = pi.post_id
      and p.status = 'rejected'
      and not exists (
          select 1 from moderation_log ml
          where ml.target_id = p.id and ml.created_at > now() - interval '10 minutes'
      );

    return query
    update storage_cleanup_queue q
    set attempts = q.attempts + 1
    where q.id in (
        select q2.id from storage_cleanup_queue q2
        where q2.attempts < 5
        order by q2.queued_at
        limit greatest(1, least(p_limit, 500))
        for update skip locked
    )
    returning q.id, q.bucket, q.path;
end;
$$;

-- Tira da fila o que já foi apagado no Storage.
create function confirm_storage_cleanup(p_ids bigint[]) returns int
language sql security definer set search_path = public as $$
    with removed as (delete from storage_cleanup_queue where id = any(p_ids) returning 1)
    select count(*)::int from removed;
$$;

-- Só a service role (a rota de limpeza) chama.
revoke all on function queue_post_image_files() from public, anon, authenticated;
revoke all on function queue_profile_files() from public, anon, authenticated;
revoke all on function claim_storage_cleanup(int) from public, anon, authenticated;
revoke all on function confirm_storage_cleanup(bigint[]) from public, anon, authenticated;
grant execute on function claim_storage_cleanup(int) to service_role;
grant execute on function confirm_storage_cleanup(bigint[]) to service_role;
