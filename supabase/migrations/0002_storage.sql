-- =====================================================================
-- Leaks — Storage (imagens). Tudo dentro do plano gratuito do Supabase (1 GB).
--
-- Regras de segurança:
-- * Só o SERVIDOR grava arquivos (service role), sempre depois do sharp: WebP, sem EXIF, nome aleatório.
--   Não existe política de insert/update/delete em storage.objects para anon/authenticated.
-- * profile-media: público para leitura (foto e banner são escolhidos para aparecer).
-- * post-images: PRIVADO. O site entrega as imagens por /api/post-images/..., que lê com a sessão
--   de quem navega; a política abaixo só libera imagens de posts públicos (ou para a equipe).
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
    ('profile-media', 'profile-media', true, 2 * 1024 * 1024, array['image/webp']),
    ('post-images', 'post-images', false, 3 * 1024 * 1024, array['image/webp'])
on conflict (id) do update
    set public = excluded.public,
        file_size_limit = excluded.file_size_limit,
        allowed_mime_types = excluded.allowed_mime_types;

-- Leitura de imagens de posts: só se o post estiver público (aprovado, publicado e fora do teaser)
-- ou para a equipe (moderação). O caminho é <post_id>/<uuid>.webp.
create policy "imagens de posts públicos" on storage.objects for select
    using (
        bucket_id = 'post-images'
        and (
            exists (
                select 1
                from public.post_images pi
                join public.public_posts pp on pp.id = pi.post_id
                where pi.storage_path = storage.objects.name and pp.body is not null
            )
            or public.current_role_is_staff()
        )
    );

-- Linhas de post_images: quem publicou pode registrar as imagens do PRÓPRIO post enquanto ele é novo,
-- e só com caminho dentro da pasta do post (o arquivo em si quem grava é o servidor).
create policy "autor registra imagens do próprio post novo" on public.post_images for insert to authenticated
    with check (
        storage_path like post_id::text || '/%'
        and exists (
            select 1 from public.posts p
            where p.id = post_id and p.author_id = auth.uid() and p.status = 'new' and not p.is_anonymous
        )
    );

-- Autor vê as imagens do próprio post (para a prévia antes da aprovação).
create policy "autor vê imagens do próprio post" on public.post_images for select
    using (exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
