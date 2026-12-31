"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { addComment, reportComment, toggleCommentLike } from "@/app/actions/interactions";
import { Avatar } from "@/components/Avatar/Avatar";
import { CommentGif } from "@/components/CommentGif/CommentGif";
import { EmojiPicker } from "@/components/EmojiPicker/EmojiPicker";
import { GifPicker } from "@/components/GifPicker/GifPicker";
import { Icon } from "@/components/Icon/Icon";
import { LikeButton } from "@/components/LikeButton/LikeButton";
import { MentionList, useMentionAutocomplete } from "@/components/MentionList/MentionList";
import { MentionText } from "@/components/MentionText/MentionText";
import { NickName } from "@/components/NickName/NickName";
import { OptionsMenu } from "@/components/OptionsMenu/OptionsMenu";
import { Select } from "@/components/Select/Select";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import type { Comment, CommentGif as CommentGifData, Viewer } from "@/types";
import "./comment-section.css";

type SortMode = "relevant" | "recent";

const VISIBLE_REPLIES = 2;

interface CommentSectionProps {
    postId: string;
    postAuthorId: string | null;
    initialComments: Comment[];
    viewer: Viewer | null;
    loginHref: string;
    showTitle?: boolean;
    autoFocus?: boolean;
    onCountChange?: (delta: number) => void;
}

