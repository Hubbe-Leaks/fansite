import type { CSSProperties } from "react";
import "./pixel-loader.css";

interface PixelLoaderProps {
    label?: string;
    size?: "default" | "large";
}

const BLOCKS = [
    { top: "#ffc766", left: "#f7a21b", right: "#c47a07" },
    { top: "#4fa3e8", left: "#1268af", right: "#0b3f6b" },
    { top: "#8cf0c3", left: "#3ddc97", right: "#1f9e66" },
];

/** Carregamento do Leaks: três blocos isométricos em pixel art (cores da marca) pulando em sequência, com o texto embaixo. */
export function PixelLoader({ label = "Carregando…", size = "default" }: PixelLoaderProps) {
    const scale = size === "large" ? 1.6 : 1;
    return (
        <div className="pixel-loader" role="status">
            <div className="pixel-loader__stage" aria-hidden="true">
                {BLOCKS.map((block, index) => (
                    <span key={index} className="pixel-loader__item" style={{ "--pixel-delay": `${index * 150}ms` } as CSSProperties}>
                        <svg className="pixel-loader__block" viewBox="0 0 24 26" width={24 * scale} height={26 * scale} shapeRendering="crispEdges">
                            <polygon points="12,1 23,7 12,13 1,7" fill={block.top} stroke="#1e1e1e" strokeWidth="1.5" />
                            <polygon points="1,7 12,13 12,25 1,19" fill={block.left} stroke="#1e1e1e" strokeWidth="1.5" />
                            <polygon points="23,7 12,13 12,25 23,19" fill={block.right} stroke="#1e1e1e" strokeWidth="1.5" />
                            <rect x="5" y="6" width="3" height="2" fill="#ffffff" opacity="0.8" />
                        </svg>
                        <span className="pixel-loader__shadow" style={{ width: 18 * scale }} />
                    </span>
                ))}
            </div>
            <p className="pixel-loader__label">{label}</p>
        </div>
    );
}
