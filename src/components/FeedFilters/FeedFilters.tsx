import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon/Icon";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import type { PostCategory } from "@/types";
import "./feed-filters.css";

function buildHref(category?: PostCategory, search?: string): string {
    const params = new URLSearchParams();
    if (category) {
        params.set("category", category);
    }
    if (search) {
        params.set("q", search);
    }
    const query = params.toString();
    return query ? `/?${query}` : "/";
}

export const CATEGORY_ICONS: Record<PostCategory, IconName> = {
    event: "star",
    controversy: "comment",
    bug: "info",
    rare: "gem",
    featured_room: "home",
    other: "more",
};

interface CategoryNavProps {
    activeCategory?: PostCategory;
    search?: string;
}

/** Navegação por categoria: lista vertical no desktop (estilo barra lateral), chips roláveis no celular. */
export function CategoryNav({ activeCategory, search }: CategoryNavProps) {
    const items: { key: string; category?: PostCategory; label: string; icon: IconName }[] = [
        { key: "all", label: "Início", icon: "home" },
        ...CATEGORIES.map((category) => ({ key: category, category, label: CATEGORY_LABELS[category], icon: CATEGORY_ICONS[category] })),
    ];

    return (
        <nav className="category-nav" aria-label="Filtrar por categoria">
            <ul className="category-nav__list">
                {items.map((item) => {
                    const isActive = item.category === activeCategory;
                    return (
                        <li key={item.key}>
                            <Link
                                className={`category-nav__link${isActive ? " category-nav__link--active" : ""}`}
                                href={buildHref(item.category, search)}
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

interface FeedSearchProps {
    activeCategory?: PostCategory;
    search?: string;
}

/** Busca do feed. Funciona sem JavaScript (formulário GET). */
export function FeedSearch({ activeCategory, search }: FeedSearchProps) {
    return (
        // Busca no estilo campo único: Enter envia (no celular, o teclado mostra a tecla "Buscar" por ser type="search").
        <form className="feed-search" role="search" action="/" method="get">
            {/* O ícone fica dentro do label: clicar nele também foca o campo. */}
            <label className="feed-search__label" htmlFor="feed-search">
                <Icon name="search" size={22} className="feed-search__icon" />
                <span className="visually-hidden">Buscar publicações</span>
            </label>
            <input
                id="feed-search"
                className="feed-search__input"
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Buscar"
                enterKeyHint="search"
                autoComplete="off"
            />
            {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
        </form>
    );
}
