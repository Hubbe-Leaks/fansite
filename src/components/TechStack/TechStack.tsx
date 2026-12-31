"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/Icon/Icon";
import { TECH_LOGOS } from "@/lib/techLogos";
import "./tech-stack.css";

/** Logos pretos (Next.js, Vercel, GitHub) usam a cor do texto, para não sumirem no tema escuro; os outros ficam com a cor oficial. */
function logoColor(hex: string): string {
    const value = parseInt(hex.slice(1), 16);
    const luminance = (0.299 * ((value >> 16) & 255) + 0.587 * ((value >> 8) & 255) + 0.114 * (value & 255)) / 255;
    return luminance < 0.15 ? "var(--color-text)" : hex;
}

/** Uma volta da faixa com os logos; a cópia (aria-hidden) existe só para emendar o carrossel sem pulo. */
function LogoList({ isClone = false }: { isClone?: boolean }) {
    return (
        <ul className={isClone ? "tech-stack__list tech-stack__list--clone" : "tech-stack__list"} aria-hidden={isClone || undefined}>
            {TECH_LOGOS.map((logo) => (
                <li key={logo.name} className="tech-stack__item">
                    <svg className="tech-stack__logo" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" style={{ fill: logoColor(logo.color) }}>
                        <path d={logo.path} />
                    </svg>
                    <span className="tech-stack__name">{logo.name}</span>
                </li>
            ))}
        </ul>
    );
}

/**
 * Seção "Feito com": logos das linguagens e ferramentas do site numa faixa única em carrossel infinito.
 * A animação só roda enquanto a seção está visível na tela (IntersectionObserver), para não gastar processamento;
 * para com o mouse em cima, tem botão de pausar (WCAG 2.2.2) e fica parada para quem prefere menos movimento.
 */
export function TechStack() {
    const titleId = useId();
    const viewportRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport || !("IntersectionObserver" in window)) {
            return;
        }
        const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0 });
        observer.observe(viewport);
        return () => observer.disconnect();
    }, []);

    const isRunning = isVisible && !isPaused && !isHovered;

    return (
        <section className="tech-stack" aria-labelledby={titleId}>
            <div className="tech-stack__container">
                <h2 id={titleId} className="visually-hidden">
                    Feito com
                </h2>
                <div className="tech-stack__viewport" ref={viewportRef} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
                    <div className={isRunning ? "tech-stack__track tech-stack__track--running" : "tech-stack__track"}>
                        <LogoList />
                        <LogoList isClone />
                    </div>
                </div>
                <span className="tech-stack__divider" aria-hidden="true" />
                <button
                    type="button"
                    className="tech-stack__toggle"
                    aria-pressed={isPaused}
                    onClick={() => setIsPaused((value) => !value)}
                    aria-label={isPaused ? "Continuar animação dos logos" : "Pausar animação dos logos"}
                    data-tooltip={isPaused ? "Continuar" : "Pausar"}
                >
                    <Icon name={isPaused ? "play" : "pause"} size={16} />
                </button>
            </div>
        </section>
    );
}
