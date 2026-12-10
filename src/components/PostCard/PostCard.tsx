import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/Avatar/Avatar";
import { Countdown } from "@/components/Countdown/Countdown";
import { Icon } from "@/components/Icon/Icon";
import { NickName } from "@/components/NickName/NickName";
import { PostPoll } from "@/components/PostPoll/PostPoll";
import { QuotedPost } from "@/components/QuotedPost/QuotedPost";
import { Tag } from "@/components/Tag/Tag";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDateTime, formatRelative, toExcerpt } from "@/lib/format";
import type { Post, Viewer } from "@/types";
import { PostActions } from "./PostActions";
import { PostMenu } from "./PostMenu";
import "./post-card.css";

interface PostCardProps {
    post: Post;
    viewer: Viewer | null;
    /** Nível do título, para manter a hierarquia da página (h2/h3 na timeline, h1 na página do post). */
    headingLevel?: "h1" | "h2" | "h3";
    /** Na página do post o título não é link e o tempo aparece por extenso. */
    isDetail?: boolean;
    /** Primeiro post visível: a imagem dele pode ser o LCP, então não é lazy. */
    isAboveFold?: boolean;
}

/** Post em formato de linha da timeline (estilo Twitter): avatar à esquerda, conteúdo à direita. */
export function PostCard({ post, viewer, headingLevel = "h2", isDetail = false, isAboveFold = false }: PostCardProps) {
    const Heading = headingLevel;
    const isTeaser = post.teaserUntil !== null && new Date(post.teaserUntil).getTime() > Date.now();
    const authorLabel = post.author ? `@${post.author.nickname}` : "Anônimo";
    const heading = post.title;
    // Na página do post o h1 é obrigatório: sem título, usa o começo do texto (só para leitor de tela e buscadores,
    // já que o texto completo aparece logo abaixo).
    const hiddenHeading = !heading && isDetail ? (isTeaser ? `Leak em contagem regressiva de ${authorLabel}` : toExcerpt(post.body, 70)) : null;
    const time = formatRelative(post.publishedAt);
    const images = post.images.slice(0, 4);
    const extraImages = post.images.length - images.length;

    const classes = ["post-card", post.isLeak && "post-card--leak", isDetail && "post-card--detail"].filter(Boolean).join(" ");

    return (
        <article className={classes} id={isDetail ? undefined : `post-${post.id}`}>
            {post.repostedBy && !isDetail && (
                <p className="post-card__reposted">
                    <Icon name="repost" size={16} />
                    <span>
                        <Link className="post-card__reposted-link" href={`/profile/${encodeURIComponent(post.repostedBy)}`}>
                            @{post.repostedBy}
                        </Link>{" "}
                        repostou
                    </span>
                </p>
            )}
            <div className="post-card__aside">
                <Avatar nickname={post.author && !post.author.isDeleted ? post.author.nickname : null} color={post.author?.nickColor} paint={post.author?.nickPaint} imageUrl={post.author?.isDeleted ? null : post.author?.avatarUrl} />
            </div>

            <div className="post-card__main">
                <header className="post-card__header">
                    <div className="post-card__byline">
                        {post.author ? (
                            post.author.isDeleted ? (
                                <span className="post-card__deleted">Conta excluída</span>
                            ) : (
                                <Link className="post-card__author-link" href={`/profile/${encodeURIComponent(post.author.nickname)}`}>
                                    <NickName nickname={post.author.nickname} color={post.author.nickColor} paint={post.author.nickPaint} role={post.author.role} />
                                </Link>
                            )
                        ) : (
                            <span className="post-card__anonymous">Anônimo</span>
                        )}
                        <span className="post-card__dot" aria-hidden="true">
                            ·
                        </span>
                        <time className="post-card__time" dateTime={post.publishedAt} title={formatDateTime(post.publishedAt)}>
                            {isDetail ? (
                                formatDateTime(post.publishedAt)
                            ) : (
                                <>
                                    <span aria-hidden="true">{time.short}</span>
                                    <span className="visually-hidden">{time.long}</span>
                                </>
                            )}
                        </time>
                    </div>
                    <div className="post-card__header-side">
                        <div className="post-card__tags">
                            {post.isPinned && (
                                <Tag variant="pinned" icon={<Icon name="pin" size={14} />}>
                                    Destaque
                                </Tag>
                            )}
                            <Tag variant={post.category === "rare" ? "rare" : "category"}>{CATEGORY_LABELS[post.category]}</Tag>
                        </div>
                        <PostMenu postId={post.id} authorLabel={authorLabel} postAuthorId={post.author?.id ?? null} viewer={viewer} isDetail={isDetail} />
                    </div>
                </header>

                {post.replyTo && <QuotedPost quote={post.replyTo} />}

                <div className="post-card__content">
                    {hiddenHeading && <Heading className="visually-hidden">{hiddenHeading}</Heading>}
                    {heading && (
                        // Título é só texto: a publicação é lida inteira no próprio feed, sem abrir outra página.
                        <Heading className={`post-card__title${isDetail ? " post-card__title--detail" : ""}`}>{heading}</Heading>
                    )}

                    {isTeaser ? (
                        <p className="post-card__teaser">
                            <Icon name="lock" size={18} />
                            <span>
                                Revelação em <Countdown className="post-card__countdown" target={post.teaserUntil!} />
                            </span>
                        </p>
                    ) : (
                        <p className="post-card__body">{post.body}</p>
                    )}
                </div>

                {post.poll && !isTeaser && <PostPoll postId={post.id} slug={post.slug} poll={post.poll} isLoggedIn={viewer !== null} />}

                {post.quoteOf && <QuotedPost quote={post.quoteOf} kind="quote" />}

                {images.length > 0 && (
                    <ul className={`post-card__gallery post-card__gallery--${images.length}`}>
                        {images.map((image, index) => (
                            <li key={image.id} className="post-card__media">
                                <Image
                                    className={`post-card__image${isTeaser ? " post-card__image--teaser" : ""}`}
                                    src={image.url}
                                    width={image.width}
                                    height={image.height}
                                    alt={isTeaser ? "Imagem escondida até a revelação" : image.alt}
                                    sizes={images.length === 1 ? "(min-width: 768px) 360px, 80vw" : "(min-width: 768px) 180px, 40vw"}
                                    preload={isAboveFold && index === 0}
                                    loading={isAboveFold && index === 0 ? "eager" : "lazy"}
                                />
                                {extraImages > 0 && index === images.length - 1 && (
                                    <span className="post-card__more">+{extraImages}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                <PostActions
                    postId={post.id}
                    slug={post.slug}
                    shareTitle={post.title ?? toExcerpt(post.body, 80)}
                    postAuthorId={post.author?.id ?? null}
                    commentCount={post.commentCount}
                    likeCount={post.likeCount}
                    viewerHasLiked={post.viewerHasLiked}
                    lastLike={post.lastLike}
                    updateCount={post.updateCount}
                    repostCount={post.repostCount}
                    viewerHasReposted={post.viewerHasReposted}
                    viewer={viewer}
                    isDetail={isDetail}
                />
            </div>
        </article>
    );
}
