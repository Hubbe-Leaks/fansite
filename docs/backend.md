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

## Passo 0 — Supabase local (pelo terminal, opcional e recomendado)

O CLI do Supabase já está no projeto (`devDependency`) e a pasta `supabase/` tem a configuração. Com o Docker aberto:

| Comando | O que faz |
|---|---|
| `npm run db:start` | Sobe Banco, Auth, Storage, API e Studio no seu PC e aplica `supabase/migrations/` |
| `npm run db:status` | Mostra as URLs e as chaves **locais** (só valem no seu PC) |
| `npm run db:reset` | Apaga o banco local e aplica as migrations do zero |
| `npm run db:types` | Gera `src/types/supabase.ts` a partir do banco |
| `npm run db:stop` | Desliga tudo (os dados locais ficam guardados) |

- Studio (painel visual): http://127.0.0.1:54323 · E-mails de confirmação de teste: http://127.0.0.1:54324
- Para o site usar o banco local, preencha o `.env.local` com a `API_URL` e a chave `anon` de `npm run db:status`.
- Quando estiver tudo certo, envie para a nuvem com `npx supabase login`, `npx supabase link --project-ref <id>` e `npx supabase db push`.

## O que já está ligado ao Supabase

Com `LEAKS_DATA_SOURCE=supabase` no `.env.local`, já funcionam com o banco de verdade:

- **Login, cadastro, saída e confirmação de e-mail** (`src/app/actions/auth.ts` e `src/app/auth/confirm/route.ts`).
- **Feed, busca, categorias, página do post, comentários, perfil e calendário** (`src/lib/services/supabase.ts`).
- **Curtir, super curtida, comentar, responder, denunciar e publicar com perfil (só texto)**.
- **Cor do nick e curtida personalizada**.
- **Imagens (Storage)**: foto e banner do perfil e fotos das publicações com perfil (`supabase/migrations/0002_storage.sql`).

- **Publicação anônima e rastreio pelo código** (`src/app/api/anonymous-posts/route.ts`, `src/lib/anonymous.ts`,
  `supabase/migrations/0003_anonymous.sql`).

- **Painel da equipe** (`supabase/migrations/0004_moderation.sql`): fila (aprovar, aprovar com ajuste de digitação,
  reprovar com motivo, desfazer em até 10 min), denúncias (remover ou restaurar), posts LEAK (agora ou agendado, teaser e
  data no calendário) e registro de ações. Cada ação é uma função do banco que confere o papel, grava o registro e avisa
  o autor (só em publicações com perfil) na mesma transação. O painel não usa a service role.

Tudo o que o site faz já passa pelo Supabase; o mock só é usado com `LEAKS_DATA_SOURCE` vazio.

- **Avisos** (`/notifications` + sino no cabeçalho, `supabase/migrations/0005_notifications_teaser.sql`): aprovação e
  reprovação das publicações com perfil. A pessoa só consegue marcar como lido (grant só na coluna `read_at`).
- **Imagens de LEAK em contagem regressiva**: o servidor gera com o `sharp` uma versão reduzida a 48 px e ampliada com
  desfoque (os detalhes deixam de existir no arquivo). A view `public_post_images` entrega a desfocada durante o teaser e
  o original depois; o Storage recusa o original até a revelação.

- **Limpeza do Storage** (`supabase/migrations/0006_storage_cleanup.sql` + `/api/cron/storage-cleanup`): o banco anota
  na fila os arquivos que deixaram de ser usados (post apagado, imagens de post reprovado, foto/banner de conta excluída)
  e a rota apaga pela API do Storage (apagar pelo SQL deixaria o arquivo ocupando espaço). Imagens de posts **reprovados**
  saem 10 minutos depois da decisão (fim do "Desfazer"), sem esperar os 30 dias: podem conter dados pessoais.
  O post fica até o cron de 30 dias, para o rastreio mostrar o motivo. Falhas ficam na fila e tentam de novo (até 5 vezes).
  Agendamento: Cron da Vercel em `vercel.json` (1 vez por dia, grátis no Hobby). Na Vercel, crie a variável `CRON_SECRET`
  (`openssl rand -hex 32`): a Vercel a envia como `Authorization: Bearer`. Para rodar à mão:
  `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/storage-cleanup`.

Em aberto (não implementar sem decisão): punições e regras de insígnias/recompensas — veja `docs/em-aberto.md`.

