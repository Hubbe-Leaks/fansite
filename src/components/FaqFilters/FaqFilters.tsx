import { SearchBox } from "@/components/FeedFilters/FeedFilters";
import { FilterLink } from "@/components/FilterLink/FilterLink";
import { Icon } from "@/components/Icon/Icon";
import { PixelIcon } from "@/components/PixelIcon/PixelIcon";
import { FAQ_ITEMS, FAQ_TOPICS, type FaqTopic } from "@/lib/faq";
import "@/components/FeedFilters/feed-filters.css";
import "./faq-filters.css";

function buildHref(topic?: FaqTopic, search?: string): string {
    const params = new URLSearchParams();
    if (topic) {
        params.set("topic", topic);
    }
    if (search) {
        params.set("q", search);
    }
    const query = params.toString();
    return query ? `/faq?${query}` : "/faq";
}

interface FaqFiltersProps {
    activeTopic?: FaqTopic;
    search?: string;
}

/**
 * Tópicos da FAQ em cards (ícone, nome e resumo). O card escolhido fica marcado com borda e ✓;
 * clicar de novo nele volta para todas as dúvidas.
 */
export function FaqTopicCards({ activeTopic, search }: FaqFiltersProps) {
    const items: { key: string; topic?: FaqTopic; label: string; description: string; image: string; count: number }[] = [
        { key: "all", label: "Todos os tópicos", description: "Ver todas as dúvidas", image: "/icons/faq/all", count: FAQ_ITEMS.length },
        ...FAQ_TOPICS.map((topic) => ({
            key: topic.id,
            topic: topic.id,
            label: topic.label,
            description: topic.description,
            image: `/icons/faq/${topic.id}`,
            count: FAQ_ITEMS.filter((item) => item.topic === topic.id).length,
        })),
    ];

    return (
        <ul className="faq-topics">
            {items.map((item) => {
                const isActive = item.topic === activeTopic;
                const href = isActive ? buildHref(undefined, search) : buildHref(item.topic, search);
                return (
                    <li key={item.key} className="faq-topics__item">
                        <FilterLink className={isActive ? "faq-topics__card faq-topics__card--active" : "faq-topics__card"} href={href} aria-current={isActive ? "page" : undefined}>
                            <PixelIcon src={item.image} size={28} />
                            <span className="faq-topics__text">
                                <span className="faq-topics__label">{item.label}</span>
                                <span className="faq-topics__description">
                                    {item.description}
                                    <span className="visually-hidden">, {item.count} dúvidas</span>
                                </span>
                            </span>
                            {isActive && <Icon name="check" size={18} className="faq-topics__check" />}
                        </FilterLink>
                    </li>
                );
            })}
        </ul>
    );
}

/** Busca nas perguntas e respostas. Funciona sem JavaScript (formulário GET) e mantém o tópico escolhido. */
export function FaqSearch({ activeTopic, search }: FaqFiltersProps) {
    return (
        <SearchBox
            action="/faq"
            inputId="faq-search"
            label="Buscar dúvidas"
            placeholder="Buscar dúvida…"
            search={search}
            clearHref={buildHref(activeTopic)}
            hidden={{ topic: activeTopic }}
        />
    );
}
