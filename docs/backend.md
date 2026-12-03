# Leaks — Guia do backend (Supabase)

O front-end está pronto e funciona com **dados mock**. Todo acesso a dados passa por **uma camada só**:

```
src/lib/services/types.ts   ← contratos (interfaces) que o front usa
src/lib/services/mock.ts    ← implementação atual (dados falsos)
src/lib/services/index.ts   ← ponto único de troca: export const services = mockServices
```

Para integrar, você cria `src/lib/services/supabase.ts` implementando as **mesmas interfaces** e troca uma linha em `index.ts`. Nenhuma tela precisa mudar.

As mutações ficam em Server Actions (`src/app/actions/*.ts`) e numa rota (`src/app/api/anonymous-posts/route.ts`). Todas estão marcadas com `TODO(supabase)`.

---

## Passo 1 — Criar o projeto

1. Crie um projeto em supabase.com (plano gratuito), na região **São Paulo (sa-east-1)**.
2. Em **Authentication → Providers**, deixe só **Email**. Ative "Confirm email".
3. Em **Database → Extensions**, ative `pg_cron`, `pg_trgm` e `unaccent`.
4. Copie `.env.example` para `.env.local` e preencha:

| Variável | Onde pegar | Exposta ao navegador? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API | sim |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API | sim |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API | **nunca** |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare → Turnstile | só a site key |
| `DEVICE_HASH_SALT` | gere com `openssl rand -hex 32` | **nunca** |
| `NEXT_PUBLIC_SITE_URL` | seu domínio | sim |

5. Instale as dependências:

```bash
npm install @supabase/supabase-js @supabase/ssr
```

## Passo 2 — Banco de dados

Rode `supabase/migrations/0001_init.sql`: cole no **SQL Editor** ou use a CLI (`npx supabase link` + `npx supabase db push`).

O arquivo já foi testado num PostgreSQL 16 com o schema `auth` simulado. Ele cria:

- **Tabelas** (nomes em inglês, equivalentes às do projeto):

| Projeto (PDF) | Tabela |
|---|---|
| perfis | `profiles` |
| publicacoes | `posts` (+ `post_images`) |
| comentarios | `comments` |
| curtidas | `post_likes`, `comment_likes`, `like_ledger` |
| ultima_curtida_por_post | `post_last_like` |
| insignias / insignias_do_usuario | `badges` / `user_badges` |
| recompensas / recompensas_do_usuario | `rewards` / `user_rewards` |
| datas_calendario | `calendar_dates` |
| — | `comment_reports`, `sanctions`, `moderation_log`, `anonymous_rate_limits`, `notifications` |

- **Views públicas** (o front lê daqui, nunca de `posts` direto):
  - `public_posts`: só aprovados e já liberados; esconde o texto de teaser; anônimos sem nenhum dado de autor; anônimos mostram o horário de aprovação.
  - `public_calendar_dates`: só datas de posts publicados e revelados.
  - `public_profiles`: sem e-mail, IP ou idade.
- **Regras garantidas pelo banco** (não dependem do front):
  - Anônimo nunca tem autor (`check`).
  - Publicação aprovada não é editada.
  - O modo (perfil ou anônimo) nunca muda.
  - Só 1 nível de resposta.
  - Três denúncias escondem o comentário.
  - Curtir de novo o mesmo post só depois de 10 minutos.
  - O usuário não muda o próprio papel nem usa cor ou curtida que não desbloqueou.
- **Insígnias e recompensas** calculadas em `evaluate_progress()`, chamada por triggers a cada comentário, curtida ou aprovação. Ela já aplica as regras anti-farm do projeto.
- **pg_cron:**
  - Apaga as publicações não aprovadas após 30 dias.
  - Zera o limite anônimo diário.
  - Reavalia a insígnia Veterano.
- Posts LEAK agendados **não precisam de cron**: a view só mostra o post depois de `scheduled_at`.

Para virar admin: em **Table Editor → profiles**, mude `role` para `admin` na sua conta.

> Aviso do Supabase: as views rodam com permissão do dono (é proposital, para filtrar colunas). O painel pode exibir um alerta de "security definer view". Ele é esperado aqui, porque as views só expõem colunas públicas.

