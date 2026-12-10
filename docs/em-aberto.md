# Em aberto — decisões que ainda serão definidas

Lista única do que **não deve ser implementado** até a definição. Ao decidir, atualize este arquivo, o código e
`docs/insignias-e-recompensas.pdf` (gerado por `scripts/build-badges-pdf.py`).

## 1. Punições (a definir)

**Situação:** em aberto. Não há tela nem ação de punir no painel.

O que já existe e pode ser reaproveitado quando for decidido:

- Tabela `sanctions` (tipos `notice`, `warning`, `suspension`, `ban`) e colunas `suspended_until` / `banned_at` em `profiles`.
- A RLS já bloqueia comentar e curtir de quem está suspenso ou banido; banido não aparece em `public_profiles`.
- O registro de ações já conhece "Advertiu", "Suspendeu" e "Baniu".
- A página `/rules` descreve uma escada provisória (Advertência 1 → Advertência 2 → Suspensão → banimento), que **precisa ser
  confirmada ou reescrita** junto com a decisão.

Perguntas para decidir:

- Quais degraus existem e quantas advertências levam a cada um?
- Quanto dura a suspensão? O que a pessoa suspensa ainda pode fazer (ler, publicar, editar perfil)?
- Quem pode aplicar cada punição (editor ou só admin)? Banimento precisa de dois da equipe?
- A pessoa recebe aviso em `/notifications` com o motivo? Existe recurso/contestação?
- Advertências expiram com o tempo?
- Banimento por farm retira insígnias (o campo `revoked_at` já existe)?

## 2. Insígnias e recompensas (a confirmar)

**Situação:** implementado com regras **propostas**, ainda não confirmadas. Detalhes em `docs/insignias-e-recompensas.pdf`.

- Regras de desbloqueio da cor do nick: nível 1 = 3 insígnias Bronze, nível 2 = 2 Prata ou Ouro, nível 3 = 2 Ouro.
- **Decidido (10/12/2026):** recompensa suprema "Fundo do perfil" = coleção completa (todas as insígnias); cor livre com a
  grade do hotel por cima (migração `0013_profile_background.sql`). Falta incluir no `docs/insignias-e-recompensas.pdf`.
- Concessão automática de **Verificado** (depende do vínculo com o Hubbe) e de **Fundador** (500 primeiras contas confirmadas).
  Sem Fundador, a super curtida "Fundador" fica sem dono.
- Registro de dias seguidos de acesso, necessário para **Sempre por aqui**.
- Retirada automática das insígnias ganhas com farm.
- Recém-chegado: hoje não é dada automaticamente na confirmação do e-mail.
- No mock, curtidas personalizadas liberam por quantidade de insígnias; no banco, pela insígnia específica.
- Ícones de todas as insígnias e recompensas (22 a desenhar).

## 3. Integração com a API do Hubbe (pausada)

**Situação:** pausada a pedido, até chegarem as informações abaixo. Nada implementado. Plano completo em
`docs/integracao-hubbe.pdf` (gerado por `scripts/build-hubbe-pdf.py`).

Resumo do plano: verificação da conta do Hubbe por código temporário na missão (`GET /users/{nickname}`), guardando o
**id** do Hubbe (único por conta do Leaks); no perfil, selo de verificado, boneco e emblemas; token só no servidor
(`HUBBE_API_TOKEN`); cache de ~10 min (limite de 250 consultas); não guardar ID do Discord nem lista de amigos.

Falta para retomar:

- `HUBBE_API_TOKEN` no `.env.local` (e depois na Vercel), colocado pela usuária.
- Endereço do gerador de imagem do boneco (a API só devolve o código `figure`).
- Endereço das imagens dos emblemas e como ligar o número do emblema (vem no usuário) ao código (`/badges/{codigo}`).
- Autorização do Hubbe e confirmação de que o token é gratuito, sem cobrança por consulta.
- Decisão sobre "nick próprio": (a) só selo; (b) nick do Leaks igual ao do Hubbe; (c) nicks do Hubbe reservados ao dono.
- Decisão sobre "conquistas": a API não tem conquistas por usuário; mostrar emblemas atende?

## 4. Super curtidas (desligadas)

**Situação:** desligadas em 04/12/2026 porque poluíam o feed; voltam numa versão mais elaborada. Chave:
`SUPER_LIKES_ENABLED` em `src/lib/constants.ts`.

- Com a chave em `false`: some o botão "Super", o selo "Super curtida de @…", a cor/explosão no coração e o cartão
  "Curtida personalizada" do perfil. A ação `superLikePost` recusa no servidor.
- Continua pronto e intacto: banco (`super_likes`, `like_style`), serviços, `LikeBurst`, `LikeStylePicker` e as
  recompensas de estilo de curtida (o PDF de insígnias ainda as descreve).
- Ao retomar, definir: onde a super curtida aparece sem poluir o feed, limite diário, e se os estilos continuam
  presos a insígnias.
