# Diretrizes do projeto

## 1. Acessibilidade, usabilidade, UX e UI

Toda decisão, criação ou alteração deve seguir **100%**:

- **WCAG** na versão atual (mínimo nível AA).
- **10 Heurísticas de Nielsen** (visibilidade do status, correspondência com o mundo real, controle e liberdade, consistência e padrões, prevenção de erros, reconhecimento em vez de memorização, flexibilidade e eficiência, design estético e minimalista, recuperação de erros, ajuda e documentação).

## 2. Identidade visual

Use sempre a identidade visual existente da marca/projeto (cores, tipografia, espaçamentos, componentes, tom). **Não saia do padrão.** Antes de criar algo novo, reaproveite tokens, variáveis e componentes já existentes.

## 3. Idioma

- **Código em inglês**: nomes de classes, variáveis, funções, arquivos e mensagens de commit.
- **Respostas em português**: toda explicação, resumo, comentários no código ou conversa com o usuário deve ser em português (pt-BR).

## 4. Nomenclatura CSS — BEM

Use o padrão **BEM** (Block, Element, Modifier):

| Parte              | Sintaxe                     | Exemplo             |
|--------------------|-----------------------------|---------------------|
| Block              | `.block`                    | `.hero`             |
| Element            | `.block__element`           | `.hero__title`      |
| Modifier           | `.block--modifier`          | `.button--primary`  |
| Element + Modifier | `.block__element--modifier` | `.form__input--ddd` |

Regras:

- Nomes em inglês, minúsculos, palavras separadas por hífen (`.product-card__price`).
- Elementos nunca encadeiam outros elementos (`.card__body__title` ❌ → `.card__title` ✅).
- Modificadores são sempre usados **junto** com a classe base no HTML:
  ```html
  <input class="form__input form__input--ddd" type="text">
  ```

## 5. Estrutura de seções

Toda seção deve seguir esta estrutura, onde `section-name` é o nome da seção:

```html
<section class="section-name">
    <div class="section-name__container">
        <!-- content -->
    </div>
</section>
```

Exemplo:

```html
<section class="hero">
    <div class="hero__container">
        <h1 class="hero__title">Title</h1>
        <p class="hero__text">Text</p>
    </div>
</section>
```

### 5.1 Comportamento responsivo do `__container`

Abordagem **mobile-first**:

| Resolução         | Regra do `__container`                                                           |
|-------------------|----------------------------------------------------------------------------------|
| 414px (base)      | `padding-left` / `padding-right`: **4%**                                         |
| 768px             | `padding-left` / `padding-right`: **6%**                                         |
| Desktop (≥1200px) | `padding-left` / `padding-right`: **0**, `width: 1140px`, centralizado na section |

> O breakpoint desktop usa `1200px` para que o container de 1140px nunca encoste nas bordas nem gere scroll horizontal.

```css
/* Base — 414px */
.hero__container {
    padding-left: 4%;
    padding-right: 4%;
}

/* Tablet — 768px */
@media (min-width: 768px) {
    .hero__container {
        padding-left: 6%;
        padding-right: 6%;
    }
}

/* Desktop */
@media (min-width: 1200px) {
    .hero__container {
        width: 1140px;
        padding-left: 0;
        padding-right: 0;
        margin-left: auto;
        margin-right: auto;
    }
}
```

## 6. Regras de CSS

### 6.1 Classes estilizadas separadamente

Cada classe deve ser estilizada **isoladamente**. **Não** use seletores descendentes/combinados entre classes.

❌ **Errado** (classes em conjunto):

```css
.form__row .form__input {
    flex: 1 1 0;
    min-width: 0;
}

.form__row .form__input--ddd {
    max-width: 80px;
}
```

✅ **Correto** (classes separadas):

```css
.form__row {
    display: flex;
    gap: 16px;
}

.form__input {
    flex: 1 1 0;
    min-width: 0;
}

.form__input--ddd {
    max-width: 80px;
}
```

### 6.2 Boas práticas gerais

- Não estilizar por tag (`section h2 {}`) nem por ID (`#hero {}`); sempre por classe BEM.
- Evitar `!important`.
- **Espaçamento entre elementos irmãos via `gap`, nunca `margin-top`/`margin-bottom`**: agrupe os irmãos em uma `div` wrapper (elemento BEM, ex.: `.solutions__content`) com `display: flex` + `gap`. O agrupamento segue os frames de auto-layout do Figma — cada frame com gap vira um wrapper com o mesmo gap.
  ```html
  <div class="solutions__content">
      <h3 class="solutions__card-title">Title</h3>
      <p class="solutions__card-text">Text</p>
  </div>
  ```
  ```css
  .solutions__content {
      display: flex;
      flex-direction: column;
      gap: 8px;
  }
  ```
- Media queries agrupadas por classe ou ao final do arquivo, sempre mobile-first (`min-width`).
- Unidades: `px` para bordas e tamanhos fixos, `%`/`rem` para espaçamentos e fontes quando fizer sentido.
- Uma propriedade por linha, indentação de 4 espaços.

## 7. Performance e otimização (meta: PageSpeed ≥ 90/100)

Todo código deve ser escrito pensando em performance, com meta mínima de **90/100 no PageSpeed Insights, tanto em mobile quanto em desktop**. O mobile é o mais exigente e deve ser a prioridade.

### 7.1 Métricas-alvo (Core Web Vitals)

