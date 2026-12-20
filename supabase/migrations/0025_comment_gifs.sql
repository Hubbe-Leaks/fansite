-- GIF nos comentários (busca pelo KLIPY): guarda só os links públicos do arquivo animado e da imagem parada.
-- O texto passa a ser opcional quando há GIF; os links só podem apontar para a CDN do KLIPY.
alter table comments
    add column gif_slug text check (gif_slug ~ '^[A-Za-z0-9_-]{1,160}$'),
    add column gif_url text check (gif_url ~ '^https://static[0-9]?\.klipy\.com/'),
    add column gif_still_url text check (gif_still_url ~ '^https://static[0-9]?\.klipy\.com/'),
    add column gif_width smallint check (gif_width between 1 and 2000),
    add column gif_height smallint check (gif_height between 1 and 2000),
    add column gif_title text check (char_length(gif_title) <= 200);

alter table comments drop constraint comments_body_check;
alter table comments add constraint comments_body_check
    check (char_length(body) <= 1000 and (char_length(body) >= 1 or gif_url is not null));

alter table comments add constraint comments_gif_complete check (
    (gif_url is null and gif_still_url is null and gif_slug is null and gif_width is null and gif_height is null)
    or (gif_url is not null and gif_still_url is not null and gif_slug is not null and gif_width is not null and gif_height is not null)
);
