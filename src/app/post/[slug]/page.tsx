import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/Button/Button";
import { CommentSection } from "@/components/CommentSection/CommentSection";
import { Icon } from "@/components/Icon/Icon";
import { PostCard } from "@/components/PostCard/PostCard";
import { toExcerpt } from "@/lib/format";
import { services } from "@/lib/services";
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

    const isTeaser = post.teaserUntil !== null && new Date(post.teaserUntil).getTime() > Date.now();
    const title = post.title ?? toExcerpt(post.body, 60);
    // Teaser: a prévia não revela o conteúdo e o Google não indexa antes da revelação.
    const description = isTeaser ? "Leak em contagem regressiva. Volte na hora da revelação!" : toExcerpt(post.body, 155);

    return {
        title,
        description,
        robots: isTeaser ? { index: false, follow: true } : undefined,
        openGraph: {
            title,
            description,
            type: "article",
            images: !isTeaser && post.images[0] ? [{ url: post.images[0].url, alt: post.images[0].alt }] : undefined,
        },
    };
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
