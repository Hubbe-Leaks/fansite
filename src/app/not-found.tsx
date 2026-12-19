import type { Metadata } from "next";
import { Button } from "@/components/Button/Button";
import { StatusPage } from "@/components/StatusPage/StatusPage";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
    return (
        <StatusPage scene="empty" title="Essa página não existe" text="O quarto está vazio: o link pode estar errado ou a publicação foi removida.">
            <Button href="/" variant="primary">
                Voltar ao feed
            </Button>
        </StatusPage>
    );
}
