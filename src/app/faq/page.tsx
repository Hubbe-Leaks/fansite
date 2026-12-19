import type { Metadata } from "next";
import Link from "next/link";
import { FaqSearch, FaqTopicNav } from "@/components/FaqFilters/FaqFilters";
import { FaqItem } from "@/components/FaqItem/FaqItem";
import { FAQ_TOPICS, filterFaq, isFaqTopic } from "@/lib/faq";
import "./faq.css";

export const metadata: Metadata = {
    title: "Infos e FAQ",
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

    const groups = FAQ_TOPICS.map((entry) => ({ ...entry, items: items.filter((item) => item.topic === entry.id) })).filter(
        (group) => group.items.length > 0,
    );

    return (
        <section className="faq">
            <div className="faq__container">
                <div className="faq__sidebar">
                    <FaqSearch activeTopic={topic} search={search} />
                    <FaqTopicNav activeTopic={topic} search={search} />
                </div>

                <div className="faq__content">
                    <div className="faq__heading">
                        <div className="faq__heading-text">
                            <h1 className="faq__title">Infos e FAQ</h1>
                            <p className="faq__subtitle">Regras, anonimato e as dúvidas mais comuns num lugar só. Use a busca ou os tópicos.</p>
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element -- emblema em pixel art já otimizado em WebP */}
                        <img className="faq__heading-icon" src="/badges/habbo/it434.webp" width={64} height={64} alt="" decoding="async" />
                    </div>

                    {isFiltered && (
                        <p className="faq__count" role="status">
                            {items.length === 1 ? "1 resposta encontrada" : `${items.length} respostas encontradas`}
                            {search && ` para “${search}”`}.{" "}
                            <Link className="faq__clear" href="/faq">
                                Ver todas as dúvidas
                            </Link>
                        </p>
                    )}

                    {groups.length > 0 ? (
                        groups.map((group) => (
                            <div key={group.id} className="faq__group">
                                <h2 className="faq__group-title" id={`topic-${group.id}`}>
                                    {group.label}
                                </h2>
                                <div className="faq__list">
                                    {group.items.map((item) => (
                                        <FaqItem key={item.id} item={item} isOpen={isFiltered} />
                                    ))}
                                </div>
                            </div>
                        ))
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
        </section>
    );
}
