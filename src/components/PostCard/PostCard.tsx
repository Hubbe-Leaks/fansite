import Link from "next/link";
import { Avatar } from "@/components/Avatar/Avatar";
import { Countdown } from "@/components/Countdown/Countdown";
import { Icon } from "@/components/Icon/Icon";
import { MentionText } from "@/components/MentionText/MentionText";
import { NickName } from "@/components/NickName/NickName";
import { PixelIcon } from "@/components/PixelIcon/PixelIcon";
import { PostPoll } from "@/components/PostPoll/PostPoll";
import { QuotedPost } from "@/components/QuotedPost/QuotedPost";
import { Tag } from "@/components/Tag/Tag";
import { CATEGORY_IMAGES, PINNED_IMAGE } from "@/lib/categoryImages";
import { CATEGORY_LABELS } from "@/lib/constants";
import { formatDateTime, formatRelative, toExcerpt } from "@/lib/format";
import { splitTitle } from "@/lib/postTitle";
import type { Post, Viewer } from "@/types";
import { PostActions } from "./PostActions";
import { PostGallery } from "./PostGallery";
import { PostMenu } from "./PostMenu";
import "./post-card.css";

interface PostCardProps {
    post: Post;
    viewer: Viewer | null;
    headingLevel?: "h1" | "h2" | "h3";
    isDetail?: boolean;
    isAboveFold?: boolean;
    /** Cantos arredondados quando o card encosta no topo ou no fim da caixa da lista (o último fica sem linha embaixo). */
    roundTop?: boolean;
    roundBottom?: boolean;
}

/** Post em formato de linha da timeline (estilo Twitter): avatar à esquerda, conteúdo à direita. */
export function PostCard({ post, viewer, headingLevel = "h2", isDetail = false, isAboveFold = false, roundTop = false, roundBottom = false }: PostCardProps) {
    const Heading = headingLevel;
    const isTeaser = post.teaserUntil !== null && new Date(post.teaserUntil).getTime() > Date.now();
    const authorLabel = post.author ? `@${post.author.nickname}` : "Anônimo";
    const split = post.title ? { title: post.title, body: post.body } : splitTitle(post.body ?? "");
    const heading = split.title || null;
    const bodyText = split.body;
    const hiddenHeading = !heading && isDetail ? (isTeaser ? `Leak em contagem regressiva de ${authorLabel}` : toExcerpt(post.body, 70)) : null;
    const time = formatRelative(post.publishedAt);

    const classes = ["post-card", post.isLeak && "post-card--leak", isDetail && "post-card--detail", roundTop && "post-card--round-top", roundBottom && "post-card--round-bottom"]
        .filter(Boolean)
        .join(" ");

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
                                <Tag variant="pinned" icon={<PixelIcon src={PINNED_IMAGE} size={16} />}>
                                    Destaque
                                </Tag>
                            )}
                            <Tag variant={post.category === "rare" ? "rare" : "category"} icon={<PixelIcon src={CATEGORY_IMAGES[post.category]} size={16} />}>
                                {CATEGORY_LABELS[post.category]}
                            </Tag>
                        </div>
                        <PostMenu postId={post.id} authorLabel={authorLabel} postAuthorId={post.author?.id ?? null} viewer={viewer} isDetail={isDetail} />
                    </div>
                </header>

                {post.replyTo && <QuotedPost quote={post.replyTo} />}

                <div className="post-card__content">
                    {hiddenHeading && <Heading className="visually-hidden">{hiddenHeading}</Heading>}
                    {heading && (
                        <Heading className={`post-card__title${isDetail ? " post-card__title--detail" : ""}`}>
                            <MentionText text={heading} />
                        </Heading>
                    )}

                    {isTeaser ? (
                        <p className="post-card__teaser">
                            <Icon name="lock" size={18} />
                            <span>
                                Revelação em <Countdown className="post-card__countdown" target={post.teaserUntil!} />
                            </span>
                        </p>
                    ) : (
                        bodyText && (
                            <p className="post-card__body">
                                <MentionText text={bodyText} />
                            </p>
                        )
                    )}
                </div>

                {post.poll && !isTeaser && <PostPoll postId={post.id} slug={post.slug} poll={post.poll} isLoggedIn={viewer !== null} />}

                {post.quoteOf && <QuotedPost quote={post.quoteOf} kind="quote" />}

                {post.images.length > 0 && <PostGallery images={post.images} isTeaser={isTeaser} isAboveFold={isAboveFold} />}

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
