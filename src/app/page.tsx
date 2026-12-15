import type { Metadata } from "next";
import Link from "next/link";
import { CategoryNav, FeedAuthorNav, FeedSearch, FeedSortNav, buildFeedHref } from "@/components/FeedFilters/FeedFilters";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { PostCard } from "@/components/PostCard/PostCard";
import { PostComposer } from "@/components/PostComposer/PostComposer";
import { CATEGORIES, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/constants";
import { FEED_AUTHORS, FEED_SORTS, parseFeedAuthors, parseFeedSort } from "@/lib/feed";
import { toExcerpt } from "@/lib/format";
import { absoluteUrl, CATEGORY_SEO } from "@/lib/seo";
import { services } from "@/lib/services";
import type { PostCategory, QuotedPostSummary } from "@/types";
import "./home.css";

interface HomeProps {
    searchParams: Promise<{ category?: string; q?: string; sort?: string; author?: string; replyTo?: string; quote?: string; welcome?: string }>;
}

function parseFilters(params: Awaited<HomeProps["searchParams"]>) {
    const category = CATEGORIES.includes(params.category as PostCategory) ? (params.category as PostCategory) : undefined;
    const search = params.q?.trim() || undefined;
    return { category, search, sort: parseFeedSort(params.sort), authors: parseFeedAuthors(params.author) };
}

/**
 * Início usa o título padrão do site; cada categoria tem título, descrição e endereço próprios.
 * Busca, ordenação e filtro de autor não são indexados (geram páginas quase iguais às da categoria).
 */
export async function generateMetadata({ searchParams }: HomeProps): Promise<Metadata> {
    const { category, search, sort, authors } = parseFilters(await searchParams);
    if (sort !== "recent" || authors.length > 0) {
        return {
            robots: { index: false, follow: true },
            alternates: { canonical: category ? `/?category=${category}` : "/" },
        };
    }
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
    const filters = parseFilters(params);
    const { category, search, sort, authors } = filters;

    const referenceSlug = params.replyTo ?? params.quote ?? null;
    const [viewer, feed, counts, referenceTarget] = await Promise.all([
        services.auth.getViewer(),
        services.posts.listFeed({ category, search, sort, authors }),
        services.posts.countByCategory(),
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
    const isFiltered = Boolean(category || search) || sort !== "recent" || authors.length > 0;
    const sortLabel = FEED_SORTS.find((item) => item.id === sort)?.label;
    const authorLabel = FEED_AUTHORS.filter((item) => authors.includes(item.id))
        .map((item) => item.label)
        .join(" + ");
    const title = search
        ? `Resultados para “${search}”`
        : category
          ? CATEGORY_SEO[category].title
          : sort !== "recent"
            ? `${sortLabel} do hotel`
            : "Novidades do hotel";

    return (
        <section className="feed">
            {!isFiltered && (
                <JsonLd
                    data={{
                        "@context": "https://schema.org",
                        "@type": "WebSite",
                        name: SITE_NAME,
                        alternateName: "Leaks: notícias do hotel",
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
                <div className="feed__sidebar">
                    <FeedSearch state={filters} />
                    <FeedSortNav state={filters} />
                    <div className="feed__categories">
                        <CategoryNav state={filters} counts={counts} />
                    </div>
                    <FeedAuthorNav state={filters} />
                </div>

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
                                }${authors.length > 0 ? ` · ${authorLabel}` : ""}.`}{" "}
                                <Link className="feed__clear" href={buildFeedHref({ sort: "recent", authors: [] })}>
                                    Limpar filtros
                                </Link>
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
