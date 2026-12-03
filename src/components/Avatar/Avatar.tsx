import { Icon } from "@/components/Icon/Icon";
import { OFFICIAL_ACCOUNT } from "@/lib/constants";
import { avatarPaintStyle } from "@/lib/nickColor";
import type { NickColor, NickPaint } from "@/types";
import "./avatar.css";

interface AvatarProps {
    /** null = Anônimo. */
    nickname: string | null;
    color?: NickColor;
    /** Cor (ou gradiente) escolhida para o nick; o avatar usa a mesma pintura. */
    paint?: NickPaint | null;
    /** Foto de perfil. Sem foto, mostra a inicial na cor do nick. */
    imageUrl?: string | null;
    size?: "default" | "large";
}

/** Avatar decorativo: o nome sempre aparece em texto ao lado (alt vazio). */
export function Avatar({ nickname, color = "default", paint, imageUrl, size = "default" }: AvatarProps) {
    const sizeClass = size === "large" ? " avatar--large" : "";

    if (nickname === null) {
        return (
            <span className={`avatar avatar--anonymous${sizeClass}`} aria-hidden="true">
                <Icon name="mask" size={size === "large" ? 32 : 20} />
            </span>
        );
    }

    if (nickname === OFFICIAL_ACCOUNT) {
        return (
            <span className={`avatar avatar--official${sizeClass}`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- ícone da marca já otimizado */}
                <img className="avatar__image" src="/brand/icon-64.webp" width={40} height={40} alt="" />
            </span>
        );
    }

    if (imageUrl) {
        const pixels = size === "large" ? 96 : 40;
        return (
            <span className={`avatar avatar--photo${sizeClass}`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- já chega em WebP no tamanho certo */}
                <img
                    className="avatar__photo"
                    src={imageUrl}
                    width={pixels}
                    height={pixels}
                    alt=""
                    loading={size === "large" ? "eager" : "lazy"}
                    decoding="async"
                />
            </span>
        );
    }

    const isPainted = (color === "custom" || color === "gradient") && Boolean(paint);
    const variant = isPainted ? color : color === "custom" || color === "gradient" ? "default" : color;

    return (
        <span className={`avatar avatar--${variant}${sizeClass}`} style={isPainted ? avatarPaintStyle(paint) : undefined} aria-hidden="true">
            {nickname.charAt(0).toUpperCase()}
        </span>
    );
}