## Passo 3 — Clientes do Supabase

`src/lib/supabase/server.ts` (com a sessão do usuário, para Server Components e Actions):

```ts
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
    const store = await cookies();
    return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll: () => store.getAll(),
            setAll: (list) => {
                try {
                    list.forEach(({ name, value, options }) => store.set(name, value, options));
                } catch {
                    // Chamado de um Server Component: o proxy renova a sessão.
                }
            },
        },
    });
}
```

`src/lib/supabase/admin.ts` (service role: **só** no servidor, **sem cookies**):

```ts
import "server-only";
import { createClient } from "@supabase/supabase-js";

export const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
});
```

O Next 16 usa `proxy.ts` no lugar de `middleware.ts`; veja `node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`. Crie `src/proxy.ts` para renovar a sessão em cada requisição, seguindo o guia "Server-Side Auth for Next.js" do Supabase. **Exclua** `/api/anonymous-posts` do matcher, para que essa rota nunca toque em sessão.

## Passo 4 — Storage (imagens)

1. Crie o bucket **`post-images`**, **privado**.
2. Não crie políticas de upload para `anon` ou `authenticated`: **só o servidor** (service role) envia arquivos, depois de limpar a imagem com o `sharp`.
3. Para exibir as imagens, gere URLs assinadas no servidor ao montar o feed, ou torne o bucket público depois de garantir que só imagens aprovadas ficam nele. Neste caso, mova as imagens de `pending/` para `public/` na aprovação.
4. **Teaser:** gere no upload uma versão já desfocada (`sharp().blur(30)`) e sirva só ela enquanto `teaser_until > now()`. Desfocar só por CSS deixaria a imagem original acessível.
5. Limpeza: o cron do passo 2 apaga as linhas. Crie uma Edge Function agendada que liste os arquivos sem post e os apague, ou apague os arquivos na mesma Server Action que reprova o post.

### Foto de perfil e banner (bucket `profile-media`)

Livres para qualquer conta, sem insígnia. O front já chama as Server Actions `saveProfileImage` e `removeProfileImage` (em `src/app/actions/profile.ts`), que validam o arquivo (JPG, PNG ou WebP, até 5 MB) e já recortam com o `sharp`: foto 320×320, banner 1500×500, WebP sem EXIF.

1. Crie o bucket **`profile-media`**, **público** para leitura (são imagens que a pessoa escolheu mostrar).
2. Sem políticas de upload para `anon` ou `authenticated`: **só o servidor** envia, com a service role, depois do `sharp`.
3. Em `updateProfileImage`, envie para `<id do usuário>/avatar-<uuid>.webp` (ou `banner-<uuid>.webp`), grave o caminho em `profiles.avatar_path` / `banner_path` e apague o arquivo anterior. O nome novo a cada envio permite cache eterno (`cacheControl: "31536000"`).
4. A URL pública sai de `supabase.storage.from("profile-media").getPublicUrl(path)`. As views `public_profiles` e `public_posts` já expõem `avatar_path`, `banner_path` e `author_avatar_path`.
5. Ao excluir a conta, apague a pasta `<id>/` do bucket.
6. Remova `src/lib/mock/media.ts` e `src/app/api/mock-media/`, que só existem para o mock.

Adicione o domínio do Storage em `next.config.ts`:

```ts
images: { remotePatterns: [{ protocol: "https", hostname: "<seu-projeto>.supabase.co" }] }
```

## Passo 5 — Rota da publicação anônima (a parte mais sensível)

Arquivo: `src/app/api/anonymous-posts/route.ts`. O front **já** chama essa rota com `credentials: "omit"` e o header `X-Device-Token`. Substitua o `TODO` por:

