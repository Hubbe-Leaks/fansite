import { FilterSection, SearchBox } from "@/components/FeedFilters/FeedFilters";
import { FilterLink } from "@/components/FilterLink/FilterLink";
import { PixelIcon } from "@/components/PixelIcon/PixelIcon";
import { FAQ_ITEMS, FAQ_TOPICS, type FaqTopic } from "@/lib/faq";
import "@/components/FeedFilters/feed-filters.css";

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

/** Tópicos da FAQ com a quantidade de dúvidas de cada um: lista vertical no desktop, faixa rolável no celular. */
export function FaqTopicNav({ activeTopic, search }: FaqFiltersProps) {
    const items: { key: string; topic?: FaqTopic; label: string; image: string; count: number }[] = [
        { key: "all", label: "Todos os tópicos", image: "/icons/faq/all", count: FAQ_ITEMS.length },
        ...FAQ_TOPICS.map((topic) => ({
            key: topic.id,
            topic: topic.id,
            label: topic.label,
            image: `/icons/faq/${topic.id}`,
            count: FAQ_ITEMS.filter((item) => item.topic === topic.id).length,
        })),
    ];

    return (
        <FilterSection id="faq-topic-title" title="Tópicos">
            <ul className="category-nav__list">
                {items.map((item) => {
                    const isActive = item.topic === activeTopic;
                    return (
                        <li key={item.key} className="category-nav__item">
                            <FilterLink
                                className={`category-nav__link${isActive ? " category-nav__link--active" : ""}`}
                                href={buildHref(item.topic, search)}
                                aria-current={isActive ? "page" : undefined}
                            >
                                <PixelIcon src={item.image} />
                                <span className="category-nav__label">{item.label}</span>
                                <span className={`category-nav__count${isActive ? " category-nav__count--active" : ""}`}>
                                    ({item.count})<span className="visually-hidden"> dúvidas</span>
                                </span>
                            </FilterLink>
                        </li>
                    );
                })}
            </ul>
        </FilterSection>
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
