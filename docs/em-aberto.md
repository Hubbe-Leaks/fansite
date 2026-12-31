# Em aberto — decisões que ainda serão definidas

Lista única do que **não deve ser implementado** até a definição. Ao decidir, atualize este arquivo, o código e
`docs/insignias-e-recompensas.pdf` (gerado por `scripts/build-badges-pdf.py`).

## 1. Punições (decidido e implementado em 15/12/2026)

**Situação:** pronto. Tela em **Painel → Punições** (`/panel/sanctions`), migração `0018_sanctions.sql` e regras públicas na FAQ.

- **Escada:** aviso (só orientação, não conta) → advertência (conta por 90 dias) → suspensão de 3 dias (2 advertências
  valendo) → suspensão de 7 dias (se já foi suspenso no último ano) → banimento (2 suspensões no mesmo ano). O painel
  sugere o próximo degrau (`src/lib/sanctions.ts`); a equipe confirma ou escolhe outro.
- **Motivos graves** (dados pessoais, golpe, ódio/assédio, conteúdo adulto, farm) podem pular etapas.
- **Suspensão = só leitura:** não comenta, curte, reposta, vota nem publica com perfil (RLS + mensagens claras + faixa no topo).
- **Banimento:** a conta sai do site e o login avisa que foi banida. Por farm, retira todas as insígnias.
- **Quem pode:** editor aplica aviso, advertência e suspensão de 3 dias; admin também 7 dias, banimento e desfazer.
  Ninguém pune a equipe (retirar o acesso antes).
- **Transparência:** a pessoa recebe aviso com tipo, motivo, detalhe e prazo; tudo vai para o registro de ações.
- **Contestação:** "fale com a equipe nos canais oficiais". Os links das redes em `SOCIAL_LINKS` ainda estão vazios.

## 2. Insígnias e recompensas (decidido em 15/12/2026)

**Situação:** implementado na migração `0019_badges_v1.sql`, com as respostas da usuária ao `docs/insignias-pendencias-v1.pdf`.

- **Coleção completa (recompensa suprema):** só Bronze, Prata e Ouro (12). Verificado (fora da v1) e as raras não contam.
- **Fundador:** insígnia **rara** (nível próprio, fora de Bronze/Prata/Ouro) para as **50** primeiras contas criadas, equipe incluída; automático no cadastro. Não conta para as cores nem para a coleção (migrações 0020 e 0021).
- **Sempre por aqui:** 30 dias seguidos **com interação** (comentar, curtir, repostar, votar, publicar), no horário de Brasília.
- **Recém-chegado:** depois das 24 h de carência anti-farm (na primeira interação depois disso).
- **Veterano:** rotina diária `daily-progress` já concede.
- **Cores do nick** (definidas por Claude para manter o engajamento sem cansar): cor livre com 2 Bronze (primeiro
  ganho rápido), nick brilhante com 2 Prata ou Ouro, gradiente com 1 Ouro + 2 Prata ou Ouro.
- **Farm:** banimento por farm retira todas as insígnias.
- **Curtidas personalizadas:** ficam escondidas no site enquanto a super curtida estiver fora (decidido em 15/12/2026). As insígnias que liberam cada estilo continuam contando.
- **Ícones:** os 22 de insígnias e recompensas já existem em `public/badges`. Falta só o ícone do filtro “Enquetes”.

## 3. Integração com a API do Hubbe (fora da v1)

**Situação:** fora da v1 (decidido em 15/12/2026). Pausada até chegarem as informações abaixo. Nada implementado. Plano completo em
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

## 4. Super curtidas (fora da v1)

**Situação:** fora da v1 (decidido em 15/12/2026). Desligadas em 04/12/2026 porque poluíam o feed; voltam numa versão mais elaborada. Chave:
`SUPER_LIKES_ENABLED` em `src/lib/constants.ts`.

- Com a chave em `false`: some o botão "Super", o selo "Super curtida de @…", a cor/explosão no coração e o cartão
  "Curtida personalizada" do perfil. A ação `superLikePost` recusa no servidor.
- Continua pronto e intacto: banco (`super_likes`, `like_style`), serviços, `LikeBurst`, `LikeStylePicker` e as
  recompensas de estilo de curtida (o PDF de insígnias ainda as descreve).
- Ao retomar, definir: onde a super curtida aparece sem poluir o feed, limite diário, e se os estilos continuam
  presos a insígnias.

## 5. Fansite oficial do Hotel Habbug (31/12/2026)

**Situação:** textos aplicados (rodapé, FAQ, cadastro, privacidade, login, título e descrição para o Google, frase "O que rola no Habbug, antes de todo mundo." e insígnia Verificado com "Vincular a conta do Habbug" na migração `0026_habbug_verified_badge.sql`). Faltam:

- **Link do rodapé:** preencher `HABBUG_URL` em `src/lib/constants.ts` com o endereço do site do Habbug. Enquanto estiver vazio, "Hotel Habbug" aparece sem link.
- ~~**Imagem de compartilhamento**~~: feita em 31/12/2026 com a logo nova (fundo marinho #002B5E), gerada por `node scripts/optimize-brand.mjs logo`.
- **Integração com a conta do Habbug** (insígnia Verificado e personagem do hotel): depende da API do Habbug.
