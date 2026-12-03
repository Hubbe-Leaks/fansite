import { CategoryNav, FeedSearch } from "@/components/FeedFilters/FeedFilters";
import { PostCard } from "@/components/PostCard/PostCard";
import { PostComposer } from "@/components/PostComposer/PostComposer";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { toExcerpt } from "@/lib/format";
import { services } from "@/lib/services";
import type { PostCategory, QuotedPostSummary } from "@/types";
import "./home.css";

interface HomeProps {
    searchParams: Promise<{ category?: string; q?: string; replyTo?: string; welcome?: string }>;
}

export default async function HomePage({ searchParams }: HomeProps) {
    const params = await searchParams;
    const category = CATEGORIES.includes(params.category as PostCategory) ? (params.category as PostCategory) : undefined;
    const search = params.q?.trim() || undefined;

    const [viewer, feed, replyTarget] = await Promise.all([
        services.auth.getViewer(),
        services.posts.listFeed({ category, search }),
        params.replyTo ? services.posts.getBySlug(params.replyTo) : Promise.resolve(null),
    ]);

    const replyTo: QuotedPostSummary | null = replyTarget
        ? {
              id: replyTarget.id,
              slug: replyTarget.slug,
              authorLabel: replyTarget.author ? `@${replyTarget.author.nickname}` : "Anônimo",
              excerpt: toExcerpt(replyTarget.title ?? replyTarget.body),
          }
        : null;

    const posts = [...feed.pinned, ...feed.posts];
    const isFiltered = Boolean(category || search);
    const title = category ? CATEGORY_LABELS[category] : "Início";

    return (
        <section className="feed">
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
                            <p className="feed__subtitle">O que rola no Hubbe Hotel, antes de todo mundo.</p>
                        </div>

                        {params.welcome && (
                            <p className="feed__welcome" role="status">
                                Conta criada! Confirme seu e-mail para ganhar a insígnia Recém-chegado.
                            </p>
                        )}

                        <div className="feed__composer" id="composer">
                            <h2 className="visually-hidden">Publicar</h2>
                            <PostComposer key={replyTo?.id ?? "new"} viewer={viewer} replyTo={replyTo} />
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
