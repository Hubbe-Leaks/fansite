"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { fetchComments } from "@/app/actions/comments";
import { superLikePost, togglePostLike } from "@/app/actions/interactions";
import { CommentSection } from "@/components/CommentSection/CommentSection";
import { Icon } from "@/components/Icon/Icon";
import { LikeButton } from "@/components/LikeButton/LikeButton";
import { RepostMenu } from "./RepostMenu";
import { ShareMenu } from "./ShareMenu";
import { SUPER_LIKES_ENABLED } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { Comment, LikeStyle, Viewer } from "@/types";

interface PostActionsProps {
    postId: string;
    slug: string;
    /** Título ou começo do texto, para o compartilhamento nativo do celular. */
    shareTitle: string;
    postAuthorId: string | null;
    commentCount: number;
    likeCount: number;
    viewerHasLiked: boolean;
    lastLike: { nickname: string; style: LikeStyle } | null;
    updateCount: number;
    repostCount: number;
    viewerHasReposted: boolean;
    viewer: Viewer | null;
    /** Na página do post os comentários já aparecem abaixo; aqui o botão só leva até eles. */
    isDetail: boolean;
}

/**
 * Ações do post. No feed, "Comentários" expande a conversa no próprio card (como no LinkedIn),
 * carregando os comentários só quando a pessoa abre.
 */
export function PostActions({
    postId,
    slug,
    shareTitle,
    postAuthorId,
    commentCount,
    likeCount,
    viewerHasLiked,
    lastLike,
    updateCount,
    repostCount,
    viewerHasReposted,
    viewer,
    isDetail,
}: PostActionsProps) {
    const panelId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [comments, setComments] = useState<Comment[] | null>(null);
    const [count, setCount] = useState(commentCount);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, startLoading] = useTransition();

    function toggleComments() {
        const next = !isOpen;
        setIsOpen(next);
        if (next && comments === null) {
            startLoading(async () => {
                try {
                    setComments(await fetchComments(postId));
                    setError(null);
                } catch {
                    setError("Não foi possível carregar os comentários. Tente de novo.");
                }
            });
        }
    }

    return (
        <>
            <footer className="post-card__footer">
                {isDetail ? (
                    <Link className="post-card__action" href="#comments" data-tooltip="Comentar">
                        <Icon name="comment" />
                        <span>
                            {formatNumber(count)}
                            <span className="visually-hidden"> comentários</span>
                        </span>
                    </Link>
                ) : (
                    <button
                        type="button"
                        className={`post-card__action${isOpen ? " post-card__action--active" : ""}`}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={toggleComments}
                        data-tooltip={isOpen ? "Fechar comentários" : "Comentar"}
                    >
                        <Icon name="comment" />
                        <span>
                            {formatNumber(count)}
                            <span className="visually-hidden"> comentários. {isOpen ? "Recolher" : "Ver"} comentários</span>
                        </span>
                    </button>
                )}
                <RepostMenu postId={postId} slug={slug} count={repostCount} isReposted={viewerHasReposted} isLoggedIn={viewer !== null} />
                <LikeButton
                    count={likeCount}
                    liked={viewerHasLiked}
                    isLoggedIn={viewer !== null}
                    viewerNickname={viewer?.nickname}
                    lastLike={lastLike}
                    onToggle={togglePostLike.bind(null, postId)}
                    label="Curtir publicação"
                    superLike={
                        SUPER_LIKES_ENABLED && viewer && viewer.likeStyle !== "default"
                            ? { style: viewer.likeStyle, initialRemaining: viewer.superLikesLeft, onSuper: superLikePost.bind(null, postId) }
                            : null
                    }
                    actionsBeforeSuper={<ShareMenu slug={slug} title={shareTitle} />}
                />
                {updateCount > 0 && (
                    <Link className="post-card__update" href={`/post/${slug}#updates`}>
                        <Icon name="reply" size={18} />
                        Ver atualização
                    </Link>
                )}
            </footer>

            {!isDetail && (
                <div id={panelId} className="post-card__comments" hidden={!isOpen} aria-busy={isLoading || undefined}>
                    {isOpen && isLoading && (
                        <p className="post-card__comments-status" role="status">
                            Carregando comentários…
                        </p>
                    )}
                    {isOpen && error && (
                        <p className="post-card__comments-status" role="alert">
                            {error}
                        </p>
                    )}
                    {isOpen && comments !== null && (
                        <CommentSection
                            postId={postId}
                            postAuthorId={postAuthorId}
                            initialComments={comments}
                            viewer={viewer}
                            loginHref={`/login?redirectTo=/post/${slug}`}
                            showTitle={false}
                            autoFocus={viewer !== null}
                            onCountChange={(delta) => setCount((value) => value + delta)}
                        />
                    )}
                </div>
            )}
        </>
    );
}
