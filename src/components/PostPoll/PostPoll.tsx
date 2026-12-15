"use client";

import { useId, useState, useTransition, type CSSProperties } from "react";
import { votePoll } from "@/app/actions/interactions";
import { Button } from "@/components/Button/Button";
import { Icon } from "@/components/Icon/Icon";
import { Tag } from "@/components/Tag/Tag";
import { formatNumber } from "@/lib/format";
import type { PostPoll as PostPollData } from "@/types";
import "./post-poll.css";

interface PostPollProps {
    postId: string;
    slug: string;
    poll: PostPollData;
    isLoggedIn: boolean;
}

/**
 * Enquete do post, num card próprio. Antes de votar: opções como botões. Depois: barras com porcentagem e votos,
 * destaque na mais votada e um check na sua escolha. Dá para trocar o voto (clicando em outra opção) ou tirar o voto.
 * A barra da mais votada é azul forte com uma cópia do texto em branco recortada na largura da barra: o texto fica
 * branco sobre o azul e na cor normal fora dele, com contraste AA em qualquer porcentagem.
 */
export function PostPoll({ postId, slug, poll, isLoggedIn }: PostPollProps) {
    const titleId = useId();
    const [options, setOptions] = useState(poll.options);
    const [myVote, setMyVote] = useState(poll.viewerVoteId);
    const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();

    const total = options.reduce((sum, option) => sum + option.votes, 0);
    const showResults = myVote !== null || !isLoggedIn;
    const topVotes = Math.max(0, ...options.map((option) => option.votes));

    function vote(optionId: string | null) {
        const previous = { options, myVote };
        setOptions((current) =>
            current.map((option) => ({
                ...option,
                votes: option.votes + (option.id === optionId ? 1 : 0) - (option.id === myVote ? 1 : 0),
            })),
        );
        setMyVote(optionId);
        startTransition(async () => {
            const result = await votePoll(postId, optionId);
            if (!result.ok) {
                setOptions(previous.options);
                setMyVote(previous.myVote);
                setStatus({ kind: "error", text: result.error ?? "Não foi possível votar agora." });
                return;
            }
            setStatus({ kind: "success", text: optionId ? "Voto registrado." : "Voto retirado." });
        });
    }

    return (
        <div className="post-poll" role="group" aria-labelledby={titleId}>
            <div className="post-poll__header">
                <Icon name="poll" size={18} />
                <p id={titleId} className="post-poll__title">
                    Enquete
                </p>
            </div>
            <div className="post-poll__body">
                <ul className="post-poll__options">
                    {options.map((option) => {
                        const percent = total > 0 ? Math.round((option.votes / total) * 100) : 0;
                        const isMine = option.id === myVote;
                        const isLeading = showResults && topVotes > 0 && option.votes === topVotes;
                        const votesLabel = `${formatNumber(option.votes)} ${option.votes === 1 ? "voto" : "votos"}`;
                        const optionClass = [
                            "post-poll__option",
                            !isLoggedIn && "post-poll__option--static",
                            isMine && "post-poll__option--mine",
                            isLeading && "post-poll__option--leading",
                        ]
                            .filter(Boolean)
                            .join(" ");
                        const renderText = (isOnFill: boolean) => (
                            <>
                                <span className="post-poll__label">
                                    {isMine && <Icon name="check" size={16} />}
                                    {option.label}
                                    {isLeading && (
                                        <Tag variant="category" icon={<Icon name="star" size={12} />}>
                                            Mais votado
                                        </Tag>
                                    )}
                                </span>
                                {showResults && (
                                    <span className="post-poll__result">
                                        <span className="post-poll__percent">{percent}%</span>
                                        <span className={isOnFill ? "post-poll__votes post-poll__votes--on-fill" : "post-poll__votes"}>({votesLabel})</span>
                                    </span>
                                )}
                            </>
                        );
                        const bar = isLeading ? (
                            <span className="post-poll__fill" style={{ "--poll-percent": `${percent}%` } as CSSProperties} aria-hidden="true">
                                {renderText(true)}
                            </span>
                        ) : (
                            <span className="post-poll__bar" style={{ transform: `scaleX(${percent / 100})` }} aria-hidden="true" />
                        );
                        return (
                            <li key={option.id} className="post-poll__item">
                                {isLoggedIn ? (
                                    <button
                                        type="button"
                                        className={optionClass}
                                        aria-pressed={isMine}
                                        aria-label={`${option.label}${showResults ? `: ${percent}%, ${votesLabel}` : ""}${isLeading ? ", mais votado" : ""}${isMine ? " (seu voto)" : ""}`}
                                        onClick={() => !isMine && vote(option.id)}
                                        disabled={isPending}
                                    >
                                        {showResults && !isLeading && bar}
                                        {renderText(false)}
                                        {isLeading && bar}
                                    </button>
                                ) : (
                                    <div className={optionClass}>
                                        {!isLeading && bar}
                                        {renderText(false)}
                                        {isLeading && bar}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
                <div className="post-poll__footer">
                    <div className="post-poll__meta">
                        <span className="post-poll__total">
                            <Icon name="poll" size={16} />
                            {formatNumber(total)} {total === 1 ? "voto" : "votos"} no total
                        </span>
                        <span className={status?.kind === "error" ? "post-poll__status post-poll__status--error" : "post-poll__status"} role="status">
                            {status?.text}
                        </span>
                    </div>
                    {isLoggedIn && myVote && (
                        <Button variant="tertiary" size="small" onClick={() => vote(null)} isDisabled={isPending}>
                            Tirar voto
                        </Button>
                    )}
                    {!isLoggedIn && (
                        <Button variant="secondary" size="small" href={`/login?redirectTo=/post/${slug}`}>
                            Entre para votar
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
