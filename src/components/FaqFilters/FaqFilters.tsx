import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon/Icon";
import { FAQ_TOPICS, type FaqTopic } from "@/lib/faq";
// Mesmo visual da busca e das categorias do feed: reaproveita os blocos feed-search e category-nav.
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

/** Tópicos da FAQ: lista vertical no desktop, chips roláveis no celular (igual às categorias do feed). */
export function FaqTopicNav({ activeTopic, search }: FaqFiltersProps) {
    const items: { key: string; topic?: FaqTopic; label: string; icon: IconName }[] = [
        { key: "all", label: "Todos os tópicos", icon: "menu" },
        ...FAQ_TOPICS.map((topic) => ({ key: topic.id, topic: topic.id, label: topic.label, icon: topic.icon })),
    ];

    return (
        <nav className="category-nav" aria-label="Filtrar por tópico">
            <ul className="category-nav__list">
                {items.map((item) => {
                    const isActive = item.topic === activeTopic;
                    return (
                        <li key={item.key}>
                            <Link
                                className={`category-nav__link${isActive ? " category-nav__link--active" : ""}`}
                                href={buildHref(item.topic, search)}
                                aria-current={isActive ? "page" : undefined}
                            >
                                <Icon name={item.icon} className="category-nav__icon" />
                                {item.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

/** Busca nas perguntas e respostas. Funciona sem JavaScript (formulário GET) e mantém o tópico escolhido. */
export function FaqSearch({ activeTopic, search }: FaqFiltersProps) {
    return (
        <form className="feed-search" role="search" action="/faq" method="get">
            <label className="feed-search__label" htmlFor="faq-search">
                <Icon name="search" size={22} className="feed-search__icon" />
                <span className="visually-hidden">Buscar dúvidas</span>
            </label>
            <input
                id="faq-search"
                className="feed-search__input"
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Buscar dúvida"
                enterKeyHint="search"
                autoComplete="off"
            />
            {activeTopic && <input type="hidden" name="topic" value={activeTopic} />}
        </form>
    );
}