Segurança aplicada:

- As chaves ficam **só no servidor** (sem `NEXT_PUBLIC_`): o navegador nunca fala direto com o Supabase.
- Sessão em cookie **httpOnly + SameSite=Lax** (+ Secure em produção): o JavaScript da página não lê o token.
- O usuário vem sempre de `getClaims()` (JWT verificado), nunca de um parâmetro; ids passam por validação de UUID.
- Mensagem única para e-mail inexistente e senha errada (não revela quem tem conta); cadastro responde igual para e-mail novo ou repetido.
- RLS reforçada: só dá para comentar e curtir posts públicos, e quem publica não preenche campos do servidor (`sanitize_member_post`).
- Erros do banco só aparecem para a pessoa quando são mensagens nossas (`raise exception`); o resto vira mensagem genérica.
- Confirmação de e-mail obrigatória, senha mínima de 8, links de redirecionamento com caminho exato.
- Imagens: só o servidor grava no Storage (service role, caminho gerado no servidor), sempre depois do `sharp`
  (formato conferido pelo conteúdo, limite de pixels contra "bombas de descompressão", WebP sem EXIF).
  `post-images` é **privado**: `/api/post-images/<post>/<arquivo>.webp` lê com a sessão de quem pede e a política do
  Storage só libera posts públicos (ou a equipe). Mesmo 404 para "não existe" e "sem permissão"; cache só no navegador.
- Tudo no plano gratuito: sem a transformação de imagens do Supabase (paga); o redimensionamento é feito pelo `sharp`.
- Funções internas (`grant_badge`, `evaluate_progress`, `bump_anonymous_limit`) não podem ser chamadas pela API;
  as de moderação exigem login e recusam quem não é da equipe. Para auditar: `has_function_privilege` em `pg_proc`.

## Passo 1 — Criar o projeto

1. Crie um projeto em supabase.com (plano gratuito), na região **São Paulo (sa-east-1)**.
2. Em **Authentication → Providers**, deixe só **Email**. Ative "Confirm email" e senha mínima de 8.
   Em **Authentication → Emails → Confirm signup**, cole o modelo de `supabase/templates/confirmation.html`
   (link com `token_hash`, que funciona em qualquer aparelho). Em **URL Configuration**, use o seu domínio como Site URL
   e adicione só `https://SEU-DOMINIO/auth/confirm` nas Redirect URLs.
3. Em **Database → Extensions**, ative `pg_cron`, `pg_trgm` e `unaccent`.
4. Copie `.env.example` para `.env.local` e preencha:

| Variável | Onde pegar | Exposta ao navegador? |
|---|---|---|
| `LEAKS_DATA_SOURCE` | `supabase` para usar o banco (vazio = dados de exemplo) | não |
| `SUPABASE_URL` | Project Settings → API | **não** (só servidor) |
| `SUPABASE_ANON_KEY` | Project Settings → API | **não** (só servidor) |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API | **nunca** |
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

Conta oficial e equipe (migração `0008_team_owner.sql`):

- **Uma vez só**, depois de criar a conta **Leaks** no site: em **Table Editor → profiles**, na linha do `Leaks`, mude
  `role` para `admin` e `is_owner` para `true`. Só pode existir uma conta oficial. Pelo painel do Supabase (service
  role) a troca é permitida; pelo site, ninguém consegue mudar `is_owner`.
- Daí em diante, quem dá ou retira acesso é a conta oficial, na tela **Painel → Equipe** (`set_member_role`, com
  registro no log). Só ela publica posts LEAK.
- Os demais admins/editores moderam: fila (aprovar/reprovar), denúncias e registro. Nenhum admin consegue mudar o papel
  de ninguém, nem o próprio: o trigger `guard_profile_update` bloqueia.

Denúncia e exclusão de publicações (migração `0010_post_reports.sql`):

- Quem está logado denuncia uma publicação pelo menu ⋯ (tabela `post_reports`, uma denúncia por pessoa por post).
- A equipe vê em **Painel → Denúncias**: **Manter** (`dismiss_post_reports`, arquiva as denúncias) ou, só admin,
  **Apagar** (`delete_post`). Admin também apaga pelo menu ⋯ do próprio post. Tudo vai para o registro.

Repostar (migração `0011_reposts.sql`):

