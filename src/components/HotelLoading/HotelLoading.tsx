import type { CSSProperties } from "react";
import { PixelLoader } from "@/components/PixelLoader/PixelLoader";
import "./hotel-loading.css";

const CLOUDS = [
    { top: "12%", scale: 1, duration: "26s", delay: "-4s" },
    { top: "34%", scale: 0.7, duration: "34s", delay: "-18s" },
    { top: "58%", scale: 1.2, duration: "30s", delay: "-11s" },
    { top: "20%", scale: 0.85, duration: "38s", delay: "-27s" },
];

const EXTRA_CLOUDS = [
    { top: "8%", scale: 1.4, duration: "46s", delay: "-30s" },
    { top: "44%", scale: 0.9, duration: "42s", delay: "-6s" },
    { top: "72%", scale: 1.1, duration: "50s", delay: "-22s" },
    { top: "84%", scale: 0.75, duration: "40s", delay: "-35s" },
];

/** Nuvem em pixel art feita de blocos (desenho próprio). */
function Cloud() {
    return (
        <svg className="hotel-loading__cloud-shape" viewBox="0 0 48 20" width="96" height="40" shapeRendering="crispEdges">
            <path d="M14 4h10v2h4v2h6v2h4v4h4v4H6v-2H2v-4h4v-2h4V6h4z" />
        </svg>
    );
}

/**
 * Carregamento com a vista do hotel: céu com nuvens passando e os blocos do Leaks pulando na frente.
 * `isFullPage` faz o céu preencher toda a área da página (posicionado no elemento pai), com mais nuvens.
 */
export function HotelLoading({ label = "Carregando…", isFullPage = false }: { label?: string; isFullPage?: boolean }) {
    const clouds = isFullPage ? [...CLOUDS, ...EXTRA_CLOUDS] : CLOUDS;
    return (
        <div className={isFullPage ? "hotel-loading hotel-loading--full" : "hotel-loading"}>
            <div className="hotel-loading__sky" aria-hidden="true">
                {clouds.map((cloud, index) => (
                    <span
                        key={index}
                        className="hotel-loading__cloud"
                        style={{ "--cloud-top": cloud.top, "--cloud-scale": cloud.scale, "--cloud-duration": cloud.duration, "--cloud-delay": cloud.delay } as CSSProperties}
                    >
                        <Cloud />
                    </span>
                ))}
            </div>
            <div className="hotel-loading__front">
                <PixelLoader label={label} size="large" />
            </div>
        </div>
    );
}
