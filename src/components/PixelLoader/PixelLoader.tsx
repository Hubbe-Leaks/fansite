import type { CSSProperties } from "react";
import "./pixel-loader.css";

interface PixelLoaderProps {
    label?: string;
    size?: "default" | "large";
}

const DUCKS = 3;

/** Carregamento do Leaks: três patinhos de borracha do Habbo pulando em sequência, com o texto embaixo. */
export function PixelLoader({ label = "Carregando…", size = "default" }: PixelLoaderProps) {
    const pixels = size === "large" ? 56 : 32;
    return (
        <div className="pixel-loader" role="status">
            <div className="pixel-loader__stage" aria-hidden="true">
                {Array.from({ length: DUCKS }, (_, index) => (
                    <span key={index} className="pixel-loader__item" style={{ "--pixel-delay": `${index * 150}ms` } as CSSProperties}>
                        {/* eslint-disable-next-line @next/next/no-img-element -- pixel art já em WebP no tamanho exato */}
                        <img className="pixel-loader__duck" src={`/icons/faq/start-${pixels}.webp`} width={pixels} height={pixels} alt="" decoding="async" />
                        <span className="pixel-loader__shadow" style={{ width: pixels * 0.6 }} />
                    </span>
                ))}
            </div>
            <p className="pixel-loader__label">{label}</p>
        </div>
    );
}