```ts
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { supabaseAdmin } from "@/lib/supabase/admin";

// 1. Turnstile (anti-spam). Não envie o IP (o campo remoteip é opcional).
const token = String(formData.get("cf-turnstile-response") ?? "");
const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token }),
}).then((r) => r.json());
if (!check.success) return reply({ ok: false, error: "Confirme que você não é um robô." }, 400);

// 2. Limite por dispositivo, sem IP: hash(token + sal + dia). Ex.: 5 por dia.
const device = request.headers.get("x-device-token") ?? "";
const day = new Date().toISOString().slice(0, 10);
const deviceHash = createHash("sha256").update(`${device}:${process.env.DEVICE_HASH_SALT}:${day}`).digest("hex");
// upsert em anonymous_rate_limits e recuse se count >= 5

// 3. Imagens: recriadas sem metadados, em WebP, com nome aleatório.
for (const [index, file] of images.entries()) {
    const input = Buffer.from(await file.arrayBuffer());
    const { data, info } = await sharp(input).rotate().resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 80 }).toBuffer({ resolveWithObject: true }); // sharp não copia EXIF por padrão
    const path = `pending/${randomUUID()}.webp`;
    await supabaseAdmin.storage.from("post-images").upload(path, data, { contentType: "image/webp" });
    // guarde path, info.width, info.height e index em post_images depois de criar o post
}

// 4. Post com autor vazio e código de acompanhamento guardado só como hash.
const trackingCode = createTrackingCode();
await supabaseAdmin.from("posts").insert({
    slug: `${slugify(body)}-${randomUUID().slice(0, 6)}`,
    body, category, is_anonymous: true, author_id: null,
    reply_to_id: replyToId || null,
    tracking_code_hash: createHash("sha256").update(trackingCode).digest("hex"),
});
return reply({ ok: true, trackingCode }, 201);
```

Checklist de anonimato (regra principal do projeto):

- [ ] A rota **não** importa `cookies()` nem `createSupabaseServerClient`.
- [ ] Nada de IP, `user-agent` ou `x-forwarded-for` em banco ou log. Não use `console.log(request)`.
- [ ] Na Vercel ou na Cloudflare, os logs da plataforma podem guardar o IP. Desligue os logs dessa rota ou use um plano ou config que anonimize os IPs. Confirme com um advogado (Marco Civil).
- [ ] `submitted_at` não é exibido no feed para anônimos: a view usa `approved_at`.
- [ ] O token do dispositivo vira hash com sal e dia, então não dá para rastrear entre dias.

No front, inclua o widget do Turnstile no `PostComposer`, só no modo Anônimo. Mande o campo `cf-turnstile-response` no `FormData`.

## Passo 6 — Login e publicação com perfil

`src/app/actions/auth.ts` (hoje usa um cookie mock):

- `login`: `supabase.auth.signInWithPassword({ email, password })`.
- `signup`: `supabase.auth.signUp({ email, password, options: { data: { nickname } } })`. O trigger `handle_new_user` cria o perfil. Valide antes se o apelido já existe.
- `logout`: `supabase.auth.signOut()`.
- Insígnia **Recém-chegado**: dê no callback de confirmação de e-mail (`grant_badge(user, 'newcomer')`, via service role). Dê **Fundador** se a contagem de contas confirmadas for ≤ 500.

`src/app/actions/posts.ts` → `submitProfilePost`:

1. `const { data: { user } } = await supabase.auth.getUser()`.
2. Limpe as imagens com `sharp`, como no passo 5.
3. Faça o `insert` em `posts` com `is_anonymous: false, author_id: user.id` usando o **cliente com sessão**: a RLS valida.

`src/app/actions/interactions.ts`:

| Função | Implementação |
|---|---|
| `togglePostLike` | `insert`/`delete` em `post_likes`. O trigger cuida da última curtida e da regra dos 10 min. |
| `toggleCommentLike` | idem em `comment_likes` |
| `addComment` | `insert` em `comments` (a RLS bloqueia suspensos e banidos) |
| `reportComment` | `insert` em `comment_reports` |
| `approveQueueItem` / `rejectQueueItem` | `update posts set status, rejection_reason` + `insert` em `moderation_log` + notificação para o autor, se não for anônimo |
| `resolveReport` | `update comment_reports set resolved_at` + `update comments set removed_at` ou `is_hidden = false` |

Depois de cada mutação, chame `revalidatePath("/")` ou `refresh()` (veja `node_modules/next/dist/docs/app/api-reference/functions/`).

## Passo 7 — Implementar `src/lib/services/supabase.ts`

Mapeie cada método da interface:

