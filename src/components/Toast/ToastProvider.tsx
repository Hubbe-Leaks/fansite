"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import "./toast.css";

type ToastKind = "success" | "error" | "info";

export interface ToastOptions {
    kind?: ToastKind;
    title?: string;
    message: ReactNode;
    duration?: number | null;
    autoFocus?: boolean;
}

interface ToastItem extends ToastOptions {
    id: number;
}

const DEFAULT_DURATION = 5000;

/** Título da barra do alerta quando o aviso não traz um próprio. */
const DEFAULT_TITLES = { success: "Pronto!", error: "Algo deu errado", info: "Aviso" } as const;

const ToastContext = createContext<(options: ToastOptions) => void>(() => {});

/** Devolve a função que mostra uma notificação no topo da tela. */
export function useToast() {
    return useContext(ToastContext);
}

/** Guarda as notificações abertas e desenha a faixa de avisos no topo da tela (some sozinha, pausa com mouse ou foco). */
export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const nextId = useRef(0);

    const show = useCallback((options: ToastOptions) => {
        nextId.current += 1;
        const id = nextId.current;
        setToasts((current) => [...current.slice(-2), { ...options, id }]);
    }, []);

    const dismiss = useCallback((id: number) => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={show}>
            {children}
            <div className="toast-region" role="region" aria-live="polite" aria-label="Notificações">
                {toasts.map((toast) => (
                    <Toast key={toast.id} toast={toast} onDismiss={() => dismiss(toast.id)} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

/** Uma notificação: conta o tempo até sumir, pausa enquanto o mouse ou o foco estão nela e fecha com o ✕ ou Esc. */
function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const [isPaused, setIsPaused] = useState(false);
    const kind = toast.kind ?? "success";
    const duration = toast.duration === undefined ? DEFAULT_DURATION : toast.duration;

    useEffect(() => {
        if (toast.autoFocus) {
            ref.current?.focus();
        }
    }, [toast.autoFocus]);

    useEffect(() => {
        if (duration === null || isPaused) {
            return;
        }
        const timer = window.setTimeout(onDismiss, duration);
        return () => window.clearTimeout(timer);
    }, [duration, isPaused, onDismiss]);

    return (
        <div
            ref={ref}
            className={`toast toast--${kind}`}
            tabIndex={-1}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
            onKeyDown={(event) => event.key === "Escape" && onDismiss()}
        >
            <div className={`toast__bar toast__bar--${kind}`}>
                <Icon name={kind === "error" ? "info" : "check"} size={18} className="toast__icon" />
                <p className="toast__title">{toast.title ?? DEFAULT_TITLES[kind]}</p>
                <button type="button" className="toast__close" onClick={onDismiss} aria-label="Fechar aviso">
                    <Icon name="close" size={18} />
                </button>
            </div>
            <div className="toast__message">{toast.message}</div>
        </div>
    );
}
