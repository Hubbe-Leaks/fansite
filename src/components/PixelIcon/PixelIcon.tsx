import "./pixel-icon.css";

interface PixelIconProps {
    src: string;
    size?: number;
    className?: string;
}

/**
 * Ícone em pixel art da marca (WebP gerado por scripts/optimize-icons.mjs em 16, 28, 32 e 56px).
 * Até 16px usa o arquivo de 16 (32 em telas retina) para a pixel art não borrar; acima, o de 28 (56 em retina).
 * `src` é o caminho sem o sufixo de tamanho, como "/icons/feed/recent". É decorativo: o texto ao lado dá o nome.
 */
export function PixelIcon({ src, size = 28, className }: PixelIconProps) {
    const base = size <= 16 ? 16 : 28;
    return (
        // eslint-disable-next-line @next/next/no-img-element -- já otimizado em WebP por scripts/optimize-icons.mjs
        <img
            className={className ? `pixel-icon ${className}` : "pixel-icon"}
            src={`${src}-${base}.webp`}
            srcSet={`${src}-${base}.webp 1x, ${src}-${base * 2}.webp 2x`}
            width={size}
            height={size}
            alt=""
            decoding="async"
        />
    );
}
