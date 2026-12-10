# Leaks — fansite do Hubbe Hotel

Next.js 16 (App Router) + TypeScript + CSS puro (BEM). Backend planejado: Supabase. Veja [docs/backend.md](docs/backend.md).

## Rodar

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
npm run optimize:brand # regera logo/ícones WebP a partir de ../logo
```

## Fonte dos dados: Supabase local ou mock

- **Supabase local** (com o Docker aberto): `npm run db:start` e, no `.env.local`, `LEAKS_DATA_SOURCE=supabase` + `SUPABASE_URL` + `SUPABASE_ANON_KEY`
  (valores de `npm run db:status`). O `supabase/seed.sql` cria as contas abaixo com a senha `leaks123` e e-mails já confirmados.
  Cadastros novos recebem o e-mail de confirmação no Mailpit local: http://127.0.0.1:54324. Painel do banco: http://127.0.0.1:54323.
- **Mock** (sem banco): deixe `LEAKS_DATA_SOURCE` vazio. Os dados vêm de `src/lib/mock/data.ts` e qualquer senha com 8+ caracteres entra.

Senha de exemplo: `leaks123` (só para o banco local; nunca use contas de exemplo em produção).

| E-mail | Entra como | Para testar |
|---|---|---|
| `admin@leaks.com` | **@Leaks** — Admin | Painel da equipe; cor e selo próprios da equipe |
| `editor@leaks.com` | **@DudaEditora** — Editora | Painel da equipe |
| `solido@leaks.com` | **@Mari.Cores** — Membro | Recompensa "Cor do nick livre" desbloqueada (nick rosa) |
| `brilho@leaks.com` | **@Nina.Brilho** — Membro | Nível 2 "Nick brilhante" desbloqueado (azul com brilho) |
| `gradiente@leaks.com` | **@LendaDoHotel** — Membro | Recompensa máxima "Nick gradiente" desbloqueada (laranja → roxo) |
| `rafa@leaks.com` (no mock: qualquer outro) | **@Rafa.Raros** — Membro | Membro comum (com super curtida Coração azul) |
| `supremo@leaks.com` (só no Supabase local) | **@Supremo** — Membro | **Tudo desbloqueado e em uso**: as 14 insígnias, todas as recompensas, nick gradiente e a recompensa suprema "Tema do perfil" (fundo roxo + blocos roxo-noite, como o perfil da Steam) |

A personalização é feita direto no próprio perfil (avatar no cabeçalho → Ver perfil). Foto e banner: passe o mouse e clique.
Cor do nick: lápis ao lado do nick. Tema do perfil (recompensa suprema: fundo da página + cor dos blocos): ícone ✨ ao lado do nick.
No mock a escolha fica na memória do servidor: reiniciar o `npm start` volta às cores originais.

Códigos de acompanhamento de exemplo em `/track` (só no mock): `HL-7Q2K` (aprovada), `HL-R3J8` (reprovada). Com o Supabase, use o código `HL-XXXX-XXXX` recebido ao publicar como Anônimo; a verificação anti-robô usa as chaves de teste da Cloudflare, que sempre aprovam.

## Onde está cada coisa

- `src/styles/tokens.css`: tokens da marca (cores, tipografia, espaçamentos, cantos retos, temas escuro e claro).
- `src/components/Button`: botões primário, secundário e terciário. A vitrine fica em `/design-system`.
- `src/components/PostComposer`: publicação com escolha obrigatória entre perfil e Anônimo.
- `src/lib/services`: camada de dados. Troque o mock pelo Supabase aqui.
- `supabase/migrations/0001_init.sql`: schema, RLS, triggers e cron.
