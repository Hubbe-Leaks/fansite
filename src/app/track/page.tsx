import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button/Button";
import { ContentBlock, ContentPage } from "@/components/ContentPage/ContentPage";
import { Tag } from "@/components/Tag/Tag";
import { TextField } from "@/components/TextField/TextField";
import { REJECTION_REASON_LABELS } from "@/lib/constants";
import { services } from "@/lib/services";
import "./track.css";

export const metadata: Metadata = {
    title: "Acompanhar publicação anônima",
    description: "Consulte com o seu código se a publicação anônima foi aprovada.",
    robots: { index: false, follow: true },
    alternates: { canonical: "/track" },
};

interface TrackPageProps {
    searchParams: Promise<{ code?: string }>;
}

export default async function TrackPage({ searchParams }: TrackPageProps) {
    const { code } = await searchParams;
    const status = code ? await services.tracking.getStatus(code) : null;

    return (
        <ContentPage
            title="Acompanhar publicação anônima"
            intro="Publicações anônimas não ficam ligadas a nenhuma conta. Use o código que você recebeu ao publicar."
        >
            <form className="track-form" action="/track" method="get">
                <TextField
                    label="Código de acompanhamento"
                    name="code"
                    defaultValue={code}
                    placeholder="HL-7Q2K"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    hint="Formato: HL- seguido de 4 letras ou números."
                    required
                />
                <Button type="submit" variant="primary" className="track-form__submit">
                    Consultar
                </Button>
            </form>

            {status && (
                <div className="track-result" role="status">
                    {status.status === "approved" && (
                        <>
                            <Tag variant="success">Aprovada</Tag>
                            <p className="track-result__text">
                                Sua publicação está no ar.{" "}
                                {status.postSlug && <Link href={`/post/${status.postSlug}`}>Ver publicação</Link>}
                            </p>
                        </>
                    )}
                    {status.status === "pending" && (
                        <>
                            <Tag variant="neutral">Na fila</Tag>
                            <p className="track-result__text">A equipe ainda está avaliando. Volte mais tarde.</p>
                        </>
                    )}
                    {status.status === "rejected" && (
                        <>
                            <Tag variant="danger">Reprovada</Tag>
                            <p className="track-result__text">
                                Motivo: {status.reason ? REJECTION_REASON_LABELS[status.reason] : "não informado"}. Confira as{" "}
                                <Link href="/rules">regras</Link> e tente de novo.
                            </p>
                        </>
                    )}
                    {status.status === "not_found" && (
                        <>
                            <Tag variant="neutral">Não encontrado</Tag>
                            <p className="track-result__text">
                                Não achamos o código <strong>{status.code}</strong>. Confira se digitou certo. Publicações não aprovadas são
                                apagadas após 30 dias.
                            </p>
                        </>
                    )}
                </div>
            )}

            <ContentBlock title="Perdi meu código">
                <p className="content-page__text">
                    Como não sabemos quem enviou, não dá para recuperar o código. Se a publicação foi aprovada, ela aparece normalmente no
                    feed.
                </p>
            </ContentBlock>
        </ContentPage>
    );
}
