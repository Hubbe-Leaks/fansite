"use client";

import { useEffect } from "react";
import { Button } from "@/components/Button/Button";
import { StatusPage } from "@/components/StatusPage/StatusPage";

/** Erro inesperado numa página: mostra a manutenção do hotel e deixa tentar de novo sem perder o resto do site. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <StatusPage
            scene="maintenance"
            title="O Leaks está em manutenção"
            text="Algo não saiu como esperado do nosso lado. Tente de novo em alguns instantes; se continuar, volte ao feed."
        >
            <Button variant="primary" onClick={reset}>
                Tentar de novo
            </Button>
            <Button href="/" variant="secondary">
                Voltar ao feed
            </Button>
        </StatusPage>
    );
}
