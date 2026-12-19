"use client";

import { LIKE_HEART_URL } from "@/lib/badgeIcons";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type ReactNode, type Ref } from "react";
import type { SuperLikeResult } from "@/app/actions/interactions";
import { Icon } from "@/components/Icon/Icon";
import { SUPER_LIKE_LOOKS, SUPER_LIKES_ENABLED, SUPER_LIKES_PER_DAY } from "@/lib/constants";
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
    onToggle: (liked: boolean) => Promise<{ ok: boolean; error?: string }>;
    lastLike?: { nickname: string; style: LikeStyle } | null;
    viewerNickname?: string;
    label?: string;
    superLike?: { style: SuperStyle; initialRemaining: number; onSuper: () => Promise<SuperLikeResult> } | null;
    actionsBeforeSuper?: ReactNode;
}

interface LikeState {
    count: number;
    liked: boolean;
    lastLike: { nickname: string; style: LikeStyle } | null;
}

// Com as super curtidas desligadas, uma super antiga aparece como curtida comum (sem selo, cor nem explosão).
const isSuper = (style: LikeStyle | undefined): style is SuperStyle => SUPER_LIKES_ENABLED && Boolean(style) && style !== "default";

/** Coração da curtida: só o contorno (pega a cor do hover) antes de curtir; emblema vermelho do Habbo depois. */
function LikeHeart({ isLiked }: { isLiked: boolean }) {
    if (!isLiked) {
        return <Icon name="heart" />;
    }
    return (
        // eslint-disable-next-line @next/next/no-img-element -- emblema pequeno já otimizado em WebP
        <img className="like-button__heart" src={LIKE_HEART_URL} width={20} height={20} alt="" />
    );
}

export function LikeButton({
    count,
    liked,
    isLoggedIn,
    onToggle,
    lastLike = null,
    viewerNickname,
    label = "Curtir",
    superLike = null,
    actionsBeforeSuper = null,
}: LikeButtonProps) {
    const [isPending, startTransition] = useTransition();
    const [state, setState] = useState<LikeState>({ count, liked, lastLike });
    const [error, setError] = useState<string | null>(null);
    const [burstKey, setBurstKey] = useState(0);
    const [superBurstKey, setSuperBurstKey] = useState(0);
    const buttonRef = useRef<HTMLElement>(null);
    const remaining = useSuperLikesLeft(superLike?.initialRemaining ?? 0);
    const lastStyle = state.lastLike?.style;
    const hasSuperLast = isSuper(lastStyle);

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
        hasSuperLast ? (
            <span className={`super-caption super-caption--${lastStyle.replace("_", "-")}`}>
                <Icon
                    name={SUPER_LIKE_LOOKS[lastStyle].icon}
                    size={16}
                    filled={SUPER_LIKE_LOOKS[lastStyle].icon !== "search"}
                    className="super-caption__icon"
                />
                <span className="super-caption__text">
                    <strong className="super-caption__label">Super curtida</strong> de @{state.lastLike.nickname}
                </span>
                <span className="super-caption__style">{SUPER_LIKE_LOOKS[lastStyle].label}</span>
            </span>
        ) : (
            <span className="like-button-group__caption">@{state.lastLike.nickname} passou por aqui.</span>
        )
    ) : null;

    if (!isLoggedIn) {
        return (
            <span className="like-button-group">
                <Link
                    ref={buttonRef as Ref<HTMLAnchorElement>}
                    className={`like-button${styleClass}`}
                    href="/login"
                    aria-label={`${formatNumber(count)} ${count === 1 ? "curtida" : "curtidas"}. ${label}: entre para curtir`}
                    data-tooltip="Curtir"
                    onMouseEnter={replay}
                >
                    <span className="like-button__icon">
                        <LikeHeart isLiked={false} />
                        {hasSuperLast && burstKey > 0 && <LikeBurst key={burstKey} style={lastStyle} />}
                    </span>
                    <span>{formatNumber(count)}</span>
                </Link>
                {actionsBeforeSuper}
                {caption}
            </span>
        );
    }

    function handleClick() {
        const previous = state;
        const nextLiked = !state.liked;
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

    const showSuperColor = hasSuperLast && !state.liked;
    const classes = ["like-button", state.liked && "like-button--active", showSuperColor && styleClass.trim()].filter(Boolean).join(" ");
    const superLook = superLike ? SUPER_LIKE_LOOKS[superLike.style] : null;

    return (
        <span className="like-button-group">
            <button
                ref={buttonRef as Ref<HTMLButtonElement>}
                type="button"
                className={classes}
                aria-pressed={state.liked}
                aria-label={`${formatNumber(state.count)} ${state.count === 1 ? "curtida" : "curtidas"}. ${label}`}
                data-tooltip={state.liked ? "Descurtir" : "Curtir"}
                aria-busy={isPending || undefined}
                onClick={handleClick}
                onMouseEnter={replay}
            >
                <span className="like-button__icon">
                    <LikeHeart isLiked={state.liked} />
                    {hasSuperLast && burstKey > 0 && <LikeBurst key={burstKey} style={lastStyle} />}
                </span>
                <span aria-hidden="true">{formatNumber(state.count)}</span>
            </button>
            {actionsBeforeSuper}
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
