"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { votePoll } from "@/app/actions/interactions";
import { Icon } from "@/components/Icon/Icon";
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
 * Enquete do post. Antes de votar: opções como botões. Depois: barras com a porcentagem e um check na sua escolha.
 * Dá para trocar o voto (clicando em outra opção) ou tirar o voto.
 */
export function PostPoll({ postId, slug, poll, isLoggedIn }: PostPollProps) {
    const titleId = useId();
    const [options, setOptions] = useState(poll.options);
    const [myVote, setMyVote] = useState(poll.viewerVoteId);
    const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
    const [isPending, startTransition] = useTransition();

    const total = options.reduce((sum, option) => sum + option.votes, 0);
    // Deslogado vê o resultado; logado vê depois de votar.
    const showResults = myVote !== null || !isLoggedIn;

    function vote(optionId: string | null) {
        const previous = { options, myVote };
        // Otimista: atualiza a contagem na hora e desfaz se o servidor recusar.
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
            <p id={titleId} className="visually-hidden">
                Enquete
            </p>
            <ul className="post-poll__options">
                {options.map((option) => {
                    const percent = total > 0 ? Math.round((option.votes / total) * 100) : 0;
                    const isMine = option.id === myVote;
                    const text = (
                        <>
                            <span className="post-poll__label">
                                {isMine && <Icon name="check" size={16} />}
                                {option.label}
                            </span>
                            {showResults && <span className="post-poll__percent">{percent}%</span>}
                        </>
                    );
                    return (
                        <li key={option.id} className="post-poll__item">
                            {isLoggedIn ? (
                                <button
                                    type="button"
                                    className={isMine ? "post-poll__option post-poll__option--mine" : "post-poll__option"}
                                    aria-pressed={isMine}
                                    aria-label={`${option.label}${showResults ? `: ${percent}%` : ""}${isMine ? " (seu voto)" : ""}`}
                                    onClick={() => !isMine && vote(option.id)}
                                    disabled={isPending}
                                >
                                    {showResults && <span className="post-poll__bar" style={{ transform: `scaleX(${percent / 100})` }} aria-hidden="true" />}
                                    {text}
                                </button>
                            ) : (
                                <div className="post-poll__option post-poll__option--static">
                                    <span className="post-poll__bar" style={{ transform: `scaleX(${percent / 100})` }} aria-hidden="true" />
                                    {text}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
            <div className="post-poll__footer">
                <span>
                    {formatNumber(total)} {total === 1 ? "voto" : "votos"}
                </span>
                {isLoggedIn && myVote && (
                    <button type="button" className="post-poll__undo" onClick={() => vote(null)} disabled={isPending}>
                        Tirar voto
                    </button>
                )}
                {!isLoggedIn && (
                    <Link className="post-poll__login" href={`/login?redirectTo=/post/${slug}`}>
                        Entre para votar
                    </Link>
                )}
                <span className={status?.kind === "error" ? "post-poll__status post-poll__status--error" : "post-poll__status"} role="status">
                    {status?.text}
                </span>
            </div>
        </div>
    );
}
