"use client";

import { useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/Icon/Icon";
import type { CommentGif as CommentGifData } from "@/types";
import "./comment-gif.css";

const MAX_WIDTH = 260;

/** Lê a preferência "reduzir movimento" do sistema (no servidor, considera que não). */
function usePrefersReducedMotion(): boolean {
    return useSyncExternalStore(
        (notify) => {
            const query = window.matchMedia("(prefers-reduced-motion: reduce)");
            query.addEventListener("change", notify);
            return () => query.removeEventListener("change", notify);
        },
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        () => false,
    );
}

/**
 * GIF do comentário com botão de pausar/reproduzir (o GIF repete sem parar, então precisa de pausa: WCAG 2.2.2).
 * Para quem pede menos movimento no sistema, começa parado. Pausado mostra a imagem estática do KLIPY.
 */
export function CommentGif({ gif }: { gif: CommentGifData }) {
    const prefersReducedMotion = usePrefersReducedMotion();
    const [choice, setChoice] = useState<boolean | null>(null);
    const isPlaying = choice ?? !prefersReducedMotion;
    const scale = Math.min(1, MAX_WIDTH / gif.width);
    const width = Math.round(gif.width * scale);
    const height = Math.round(gif.height * scale);
    const name = gif.title ? `GIF: ${gif.title}` : "GIF";

    return (
        <figure className="comment-gif">
            {/* eslint-disable-next-line @next/next/no-img-element -- GIF servido pela CDN do KLIPY */}
            <img className="comment-gif__image" src={isPlaying ? gif.url : gif.stillUrl} width={width} height={height} alt={name} loading="lazy" decoding="async" />
            <button type="button" className="comment-gif__toggle" onClick={() => setChoice(!isPlaying)} aria-label={isPlaying ? `Pausar ${name}` : `Reproduzir ${name}`}>
                <Icon name={isPlaying ? "pause" : "play"} size={14} />
            </button>
            <figcaption className="comment-gif__credit">via KLIPY</figcaption>
        </figure>
    );
}
