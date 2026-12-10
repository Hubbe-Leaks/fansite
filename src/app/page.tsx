import type { Metadata } from "next";
import { CategoryNav, FeedSearch } from "@/components/FeedFilters/FeedFilters";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { PostCard } from "@/components/PostCard/PostCard";
import { PostComposer } from "@/components/PostComposer/PostComposer";
import { CATEGORIES, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { toExcerpt } from "@/lib/format";
import { absoluteUrl, CATEGORY_SEO } from "@/lib/seo";
import { services } from "@/lib/services";
import type { PostCategory, QuotedPostSummary } from "@/types";
import "./home.css";

interface HomeProps {
    searchParams: Promise<{ category?: string; q?: string; replyTo?: string; quote?: string; welcome?: string }>;
}

function parseFilters(params: Awaited<HomeProps["searchParams"]>) {
    const category = CATEGORIES.includes(params.category as PostCategory) ? (params.category as PostCategory) : undefined;
    const search = params.q?.trim() || undefined;
    return { category, search };
}

/**
 * Início usa o título padrão do site; cada categoria tem título, descrição e endereço próprios.
 * Busca não é indexada (resultado muda o tempo todo e gera páginas quase iguais).
 */
export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
    const { category, search } = parseFilters(await searchParams);
    if (search) {
        return {
            title: `Busca: “${search}”`,
            robots: { index: false, follow: true },
            alternates: { canonical: category ? `/?category=${category}` : "/" },
        };
    }
    if (category) {
        const seo = CATEGORY_SEO[category];
        const url = `/?category=${category}`;
        return {
            title: seo.title,
            description: seo.description,
            alternates: { canonical: url },
            openGraph: { title: seo.title, description: seo.description, url },
        };
    }
    return {
        alternates: { canonical: "/" },
        openGraph: { url: "/", description: SITE_DESCRIPTION },
    };
}

export default async function HomePage({ searchParams }: HomeProps) {
    const params = await searchParams;
    const { category, search } = parseFilters(params);

    // ?replyTo= abre o formulário como atualização; ?quote= como "repostar com comentário".
    const referenceSlug = params.replyTo ?? params.quote ?? null;
    const [viewer, feed, referenceTarget] = await Promise.all([
        services.auth.getViewer(),
        services.posts.listFeed({ category, search }),
        referenceSlug ? services.posts.getBySlug(referenceSlug) : Promise.resolve(null),
    ]);

    const reference: QuotedPostSummary | null = referenceTarget
        ? {
              id: referenceTarget.id,
              slug: referenceTarget.slug,
              authorLabel: referenceTarget.author ? `@${referenceTarget.author.nickname}` : "Anônimo",
              excerpt: toExcerpt(referenceTarget.title ?? referenceTarget.body),
          }
        : null;
    const replyTo = params.replyTo ? reference : null;
    const quoteOf = !params.replyTo && params.quote ? reference : null;

    const posts = [...feed.pinned, ...feed.posts];
    const isFiltered = Boolean(category || search);
    const title = search ? `Resultados para “${search}”` : category ? CATEGORY_SEO[category].title : "Novidades do hotel";

    return (
        <section className="feed">
            {!isFiltered && (
                <JsonLd
                    data={{
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        name: SITE_NAME,
                        alternateName: "Leaks — notícias do hotel",
                        url: absoluteUrl("/"),
                        description: SITE_DESCRIPTION,
                        inLanguage: "pt-BR",
                        publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/"), logo: absoluteUrl("/brand/logo-320.webp") },
                        potentialAction: {
                            "@type": "SearchAction",
                            target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/")}?q={search_term_string}` },
                            "query-input": "required name=search_term_string",
                        },
                    }}
                />
            )}
            <div className="feed__container">
                {/* Coluna esquerda: busca + categorias. No celular/tablet só a busca aparece (categorias ficam no hambúrguer). */}
                <div className="feed__sidebar">
                    <FeedSearch activeCategory={category} search={search} />
                    <div className="feed__categories">
                        <CategoryNav activeCategory={category} search={search} />
                    </div>
                </div>

                {/* Coluna central: card de publicação + card das postagens, separados por gap. */}
                <div className="feed__timeline">
                    <div className="feed__panel">
                        <div className="feed__heading">
                            <h1 className="feed__title">{title}</h1>
                            <p className="feed__subtitle">{SITE_TAGLINE}</p>
                        </div>

                        {params.welcome && (
                            <p className="feed__welcome" role="status">
                                Conta pronta! Boas-vindas ao Leaks.
                            </p>
                        )}

                        <div className="feed__composer" id="composer">
                            <h2 className="visually-hidden">Publicar</h2>
                            <PostComposer key={`${replyTo ? "reply" : quoteOf ? "quote" : "new"}-${reference?.id ?? ""}`} viewer={viewer} replyTo={replyTo} quoteOf={quoteOf} />
                        </div>
                    </div>

                    <div className="feed__posts">
                        <h2 className="visually-hidden">{isFiltered ? "Resultados" : "Publicações"}</h2>
                        {isFiltered && (
                            <p className="feed__count" role="status">
                                {`${posts.length} ${posts.length === 1 ? "publicação encontrada" : "publicações encontradas"}${
                                    search ? ` para “${search}”` : ""
                                }.`}
                            </p>
                        )}

                        {posts.length === 0 ? (
                            <div className="feed__empty">
                                <p className="feed__empty-title">Nada por aqui ainda.</p>
                                <p className="feed__empty-text">Tente outra categoria ou outra palavra. Viu algo no hotel? Publique acima.</p>
                            </div>
                        ) : (
                            <ul className="feed__list">
                                {posts.map((post, index) => (
                                    <li key={post.id}>
                                        <PostCard post={post} viewer={viewer} headingLevel="h3" isAboveFold={index === 0} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