export function CommentSection({
    postId,
    postAuthorId,
    initialComments,
    viewer,
    loginHref,
    showTitle = true,
    autoFocus = false,
    onCountChange,
}: CommentSectionProps) {
    const titleId = useId();
    const [comments, setComments] = useState(initialComments);
    const [sort, setSort] = useState<SortMode>("relevant");
    const total = comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0);

    const sorted = [...comments].sort((a, b) =>
        sort === "recent" ? b.createdAt.localeCompare(a.createdAt) : b.likeCount + b.replies.length - (a.likeCount + a.replies.length),
    );

    function appendComment(comment: Comment) {
        setComments((current) =>
            comment.parentId
                ? current.map((item) => (item.id === comment.parentId ? { ...item, replies: [...item.replies, comment] } : item))
                : [comment, ...current],
        );
        onCountChange?.(1);
    }

    return (
        <section className="comment-section" aria-labelledby={titleId}>
            <h2 id={titleId} className={showTitle ? "comment-section__title" : "visually-hidden"}>
                Comentários ({total})
            </h2>

            {viewer ? (
                <CommentComposer postId={postId} parentId={null} viewer={viewer} autoFocus={autoFocus} onCreated={appendComment} />
            ) : (
                <div className="comment-section__login">
                    <Avatar nickname={null} />
                    <Link className="comment-section__login-link" href={loginHref}>
                        Entre para comentar, curtir e responder
                    </Link>
                </div>
            )}

            {comments.length > 1 && (
                <div className="comment-section__sort">
                    <label className="visually-hidden" htmlFor={`${titleId}-sort`}>
                        Ordenar comentários
                    </label>
                    <Select
                        id={`${titleId}-sort`}
                        isGhost
                        options={[
                            { value: "relevant", label: "Mais relevantes" },
                            { value: "recent", label: "Mais recentes" },
                        ]}
                        value={sort}
                        onChange={(next) => setSort(next as SortMode)}
                    />
                </div>
            )}

            {comments.length === 0 ? (
                <p className="comment-section__empty">Ninguém comentou ainda. Comece a conversa!</p>
            ) : (
                <ul className="comment-section__list">
                    {sorted.map((comment) => (
                        <li key={comment.id}>
                            <CommentThread comment={comment} postId={postId} postAuthorId={postAuthorId} viewer={viewer} onReply={appendComment} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

interface ThreadProps {
    comment: Comment;
    postId: string;
    postAuthorId: string | null;
    viewer: Viewer | null;
    onReply: (comment: Comment) => void;
}

/**
 * Comentário de primeiro nível + suas respostas (um nível).
 * Responder a uma resposta abre o campo na mesma conversa já com "@nick " de quem foi respondido.
 * A linha sai de baixo do avatar do comentário e entra no avatar de cada resposta com uma curva;
 * ela termina na última resposta (ou no campo de resposta), sem encostar no próximo comentário.
 */
function CommentThread({ comment, postId, postAuthorId, viewer, onReply }: ThreadProps) {
    const [replyTarget, setReplyTarget] = useState<{ id: string; nickname: string } | null>(null);
    const [showAllReplies, setShowAllReplies] = useState(false);
    const isReplying = replyTarget !== null;

    useEffect(() => {
        const targetId = window.location.hash.replace(/^#comment-/, "");
        const hidden = comment.replies.slice(0, Math.max(0, comment.replies.length - VISIBLE_REPLIES));
        if (targetId && hidden.some((reply) => reply.id === targetId)) {
            setShowAllReplies(true);
            requestAnimationFrame(() => document.getElementById(`comment-${targetId}`)?.scrollIntoView({ block: "center" }));
        }
    }, []);

    function toggleReplyTo(target: Comment) {
        setReplyTarget((current) => (current?.id === target.id ? null : { id: target.id, nickname: target.author.nickname }));
    }
    const hiddenCount = Math.max(0, comment.replies.length - VISIBLE_REPLIES);
    const visibleReplies = showAllReplies ? comment.replies : comment.replies.slice(-VISIBLE_REPLIES);
    const hasReplyArea = comment.replies.length > 0 || isReplying;

    return (
        <div className="comment-thread">
            <CommentItem
                comment={comment}
                postAuthorId={postAuthorId}
                viewer={viewer}
                replyCount={comment.replies.length}
                isReplying={replyTarget?.id === comment.id}
                hasThread={hasReplyArea}
                onReplyClick={() => toggleReplyTo(comment)}
            />

            {hasReplyArea && (
                <div className="comment-thread__replies">
                    {hiddenCount > 0 && !showAllReplies && (
                        <div className="comment-thread__row">
                            <button type="button" className="comment-thread__more" onClick={() => setShowAllReplies(true)}>
                                Ver respostas anteriores ({hiddenCount})
                            </button>
                        </div>
                    )}
                    {visibleReplies.length > 0 && (
                        <ul className="comment-thread__list" aria-label={`Respostas a @${comment.author.nickname}`}>
                            {visibleReplies.map((reply, index) => {
                                const isLast = index === visibleReplies.length - 1 && !isReplying;
                                return (
                                    <li
                                        key={reply.id}
                                        className={`comment-thread__row comment-thread__row--branch${isLast ? " comment-thread__row--last" : ""}`}
                                    >
                                        <CommentItem
                                            comment={reply}
                                            postAuthorId={postAuthorId}
                                            viewer={viewer}
                                            isReply
                                            isReplying={replyTarget?.id === reply.id}
                                            onReplyClick={() => toggleReplyTo(reply)}
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                    {replyTarget && viewer && (
                        <div className="comment-thread__row comment-thread__row--branch comment-thread__row--last">
                            <CommentComposer
                                key={replyTarget.id}
                                postId={postId}
                                parentId={comment.id}
                                viewer={viewer}
                                replyingTo={replyTarget.nickname}
                                initialText={replyTarget.id === comment.id ? "" : `@${replyTarget.nickname} `}
                                autoFocus
                                onCancel={() => setReplyTarget(null)}
                                onCreated={(created) => {
                                    onReply(created);
                                    setShowAllReplies(true);
                                    setReplyTarget(null);
                                }}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

interface ItemProps {
    comment: Comment;
    postAuthorId: string | null;
    viewer: Viewer | null;
    isReply?: boolean;
    replyCount?: number;
    isReplying?: boolean;
    hasThread?: boolean;
    onReplyClick?: () => void;
}

function CommentItem({
    comment,
    postAuthorId,
    viewer,
    isReply = false,
    replyCount = 0,
    isReplying = false,
    hasThread = false,
    onReplyClick,
}: ItemProps) {
    if (comment.isHidden) {
        return <p className="comment__hidden">Comentário escondido até a revisão da equipe.</p>;
    }

    const time = formatRelative(comment.createdAt);
    const isPostAuthor = postAuthorId !== null && comment.author.id === postAuthorId;

    return (
        <article id={`comment-${comment.id}`} className={`comment${isReply ? " comment--reply" : ""}`}>
            <div className="comment__side">
                <Link className="comment__avatar" href={`/profile/${encodeURIComponent(comment.author.nickname)}`} tabIndex={-1} aria-hidden="true">
                    <Avatar nickname={comment.author.nickname} color={comment.author.nickColor} paint={comment.author.nickPaint} imageUrl={comment.author.avatarUrl} />
                </Link>
                {hasThread && <span className="comment__rail" aria-hidden="true" />}
            </div>
            <div className="comment__main">
                <div className="comment__bubble">
                    <header className="comment__header">
                        <div className="comment__byline">
                            <Link className="comment__author" href={`/profile/${encodeURIComponent(comment.author.nickname)}`}>
                                <NickName nickname={comment.author.nickname} color={comment.author.nickColor} paint={comment.author.nickPaint} role={comment.author.role} />
                            </Link>
                            {isPostAuthor && <span className="comment__badge">Autor</span>}
                        </div>
                        <div className="comment__meta">
                            <time className="comment__time" dateTime={comment.createdAt} title={formatDateTime(comment.createdAt)} suppressHydrationWarning>
                                <span aria-hidden="true">{time.short}</span>
                                <span className="visually-hidden">{time.long}</span>
                            </time>
                            {viewer && <CommentMenu commentId={comment.id} authorNickname={comment.author.nickname} />}
                        </div>
                    </header>

                    {comment.body && (
                        <p className="comment__body">
                            <MentionText text={comment.body} />
                        </p>
                    )}
                    {comment.gif && <CommentGif gif={comment.gif} />}
                </div>

                <div className="comment__actions">
                    <LikeButton
                        count={comment.likeCount}
                        liked={comment.viewerHasLiked}
                        isLoggedIn={viewer !== null}
                        onToggle={toggleCommentLike.bind(null, comment.id)}
                        label={`Curtir comentário de @${comment.author.nickname}`}
                    />
                    {isReply && viewer && (
                        <button
                            type="button"
                            className="comment__action"
                            onClick={onReplyClick}
                            aria-expanded={isReplying}
                            aria-label={isReplying ? "Fechar resposta" : `Responder @${comment.author.nickname}`}
                            data-tooltip={isReplying ? "Fechar resposta" : "Responder"}
                        >
                            <Icon name="comment" size={18} />
                            <span aria-hidden="true">Responder</span>
                        </button>
                    )}
                    {!isReply &&
                        (viewer ? (
                            <button
                                type="button"
                                className="comment__action"
                                onClick={onReplyClick}
                                aria-expanded={isReplying}
                                data-tooltip={isReplying ? "Fechar resposta" : "Responder"}
                            >
                                <Icon name="comment" size={18} />
                                <span>
                                    {replyCount > 0 ? formatNumber(replyCount) : "Responder"}
                                    {replyCount > 0 && <span className="visually-hidden"> respostas. Responder</span>}
                                </span>
                            </button>
                        ) : (
                            replyCount > 0 && (
                                <span className="comment__action comment__action--static">
                                    <Icon name="comment" size={18} />
                                    {formatNumber(replyCount)}
                                    <span className="visually-hidden"> respostas</span>
                                </span>
                            )
                        ))}
                </div>
            </div>
        </article>
    );
}

/** Menu "⋯" do comentário (hoje só com Denunciar). Fecha com Esc ou clique fora. */
function CommentMenu({ commentId, authorNickname }: { commentId: string; authorNickname: string }) {
    return (
        <OptionsMenu
            label={`Mais opções do comentário de @${authorNickname}`}
            items={[
                {
                    id: "report",
                    label: "Denunciar comentário",
                    icon: "flag",
                    successMessage: "Denúncia enviada. Obrigado!",
                    onSelect: () => reportComment(commentId),
                },
            ]}
        />
    );
}

interface ComposerProps {
    postId: string;
    parentId: string | null;
    viewer: Viewer;
    replyingTo?: string;
    initialText?: string;
    autoFocus?: boolean;
    onCancel?: () => void;
    onCreated: (comment: Comment) => void;
}

/** Campo "Adicionar comentário…" em formato de pílula; o botão Publicar aparece quando há texto. */
function CommentComposer({ postId, parentId, viewer, replyingTo, initialText = "", autoFocus = false, onCancel, onCreated }: ComposerProps) {
    const id = useId();
    const [body, setBody] = useState(initialText);
    const [gif, setGif] = useState<{ data: CommentGifData; query: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const hasText = body.trim().length > 0 || gif !== null;
    const mention = useMentionAutocomplete(textareaRef, (value) => {
        setBody(value.slice(0, 1000));
        requestAnimationFrame(autoResize);
    });

    useEffect(() => {
        const field = textareaRef.current;
        if (autoFocus && field) {
            field.focus();
            field.setSelectionRange(field.value.length, field.value.length);
        }
    }, [autoFocus]);

    // Cresce conforme o texto (até um limite), como no LinkedIn.
    function autoResize() {
        const el = textareaRef.current;
        if (el) {
            el.style.height = "auto";
            el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
        }
    }

    function submit(event?: FormEvent<HTMLFormElement>) {
        event?.preventDefault();
        if (isPending) {
            return;
        }
        const text = body.trim();
        if (!text && !gif) {
            setError("Escreva algo ou escolha um GIF antes de publicar.");
            return;
        }
        startTransition(async () => {
            const result = await addComment(postId, text, parentId, gif?.data ?? null, gif?.query ?? "");
            if (!result.ok) {
                setError(result.error ?? "Não foi possível comentar agora.");
                return;
            }
            onCreated({
                id: crypto.randomUUID(),
                postId,
                parentId,
                author: { id: viewer.id, nickname: viewer.nickname, nickColor: viewer.nickColor, nickPaint: viewer.nickPaint, role: viewer.role },
                body: text,
                gif: gif?.data ?? null,
                createdAt: new Date().toISOString(),
                likeCount: 0,
                viewerHasLiked: false,
                isHidden: false,
                replies: [],
            });
            setBody("");
            setGif(null);
            setError(null);
            requestAnimationFrame(autoResize);
        });
    }

    // Emoji entra onde está o cursor (ou substitui a seleção) e o foco volta para o campo.
    function insertEmoji(emoji: string) {
        const el = textareaRef.current;
        const start = el?.selectionStart ?? body.length;
        const end = el?.selectionEnd ?? body.length;
        const next = `${body.slice(0, start)}${emoji}${body.slice(end)}`.slice(0, 1000);
        setBody(next);
        setError(null);
        requestAnimationFrame(() => {
            if (!el) {
                return;
            }
            const caret = Math.min(start + emoji.length, next.length);
            el.focus();
            el.setSelectionRange(caret, caret);
            autoResize();
        });
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (mention.handleKeyDown(event)) {
            return;
        }
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submit();
        }
        if (event.key === "Escape" && onCancel) {
            onCancel();
        }
    }

    const label = replyingTo ? `Responder a @${replyingTo}` : "Adicionar comentário";
    const placeholder = replyingTo ? "Responda aqui…" : "Fale aqui…";
    const sendLabel = isPending ? "Publicando…" : replyingTo ? `Enviar resposta a @${replyingTo}` : "Publicar comentário";

    return (
        <form className={`comment-composer${parentId ? " comment-composer--reply" : ""}`} onSubmit={submit} noValidate>
            <Avatar nickname={viewer.nickname} color={viewer.nickColor} paint={viewer.nickPaint} imageUrl={viewer.avatarUrl} />
            <div className="comment-composer__main">
                <div className="comment-composer__row">
                    <div className={`comment-composer__bar${error ? " comment-composer__bar--invalid" : ""}`}>
                        <label className="visually-hidden" htmlFor={`${id}-body`}>
                            {label}
                        </label>
                        <textarea
                            ref={textareaRef}
                            id={`${id}-body`}
                            className="comment-composer__input"
                            rows={1}
                            maxLength={1000}
                            placeholder={placeholder}
                            value={body}
                            onChange={(event) => {
                                setBody(event.target.value);
                                if (error) {
                                    setError(null);
                                }
                                autoResize();
                                mention.refresh();
                            }}
                            onSelect={mention.refresh}
                            onBlur={mention.close}
                            onKeyDown={handleKeyDown}
                            {...mention.fieldProps}
                            aria-invalid={error ? true : undefined}
                            aria-describedby={error ? `${id}-error` : `${id}-hint`}
                        />
                        <GifPicker
                            label={replyingTo ? "Inserir GIF na resposta" : "Inserir GIF no comentário"}
                            onSelect={(picked, query) => {
                                setGif({
                                    data: { slug: picked.slug, url: picked.media.url, stillUrl: picked.stillUrl, width: picked.media.width, height: picked.media.height, title: picked.title },
                                    query,
                                });
                                setError(null);
                                textareaRef.current?.focus();
                            }}
                        />
                        <EmojiPicker onSelect={insertEmoji} label={replyingTo ? "Inserir emoji na resposta" : "Inserir emoji no comentário"} isOnLight />
                        <MentionList mention={mention} />
                    </div>
                    <button
                        type="submit"
                        className="comment-composer__send"
                        aria-label={sendLabel}
                        aria-disabled={!hasText || isPending || undefined}
                        aria-busy={isPending || undefined}
                        data-tooltip={hasText ? (replyingTo ? "Enviar resposta" : "Publicar comentário") : "Escreva algo para enviar"}
                    >
                        <Icon name="send" size={20} />
                    </button>
                </div>
                {gif && (
                    <div className="comment-composer__gif">
                        {/* eslint-disable-next-line @next/next/no-img-element -- prévia do GIF escolhido, servida pelo KLIPY */}
                        <img className="comment-composer__gif-image" src={gif.data.stillUrl} width={gif.data.width} height={gif.data.height} alt={gif.data.title ? `GIF escolhido: ${gif.data.title}` : "GIF escolhido"} />
                        <button type="button" className="comment-composer__gif-remove" onClick={() => setGif(null)} aria-label="Remover GIF">
                            <Icon name="close" size={14} />
                        </button>
                    </div>
                )}
                <p id={`${id}-hint`} className="visually-hidden">
                    Ctrl + Enter também envia.
                </p>
                {error && (
                    <p id={`${id}-error`} className="comment-composer__error" role="alert">
                        {error}
                    </p>
                )}
                {onCancel && (
                    <div className="comment-composer__actions">
                        <button type="button" className="comment-composer__cancel" onClick={onCancel}>
                            Cancelar
                        </button>
                    </div>
                )}
            </div>
        </form>
    );
}
