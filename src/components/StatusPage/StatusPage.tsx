import type { ReactNode } from "react";
import "./status-page.css";

interface StatusPageProps {
    scene: "empty" | "maintenance";
    title: string;
    text: string;
    children?: ReactNode;
}

/** Quarto isométrico em pixel art (desenho próprio): vazio no 404; com cone e faixa de obra na manutenção. */
function RoomScene({ scene }: { scene: StatusPageProps["scene"] }) {
    return (
        <svg className="status-page__scene" viewBox="0 0 240 210" width="240" height="210" aria-hidden="true" shapeRendering="crispEdges">
            <polygon className="status-page__wall-left" points="20,150 20,50 120,0 120,100" />
            <polygon className="status-page__wall-right" points="120,100 120,0 220,50 220,150" />
            <polygon className="status-page__floor" points="120,100 220,150 120,200 20,150" />
            <path className="status-page__floor-line" d="M45 137.5L145 187.5M70 125L170 175M95 112.5L195 162.5M45 162.5L145 112.5M70 175L170 125M95 187.5L195 137.5" />
            <polygon className="status-page__door" points="45,137 45,82 70,70 70,125" />
            <polygon className="status-page__window" points="150,70 150,45 190,65 190,90" />
            <path className="status-page__window-line" d="M170 55L170 80M150 57.5L190 77.5" />
            {scene === "maintenance" && (
                <>
                    <polygon className="status-page__barrier" points="70,160 130,190 130,180 70,150" />
                    <path className="status-page__barrier-stripe" d="M80 155L80 165M95 162.5L95 172.5M110 170L110 180M122 176L122 186" />
                    <polygon className="status-page__cone" points="160,170 168,140 176,170" />
                    <polygon className="status-page__cone-base" points="154,170 182,170 178,176 158,176" />
                    <rect className="status-page__cone-stripe" x="163" y="154" width="10" height="4" />
                </>
            )}
        </svg>
    );
}

/** Página de estado (404, manutenção): ilustração do quarto, título, explicação e ações. */
export function StatusPage({ scene, title, text, children }: StatusPageProps) {
    return (
        <section className="status-page">
            <div className="status-page__container">
                <RoomScene scene={scene} />
                <div className="status-page__content">
                    <h1 className="status-page__title">{title}</h1>
                    <p className="status-page__text">{text}</p>
                </div>
                {children && <div className="status-page__actions">{children}</div>}
            </div>
        </section>
    );
}
