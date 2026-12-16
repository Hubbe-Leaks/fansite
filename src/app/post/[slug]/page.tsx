import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/Button/Button";
import { CommentSection } from "@/components/CommentSection/CommentSection";
import { Icon } from "@/components/Icon/Icon";
import { JsonLd } from "@/components/JsonLd/JsonLd";
import { PostCard } from "@/components/PostCard/PostCard";
import { CATEGORY_LABELS, SITE_NAME } from "@/lib/constants";
import { toExcerpt } from "@/lib/format";
import { splitTitle } from "@/lib/postTitle";
import { absoluteUrl, CATEGORY_SEO, DEFAULT_OG_IMAGE } from "@/lib/seo";
import { services } from "@/lib/services";
import type { Comment, Post } from "@/types";
import "./post-page.css";

interface PostPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
    const { slug } = await params;
    const post = await services.posts.getBySlug(slug);
    if (!post) {
        return { title: "Publicação não encontrada" };
    }

    const isTeaser = isTeaserActive(post);
    const title = post.title ?? toExcerpt(splitTitle(post.body).title, 60);
    const description = isTeaser
        ? "Leak em contagem regressiva no Leaks. Volte na hora da revelação para ver a novidade do hotel!"
        : toExcerpt(post.body, 155);
    const url = `/post/${post.slug}`;
    const author = post.author && !post.author.isDeleted ? post.author : null;

    return {
        title,
        description,
        robots: isTeaser ? { index: false, follow: true } : undefined,
        alternates: { canonical: url },
        authors: author ? [{ name: `@${author.nickname}`, url: `/profile/${encodeURIComponent(author.nickname)}` }] : [{ name: "Anônimo" }],
        openGraph: {
            title,
            description,
            url,
            type: "article",
            publishedTime: post.publishedAt,
            section: CATEGORY_LABELS[post.category],
            images:
                !isTeaser && post.images[0]
                    ? [{ url: post.images[0].url, alt: post.images[0].alt, width: post.images[0].width, height: post.images[0].height }]
                    : [DEFAULT_OG_IMAGE],
        },
        twitter: { card: "summary_large_image" },
    };
}

function isTeaserActive(post: Post): boolean {
    return post.teaserUntil !== null && new Date(post.teaserUntil).getTime() > Date.now();
}

/** Pessoa do schema.org: com perfil, aponta para a página dele; anônimo fica só com o nome. */
function personOf(author: Post["author"]) {
    return author && !author.isDeleted
        ? { "@type": "Person", name: `@${author.nickname}`, url: absoluteUrl(`/profile/${encodeURIComponent(author.nickname)}`) }
        : { "@type": "Person", name: author?.isDeleted ? "Conta excluída" : "Anônimo" };
}

/**
 * Dados estruturados do post: DiscussionForumPosting (conteúdo da comunidade, com curtidas e comentários)
 * + BreadcrumbList (Início › categoria › post). Teaser não recebe, porque não é indexado.
 */
function postJsonLd(post: Post, comments: Comment[]) {
    const url = absoluteUrl(`/post/${post.slug}`);
    const visibleComments = comments.filter((comment) => !comment.isHidden).slice(0, 10);
    return [
        {
            "@context": "https://schema.org",
            "@type": "DiscussionForumPosting",
            "@id": url,
            url,
            mainEntityOfPage: url,
            headline: post.title ?? toExcerpt(splitTitle(post.body).title, 110),
            text: post.body,
            datePublished: post.publishedAt,
            inLanguage: "pt-BR",
            articleSection: CATEGORY_LABELS[post.category],
            author: personOf(post.author),
            image: post.images.map((image) => absoluteUrl(image.url)),
            isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
            commentCount: post.commentCount,
            interactionStatistic: [
                { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: post.likeCount },
                { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: post.commentCount },
            ],
            comment: visibleComments.map((comment) => ({
                "@type": "Comment",
                text: comment.body,
                datePublished: comment.createdAt,
                author: personOf(comment.author),
                interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: comment.likeCount },
            })),
        },
        {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
                { "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: CATEGORY_SEO[post.category].title, item: absoluteUrl(`/?category=${post.category}`) },
                { "@type": "ListItem", position: 3, name: post.title ?? toExcerpt(splitTitle(post.body).title, 60), item: url },
            ],
        },
    ];
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug } = await params;
    const post = await services.posts.getBySlug(slug);
    if (!post) {
        notFound();
    }

    const [viewer, comments, updates] = await Promise.all([
        services.auth.getViewer(),
        services.posts.listComments(post.id),
        services.posts.listUpdates(post.id),
    ]);

    return (
        <section className="post-page">
            {!isTeaserActive(post) && postJsonLd(post, comments).map((data) => <JsonLd key={String(data["@type"])} data={data} />)}
            <div className="post-page__container">
                <nav className="post-page__breadcrumb" aria-label="Navegação">
                    <Link className="post-page__back" href="/">
                        <Icon name="chevron" size={16} className="post-page__back-icon" />
                        Voltar ao feed
                    </Link>
                </nav>

                <div className="post-page__post">
                    <PostCard post={post} viewer={viewer} headingLevel="h1" isDetail isAboveFold />
                </div>

                <div className="post-page__reply">
                    <p className="post-page__reply-text">
                        Publicações não são editadas. Tem uma novidade ou correção? Publique uma atualização que marca esta.
                    </p>
                    <Button href={`/?replyTo=${post.slug}#composer`} variant="secondary" icon={<Icon name="reply" />}>
                        Publicar atualização
                    </Button>
                </div>

                {updates.length > 0 && (
                    <div className="post-page__updates" id="updates">
                        <h2 className="post-page__updates-title">Atualizações ({updates.length})</h2>
                        <ul className="post-page__updates-list">
                            {updates.map((update) => (
                                <li key={update.id}>
                                    <PostCard post={update} viewer={viewer} headingLevel="h3" />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="post-page__comments" id="comments">
                    <CommentSection
                        key={post.id}
                        postId={post.id}
                        postAuthorId={post.author?.id ?? null}
                        initialComments={comments}
                        viewer={viewer}
                        loginHref={`/login?redirectTo=/post/${post.slug}`}
                    />
                </div>
            </div>
        </section>
    );
}
