import { useSyncExternalStore } from "react";

// Saldo de super curtidas compartilhado entre todos os posts da tela:
// gastar uma num post atualiza o número exibido nos outros. O servidor é quem decide o valor.
let remaining: number | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function setSuperLikesLeft(value: number) {
    remaining = value;
    listeners.forEach((listener) => listener());
}

/** Saldo atual; antes da primeira super curtida usa o valor que veio do servidor. */
export function useSuperLikesLeft(initial: number): number {
    return useSyncExternalStore(
        subscribe,
        () => remaining ?? initial,
        () => initial,
    );
}
