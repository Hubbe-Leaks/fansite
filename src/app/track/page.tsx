import type { Metadata } from "next";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";
import { TrackForm } from "@/components/TrackForm/TrackForm";
import "./track.css";

export const metadata: Metadata = {
    title: "Acompanhar publicação anônima",
    description: "Consulte com o seu código se a publicação anônima foi aprovada.",
    robots: { index: false, follow: true },
    alternates: { canonical: "/track" },
};

export default function TrackPage() {
    return (
        <ContentPage
            title="Acompanhar publicação anônima"
            hasFloor
            intro="Publicações anônimas não ficam ligadas a nenhuma conta. Use o código que você recebeu ao publicar."
        >
            <TrackForm />

            <ContentBlock title="Perdi meu código">
                <p className="content-page__text">
                    Como não sabemos quem enviou, <strong className="content-page__strong">não dá para recuperar o código</strong>. Se a publicação foi aprovada, ela aparece normalmente no
                    feed.
                </p>
            </ContentBlock>
        </ContentPage>
    );
}
