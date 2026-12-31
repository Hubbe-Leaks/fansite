import { Icon } from "@/components/Icon/Icon";
import { OFFICIAL_ACCOUNT } from "@/lib/constants";
import type { NickColor, NickPaint } from "@/types";
import "./avatar.css";

interface AvatarProps {
    nickname: string | null;
    color?: NickColor;
    paint?: NickPaint | null;
    imageUrl?: string | null;
    size?: "default" | "large" | "xl";
}

/**
 * Avatar decorativo: o nome sempre aparece em texto ao lado (alt vazio). Sem foto, mostra a inicial num círculo
 * neutro (branco no tema claro, preto no escuro); color e paint ficam só por compatibilidade.
 */
export function Avatar({ nickname, imageUrl, size = "default" }: AvatarProps) {
    const sizeClass = size === "default" ? "" : ` avatar--${size}`;
    const isBig = size !== "default";

    if (nickname === null) {
        return (
            <span className={`avatar avatar--anonymous${sizeClass}`} aria-hidden="true">
                <Icon name="mask" size={isBig ? 32 : 20} />
            </span>
        );
    }

    if (nickname === OFFICIAL_ACCOUNT) {
        return (
            <span className={`avatar avatar--official${sizeClass}`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- ícone da marca já otimizado */}
                <img className="avatar__image avatar__image--brand" src="/brand/icon-64.webp" width={40} height={40} alt="" />
            </span>
        );
    }

    if (imageUrl) {
        const pixels = size === "xl" ? 128 : size === "large" ? 96 : 40;
        return (
            <span className={`avatar avatar--photo${sizeClass}`} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- já chega em WebP no tamanho certo */}
                <img
                    className="avatar__photo"
                    src={imageUrl}
                    width={pixels}
                    height={pixels}
                    alt=""
                    loading={isBig ? "eager" : "lazy"}
                    decoding="async"
                />
            </span>
        );
    }

    return (
        <span className={`avatar avatar--initial${sizeClass}`} aria-hidden="true">
            {nickname.charAt(0).toUpperCase()}
        </span>
    );
}
