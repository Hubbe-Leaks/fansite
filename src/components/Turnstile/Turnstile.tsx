"use client";

import { useEffect, useRef } from "react";
import "./turnstile.css";

// Cloudflare Turnstile (gratuito): verificação anti-robô sem captcha de imagens.
// O script só é baixado quando este componente aparece (publicação anônima), para não pesar o site.

interface TurnstileApi {
    render: (element: HTMLElement, options: Record<string, unknown>) => string;
    reset: (widgetId?: string) => void;
    remove: (widgetId: string) => void;
}

declare global {
    interface Window {
        turnstile?: TurnstileApi;
    }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
    if (window.turnstile) {
        return Promise.resolve();
    }
    scriptPromise ??= new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => {
            scriptPromise = null;
            reject(new Error("turnstile"));
        };
        document.head.appendChild(script);
    });
    return scriptPromise;
}

interface TurnstileProps {
    siteKey: string;
    /** Token novo (ou null quando expira/falha). */
    onToken: (token: string | null) => void;
    /** Mude o valor para pedir um token novo (cada token vale para um envio só). */
    resetKey: number;
}

export function Turnstile({ siteKey, onToken, resetKey }: TurnstileProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetRef = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    onTokenRef.current = onToken;

    useEffect(() => {
        let cancelled = false;
        loadScript()
            .then(() => {
                if (cancelled || !containerRef.current || !window.turnstile) {
                    return;
                }
                widgetRef.current = window.turnstile.render(containerRef.current, {
                    sitekey: siteKey,
                    language: "pt-br",
                    theme: document.documentElement.dataset.theme === "light" ? "light" : "dark",
                    callback: (token: string) => onTokenRef.current(token),
                    "expired-callback": () => onTokenRef.current(null),
                    "error-callback": () => onTokenRef.current(null),
                });
            })
            .catch(() => onTokenRef.current(null));
        return () => {
            cancelled = true;
            if (widgetRef.current && window.turnstile) {
                window.turnstile.remove(widgetRef.current);
            }
            widgetRef.current = null;
        };
    }, [siteKey]);

    useEffect(() => {
        if (resetKey > 0 && widgetRef.current && window.turnstile) {
            onTokenRef.current(null);
            window.turnstile.reset(widgetRef.current);
        }
    }, [resetKey]);

    return (
        <div className="turnstile">
            <p className="turnstile__label">Verificação rápida contra robôs</p>
            {/* Altura reservada: evita o conteúdo pular quando o widget carrega (CLS). */}
            <div ref={containerRef} className="turnstile__widget" />
        </div>
    );
}