| Métrica                        | Meta     |
|--------------------------------|----------|
| LCP (Largest Contentful Paint) | ≤ 2.5s   |
| CLS (Cumulative Layout Shift)  | ≤ 0.1    |
| INP (Interaction to Next Paint)| ≤ 200ms  |
| TBT (Total Blocking Time)      | ≤ 200ms  |
| FCP (First Contentful Paint)   | ≤ 1.8s   |

### 7.2 HTML

- HTML semântico e enxuto; evitar `div` desnecessárias e aninhamento profundo.
- Declarar `lang`, `charset` e `viewport` no `<head>`:
  ```html
  <html lang="pt-BR">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ```
- Ordem no `<head>`: meta tags → preconnect/preload → CSS crítico → CSS restante → scripts com `defer`.
- Usar `preconnect` para domínios externos essenciais (fontes, CDN):
  ```html
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  ```
- Fazer `preload` apenas do recurso do LCP (imagem principal do hero) e da fonte principal — nunca de tudo.

### 7.3 Imagens

- Formatos modernos: **WebP** ou **AVIF**, com fallback quando necessário via `<picture>`.
- Sempre definir `width` e `height` (evita CLS).
- Imagens abaixo da dobra: `loading="lazy"` e `decoding="async"`.
- Imagem do LCP (geralmente o hero): **nunca** lazy; usar `fetchpriority="high"`.
- Servir tamanhos responsivos com `srcset` e `sizes`, alinhados aos breakpoints do projeto (414 / 768 / 1140):
  ```html
  <img
      class="hero__image"
      src="hero-768.webp"
      srcset="hero-414.webp 414w, hero-768.webp 768w, hero-1140.webp 1140w"
      sizes="(min-width: 1200px) 1140px, 100vw"
      width="1140"
      height="640"
      alt="Description"
      fetchpriority="high">
  ```
- Ícones e ilustrações simples em **SVG** (inline quando pequenos e reutilizados poucas vezes).
- Comprimir todas as imagens antes de subir (qualidade ~75–85 para WebP).

### 7.4 Fontes

- Preferir fontes do sistema ou no máximo **2 famílias** e poucos pesos.
- Hospedar localmente em **WOFF2** sempre que possível.
- Usar `font-display: swap`:
  ```css
  @font-face {
      font-family: "Inter";
      src: url("/fonts/inter-400.woff2") format("woff2");
      font-weight: 400;
      font-display: swap;
  }
  ```
- Fazer `preload` só da fonte usada acima da dobra.
- Definir fallback com métricas próximas para reduzir CLS (`size-adjust` quando necessário).

### 7.5 CSS

- CSS crítico (acima da dobra) inline no `<head>`; restante carregado sem bloquear renderização.
- Remover CSS não utilizado; não importar frameworks inteiros para usar poucas classes.
- Minificar em produção.
- Não usar `@import` dentro de CSS (cria cadeia de requisições).
- Animar apenas `transform` e `opacity` (evitar animar `width`, `height`, `top`, `left`, `margin`).
- Reservar espaço para elementos que carregam depois (banners, embeds, imagens) com `aspect-ratio` ou dimensões fixas:
  ```css
  .video__frame {
      aspect-ratio: 16 / 9;
      width: 100%;
  }
  ```
- Usar `content-visibility: auto` em seções longas abaixo da dobra quando fizer sentido:
  ```css
  .testimonials {
      content-visibility: auto;
      contain-intrinsic-size: auto 800px;
  }
  ```

### 7.6 Acessibilidade e boas práticas (também contam no PageSpeed)

- Todas as imagens com `alt` descritivo (ou `alt=""` se decorativas).
- Contraste de cores adequado (WCAG AA).
- Botões e links com nome acessível; áreas de toque com no mínimo 48×48px no mobile.
- Hierarquia de títulos correta (`h1` único, sem pular níveis).
- `meta description` e `title` em todas as páginas.

## 8. Custo zero (obrigatório)

Tudo no projeto deve ser **100% gratuito** e **não pode consumir créditos, tokens, dinheiro nem cota paga de nada**:

- Só serviços em plano gratuito (ex.: Supabase Free ou local via Docker, Vercel Hobby, Cloudflare Turnstile) e bibliotecas open source.
- Nada de recurso pago ou "pago por uso": add-ons, planos Pro, transformação de imagens do Supabase, APIs de IA ou qualquer API cobrada por chamada/token.
- Processamento (imagens, desfoque, redimensionamento) feito no nosso servidor com ferramentas gratuitas (ex.: `sharp`).
- Respeitar os limites do plano gratuito (ex.: Supabase Free: 500 MB de banco, 1 GB de Storage; projetos inativos são pausados).
- Se algo só existir pago, **avisar antes** e propor uma alternativa gratuita.

## 9. Comentários no código

Comentário só para **explicar o que uma função faz** (um resumo curto acima da função, em pt-BR).

- **Não** comentar o óbvio nem marcar seções: nada de `/* Block: icon */`, `/* Estilos do header */` ou `// botão de enviar`. O DevTools (F12) e os nomes BEM já mostram isso.
- **Não** comentar cada linha, propriedade CSS ou bloco de JSX.
- Regra de negócio, segurança ou contraste que não dá para entender só lendo o código vai na descrição da função, não espalhada pelo arquivo.

❌ **Errado:**

```css
/* ---------- Block: post-poll ---------- */
.post-poll {
    display: flex; /* coluna */
}
```

✅ **Correto:**

```css
.post-poll {
    display: flex;
}
```

```ts
/** Lê as opções da enquete enviadas no formulário e devolve as opções limpas ou a mensagem de erro. */
export function parsePollOptions(values: FormDataEntryValue[]) {
```
