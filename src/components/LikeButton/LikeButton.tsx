"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type Ref } from "react";
import type { SuperLikeResult } from "@/app/actions/interactions";
import { Icon } from "@/components/Icon/Icon";
import { SUPER_LIKE_LOOKS, SUPER_LIKES_PER_DAY } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { setSuperLikesLeft, useSuperLikesLeft } from "@/lib/superLikeStore";
import type { LikeStyle } from "@/types";
import { LikeBurst } from "./LikeBurst";
import "./like-button.css";

type SuperStyle = Exclude<LikeStyle, "default">;

interface LikeButtonProps {
    count: number;
    liked: boolean;
    isLoggedIn: boolean;
    /** Ação de servidor que persiste a curtida. */
    onToggle: (liked: boolean) => Promise<{ ok: boolean; error?: string }>;
    /** Quem curtiu por último e com qual estilo ("default" = curtida normal). */
    lastLike?: { nickname: string; style: LikeStyle } | null;
    viewerNickname?: string;
    label?: string;
    /** Super curtida (só em posts e só para quem escolheu um estilo no perfil). */
    superLike?: { style: SuperStyle; initialRemaining: number; onSuper: () => Promise<SuperLikeResult> } | null;
}

interface LikeState {
    count: number;
    liked: boolean;
    lastLike: { nickname: string; style: LikeStyle } | null;
}

const isSuper = (style: LikeStyle | undefined): style is SuperStyle => Boolean(style) && style !== "default";