- **Repostar**: tabela `reposts` (uma vez por pessoa por post; dá para desfazer). Não cria conteúdo, então não passa pela
  fila. O feed ordena por `activity_at` (o repost mais recente sobe o post, com "@apelido repostou") e o perfil mostra
  as publicações da pessoa e as que ela repostou.
- **Repostar com comentário**: publicação nova com `quote_of_id` (passa pela fila). É diferente da atualização
  (`reply_to_id`), que marca uma novidade ou correção da mesma história.

Enquete (migração `0012_polls.sql`):

- `poll_options` (2 a 4 por post, até 60 caracteres) entram junto com a publicação e passam pela fila. `poll_votes`: um
  voto por pessoa por enquete (dá para trocar ou tirar). A contagem pública vem da view `public_poll_options`; ninguém vê
  em quem os outros votaram.

> Aviso do Supabase: as views rodam com permissão do dono (é proposital, para filtrar colunas). O painel pode exibir um alerta de "security definer view". Ele é esperado aqui, porque as views só expõem colunas públicas.

## Passo 3 — Clientes do Supabase

`src/lib/supabase/server.ts` (com a sessão do usuário, para Server Components e Actions):

```ts
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createSupabaseServerClient() {
    const store = await cookies();
    return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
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

export const supabaseAdmin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
});
```

O Next 16 usa `proxy.ts` no lugar de `middleware.ts`; veja `node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`. Crie `src/proxy.ts` para renovar a sessão em cada requisição, seguindo o guia "Server-Side Auth for Next.js" do Supabase. **Exclua** `/api/anonymous-posts` do matcher, para que essa rota nunca toque em sessão.

## Passo 4 — Storage (imagens) — pronto

A migration `supabase/migrations/0002_storage.sql` cria tudo (vale para o local e, com `db push`, para a nuvem):

| Bucket | Leitura | Limite | O que guarda |
|---|---|---|---|
| `profile-media` | pública | 2 MB, só WebP | `<id da conta>/avatar-<uuid>.webp` e `banner-<uuid>.webp` |
| `post-images` | **privada** (pela rota `/api/post-images/...`) | 3 MB, só WebP | `<id do post>/<uuid>.webp` |

- Ninguém grava direto pela API: não há política de escrita em `storage.objects`. O servidor grava com a service role,
  depois de recriar a imagem com o `sharp` (`src/lib/images.ts`).
- Trocar ou remover a foto/banner apaga o arquivo antigo. Se as imagens de uma publicação falharem, o post e os arquivos
  são desfeitos para a pessoa tentar de novo.
- Falta (próximas etapas): versão desfocada para posts LEAK em teaser e limpeza dos arquivos de posts reprovados
  (o cron do passo 2 apaga as linhas; os arquivos precisam de uma rotina que chame `storage.remove`).

## Passo 5 — Publicação anônima e rastreio — pronto

Fluxo de `POST /api/anonymous-posts` (o proxy não roda nesta rota e o navegador envia com `credentials: "omit"`):

1. **Limite de 5 por dia por dispositivo**: HMAC(token aleatório do navegador + dia, `DEVICE_HASH_SALT`), contado de
   forma atômica por `bump_anonymous_limit` (só a service role chama). Não é gravado junto do post e some no dia seguinte.
2. Imagens recriadas com `sharp` (formato conferido pelo conteúdo, sem EXIF), como nas publicações com perfil.
3. Post com `is_anonymous = true`, `author_id = null`, horário de envio **arredondado para a hora cheia**.
4. Código `HL-XXXX-XXXX` (~1 trilhão de combinações). O banco guarda só **HMAC(código, `TRACKING_CODE_SECRET`)**:
   com um vazamento do banco, ainda não dá para testar códigos sem o segredo.

Rastreio (`/track`): o código vai no corpo de uma Server Action (nunca na URL, histórico ou logs) e a resposta traz só
status, motivo e link. A coluna `tracking_code_hash` nem pode ser lida por `anon`/`authenticated` (grant por coluna).

Produção (tudo gratuito):

- Gere `TRACKING_CODE_SECRET` e `DEVICE_HASH_SALT` com `openssl rand -hex 32`. Trocar o `TRACKING_CODE_SECRET` invalida os
  códigos já entregues.
- Na Vercel, não ative logs de corpo de requisição para `/api/anonymous-posts` e revise a retenção dos logs de acesso.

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
