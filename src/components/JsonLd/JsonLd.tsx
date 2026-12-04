/**
 * Dados estruturados (schema.org) para o Google entender a página.
 * O `<` é escapado para que um texto da comunidade nunca feche a tag <script>.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
