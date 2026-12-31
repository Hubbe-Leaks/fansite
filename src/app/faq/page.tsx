import type { Metadata } from "next";
import Link from "next/link";
import { FaqSearch, FaqTopicCards } from "@/components/FaqFilters/FaqFilters";
import { FaqItem } from "@/components/FaqItem/FaqItem";
import { Icon } from "@/components/Icon/Icon";
import { FAQ_TOPICS, filterFaq, isFaqTopic } from "@/lib/faq";
import "./faq.css";

export const metadata: Metadata = {
    title: "FAQ e Central de Ajuda",
    description:
        "Dúvidas frequentes do Leaks: como publicar, código de acompanhamento, como garantimos o anonimato, regras da comunidade, punições, denúncias, insígnias e conta.",
    alternates: { canonical: "/faq" },
};

interface FaqPageProps {
    searchParams: Promise<{ topic?: string; q?: string }>;
}

export default async function FaqPage({ searchParams }: FaqPageProps) {
    const params = await searchParams;
    const topic = isFaqTopic(params.topic) ? params.topic : undefined;
    const search = params.q?.trim().slice(0, 100) || undefined;
    const isFiltered = Boolean(topic || search);
    const items = filterFaq(topic, search);
    const topicLabels = new Map(FAQ_TOPICS.map((entry) => [entry.id, entry.label]));

    return (
        <section className="faq">
            <div className="faq__container">
                <div className="faq__heading">
                    <div className="faq__heading-text">
                        <h1 className="faq__title">FAQ e Central de Ajuda</h1>
                        <p className="faq__subtitle">Tudo o que você precisa saber sobre o Leaks e o Habbug em um só lugar.</p>
                        <p className="faq__notice">
                            <Icon name="info" size={16} />
                            Escolha um tópico ou busque sua dúvida abaixo.
                        </p>
                    </div>
                </div>

                <div className="faq__card">
                    <div className="faq__block">
                        <h2 className="faq__block-title">Tópicos</h2>
                        <FaqTopicCards activeTopic={topic} search={search} />
                    </div>

                    <div className="faq__block">
                        <div className="faq__block-header">
                            <h2 className="faq__block-title">Dúvidas frequentes</h2>
                            <div className="faq__search">
                                <FaqSearch activeTopic={topic} search={search} />
                            </div>
                        </div>

                        {isFiltered && (
                            <p className="faq__count" role="status">
                                {items.length === 1 ? "1 resposta encontrada" : `${items.length} respostas encontradas`}
                                {topic && ` em “${topicLabels.get(topic)}”`}
                                {search && ` para “${search}”`}.{" "}
                                <Link className="faq__clear" href="/faq">
                                    Ver todas as dúvidas
                                </Link>
                            </p>
                        )}

                        {items.length > 0 ? (
                            <div className="faq__list">
                                {items.map((item) => (
                                    <FaqItem key={item.id} item={item} topicLabel={topicLabels.get(item.topic)} isOpen={Boolean(search)} />
                                ))}
                            </div>
                        ) : (
                            <div className="faq__empty">
                                <p className="faq__empty-title">Nenhuma dúvida encontrada</p>
                                <p className="faq__empty-text">
                                    Tente outra palavra ou{" "}
                                    <Link className="faq__clear" href="/faq">
                                        veja todas as dúvidas
                                    </Link>
                                    .
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