| Serviço | Consulta |
|---|---|
| `posts.listFeed` | `public_posts`, com filtro de `category`, `is_pinned` primeiro e `published_at desc`. Com busca, use `rpc('search_posts', { term })`. |
| `posts.getBySlug` | `public_posts` por `slug` + `post_images` + `post_last_like` (join com `profiles` para apelido e `like_style`) |
| `posts.listUpdates` | `public_posts` onde `reply_to_id = id` |
| `posts.listByAuthor` | `public_posts` onde `author_id = id` (anônimos nunca aparecem: o `author_id` deles é nulo) |
| `posts.listComments` | `comments` + `profiles`, montando a árvore de 1 nível |
| `calendar.listUpcoming` | `public_calendar_dates` |
| `profiles.getByNickname` | `public_profiles` + `user_badges` + `badges` + contagens |
| `moderation.*` | `posts` com status `new` e `in_review` (cliente com sessão de editor), `comment_reports`, `moderation_log` |
| `auth.getViewer` | `supabase.auth.getUser()` + `profiles` |
| `tracking.getStatus` | via **service role**: `posts` por `tracking_code_hash = sha256(code)`, retornando só status, motivo e slug |

Converta o formato do banco para os tipos de `src/types/index.ts`, por exemplo `author: null` quando `is_anonymous`. Depois troque em `src/lib/services/index.ts`:

```ts
export const services: Services = supabaseServices;
```

e apague `src/lib/mock/` e o cookie `MOCK_SESSION_COOKIE`.

### Super curtidas (limite diário)

O front já chama a Server Action `superLikePost` (em `src/app/actions/interactions.ts`). No Supabase, `services.posts.superLike` vira uma chamada só:

```ts
const { data: remaining, error } = await supabase.rpc("give_super_like", { target_post: postId });
```

- A função `give_super_like` confere o estilo escolhido, o limite de **3 por dia** (o dia vira no horário de Brasília), uma super curtida por post, e grava a curtida, a super curtida e a "última curtida" com o estilo. Dois cliques ao mesmo tempo não passam do limite.
- O saldo do dia para montar o `Viewer` vem de `supabase.rpc("super_likes_left")`.
- Ao montar o feed, leia `post_last_like.style` junto com o apelido para preencher `post.lastLike`.
- Para mudar o limite, troque o `3` em `super_likes_left` e `SUPER_LIKES_PER_DAY` em `src/lib/constants.ts`.

## Passo 8 — Vínculo com o Hubbe

O projeto cita uma "API de integração que já existe". Fluxo sugerido:

1. Em Configurações, o usuário informa o nick e recebe um código. Ele coloca o código na missão (motto) do personagem.
2. Uma Server Action consulta a API do Hubbe e confere o código.
3. Grava `hubbe_nickname`, `hubbe_motto` e `hubbe_verified_at` (via service role) e dá a insígnia `verified`.

Guarde o token da API em variável de ambiente.

## Passo 9 — Deploy

1. Suba o repositório na Vercel ou na Cloudflare Pages e configure as variáveis do passo 1.
2. Em Supabase → Authentication → URL Configuration, coloque o domínio de produção.
3. Rode o Lighthouse (mobile e desktop, meta ≥ 90) e teste os fluxos do plano de lançamento.

## Ordem sugerida (plano de lançamento do projeto)

| Etapa | Passos deste guia |
|---|---|
| 1 — Feed | 1, 2, 3, 4, 5, 6 (login e publicação), 7 (posts, auth, tracking, moderação) |
| 2 — Comunidade | 6 (interações), 7 (comentários e perfis), 8 |
| 3 — Recompensas e leaks | posts LEAK no painel (`LeakScheduler` → insert com service role) e insígnias (já no SQL) |

## Pontos ainda em aberto no projeto

Não bloqueiam o código, mas mudam configurações:

- Idade mínima (o cadastro pede "16 anos ou mais") e a forma de verificação exigida pelo ECA Digital: consultar um advogado.
- Duração da suspensão (X dias) e se as advertências expiram.
- Cor do nick "especial" (hoje `#C9A7FF`, com contraste AA no Preto).
- Retenção de logs exigida pelo Marco Civil × a rota anônima.