export function LikeButton({
    count,
    liked,
    isLoggedIn,
    onToggle,
    lastLike = null,
    viewerNickname,
    label = "Curtir",
    superLike = null,
}: LikeButtonProps) {
    const [isPending, startTransition] = useTransition();
    const [state, setState] = useState<LikeState>({ count, liked, lastLike });
    const [error, setError] = useState<string | null>(null);
    const [burstKey, setBurstKey] = useState(0);
    // Explosão que sobe do próprio botão "Super" ao clicar.
    const [superBurstKey, setSuperBurstKey] = useState(0);
    const buttonRef = useRef<HTMLElement>(null);
    const remaining = useSuperLikesLeft(superLike?.initialRemaining ?? 0);
    const lastStyle = state.lastLike?.style;
    const hasSuperLast = isSuper(lastStyle);

    // A super curtida que já estava no post "explode" uma vez quando ele aparece na tela.
    // (A que a pessoa acabou de dar já explode no botão Super; não repete no coração.)
    const hadSuperOnLoad = isSuper(lastLike?.style);
    useEffect(() => {
        const element = buttonRef.current;
        if (!hadSuperOnLoad || !element || typeof IntersectionObserver === "undefined") {
            return;
        }
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setBurstKey((key) => key + 1);
                    observer.disconnect();
                }
            },
            { threshold: 0.8 },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [hadSuperOnLoad]);

    const styleClass = hasSuperLast ? ` like-button--${lastStyle.replace("_", "-")}` : "";
    const replay = hasSuperLast ? () => setBurstKey((key) => key + 1) : undefined;

    const caption = state.lastLike ? (
        <span className="like-button-group__caption">
            {hasSuperLast && <Icon name={SUPER_LIKE_LOOKS[lastStyle].icon} size={14} filled={SUPER_LIKE_LOOKS[lastStyle].icon !== "search"} className={`like-button-group__caption-icon like-button-group__caption-icon--${lastStyle.replace("_", "-")}`} />}
            {hasSuperLast
                ? `@${state.lastLike.nickname} deu uma super curtida (${SUPER_LIKE_LOOKS[lastStyle].label}).`
                : `@${state.lastLike.nickname} passou por aqui.`}
        </span>
    ) : null;

    if (!isLoggedIn) {
        return (
            <span className="like-button-group">
                <Link
                    ref={buttonRef as Ref<HTMLAnchorElement>}
                    className={`like-button${styleClass}`}
                    href="/login"
                    aria-label={`${label} — entre para curtir (${count} curtidas)`}
                    onMouseEnter={replay}
                >
                    <span className="like-button__icon">
                        <Icon name="heart" />
                        {hasSuperLast && burstKey > 0 && <LikeBurst key={burstKey} style={lastStyle} />}
                    </span>
                    <span>{formatNumber(count)}</span>
                </Link>
                {caption}
            </span>
        );
    }

    function handleClick() {
        const previous = state;
        const nextLiked = !state.liked;
        // Atualização otimista: a interface responde na hora e volta atrás se o servidor recusar.
        // Curtida normal vira "última curtida" simples; super curtida anterior continua até outra super.
        setState({
            count: state.count + (nextLiked ? 1 : -1),
            liked: nextLiked,
            lastLike: nextLiked && viewerNickname && !hasSuperLast ? { nickname: viewerNickname, style: "default" } : state.lastLike,
        });
        setError(null);
        startTransition(async () => {
            const result = await onToggle(nextLiked);
            if (!result.ok) {
                setState(previous);
                setError(result.error ?? "Não foi possível curtir agora.");
            }
        });
    }

    const alreadySuperLiked = hasSuperLast && state.lastLike?.nickname === viewerNickname;
    const superBlockedReason = !superLike
        ? null
        : alreadySuperLiked
          ? "Você já deu uma super curtida nesta publicação."
          : remaining <= 0
            ? `Suas ${SUPER_LIKES_PER_DAY} super curtidas de hoje acabaram. Amanhã tem mais.`
            : null;

    function handleSuper() {
        if (!superLike || !viewerNickname) {
            return;
        }
        if (superBlockedReason) {
            setError(superBlockedReason);
            return;
        }
        const previous = state;
        setState({
            count: state.count + (state.liked ? 0 : 1),
            liked: true,
            lastLike: { nickname: viewerNickname, style: superLike.style },
        });
        setSuperBurstKey((key) => key + 1);
        setError(null);
        startTransition(async () => {
            const result = await superLike.onSuper();
            if (result.ok) {
                setSuperLikesLeft(result.remaining ?? 0);
            } else {
                setState(previous);
                setError(result.error ?? "Não foi possível dar a super curtida agora.");
            }
        });
    }

    const classes = ["like-button", state.liked && "like-button--active", styleClass.trim()].filter(Boolean).join(" ");
    const superLook = superLike ? SUPER_LIKE_LOOKS[superLike.style] : null;

    return (
        <span className="like-button-group">
            <button
                ref={buttonRef as Ref<HTMLButtonElement>}
                type="button"
                className={classes}
                aria-pressed={state.liked}
                aria-label={`${label} (${formatNumber(state.count)} curtidas)`}
                aria-busy={isPending || undefined}
                onClick={handleClick}
                onMouseEnter={replay}
            >
                <span className="like-button__icon">
                    <Icon name="heart" filled={state.liked} />
                    {hasSuperLast && burstKey > 0 && <LikeBurst key={burstKey} style={lastStyle} />}
                </span>
                <span aria-hidden="true">{formatNumber(state.count)}</span>
            </button>
            {superLike && superLook && (
                <button
                    type="button"
                    className={`super-like${superBlockedReason ? " super-like--spent" : ""}`}
                    aria-disabled={Boolean(superBlockedReason) || undefined}
                    aria-label={`Super curtida ${superLook.label}: ${remaining} de ${SUPER_LIKES_PER_DAY} hoje`}
                    onClick={handleSuper}
                >
                    <span className="super-like__icon">
                        <Icon name="sparkle" size={18} />
                        {superBurstKey > 0 && <LikeBurst key={superBurstKey} style={superLike.style} direction="up" />}
                    </span>
                    <span className="super-like__text" aria-hidden="true">
                        Super
                    </span>
                    <span className="super-like__count" aria-hidden="true">
                        {remaining}/{SUPER_LIKES_PER_DAY}
                    </span>
                </button>
            )}
            {caption}
            {error && (
                <span className="like-button-group__error" role="alert">
                    {error}
                </span>
            )}
        </span>
    );
}
