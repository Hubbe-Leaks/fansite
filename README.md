# Leaks — fansite do Hubbe Hotel

Next.js 16 (App Router) + TypeScript + CSS puro (BEM). Backend planejado: Supabase. Veja [docs/backend.md](docs/backend.md).

## Rodar

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
npm run optimize:brand # regera logo/ícones WebP a partir de ../logo
```

## Testar com dados mock

Hoje tudo roda com dados falsos (`src/lib/mock/data.ts`). No login, qualquer senha com 8+ caracteres funciona:

Senha de exemplo: `leaks123`.

| E-mail | Entra como | Para testar |
|---|---|---|
| `admin@leaks.com` | **@Leaks** — Admin | Painel da equipe; cor e selo próprios da equipe |
| `editor@leaks.com` | **@DudaEditora** — Editora | Painel da equipe |
| `solido@leaks.com` | **@Mari.Cores** — Membro | Recompensa "Cor do nick livre" desbloqueada (nick rosa) |
| `brilho@leaks.com` | **@Nina.Brilho** — Membro | Nível 2 "Nick brilhante" desbloqueado (azul com brilho) |
| `gradiente@leaks.com` | **@LendaDoHotel** — Membro | Recompensa máxima "Nick gradiente" desbloqueada (laranja → roxo) |
| qualquer outro | **@Rafa.Raros** — Membro | Membro comum |

A cor do nick é escolhida no **perfil → Editar perfil → Cor do nick** (avatar no cabeçalho → Ver perfil).
No mock a escolha fica na memória do servidor: reiniciar o `npm start` volta às cores originais.

Códigos de acompanhamento de exemplo em `/track`: `HL-7Q2K` (aprovada), `HL-R3J8` (reprovada).

## Onde está cada coisa

- `src/styles/tokens.css`: tokens da marca (cores, tipografia, espaçamentos, cantos retos, temas escuro e claro).
- `src/components/Button`: botões primário, secundário e terciário. A vitrine fica em `/design-system`.
- `src/components/PostComposer`: publicação com escolha obrigatória entre perfil e Anônimo.
- `src/lib/services`: camada de dados. Troque o mock pelo Supabase aqui.
- `supabase/migrations/0001_init.sql`: schema, RLS, triggers e cron.
