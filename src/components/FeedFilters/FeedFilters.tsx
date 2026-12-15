import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/Icon/Icon";
import { PixelIcon } from "@/components/PixelIcon/PixelIcon";
import { CATEGORY_IMAGES } from "@/lib/categoryImages";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import { FEED_AUTHORS, FEED_SORTS, type FeedAuthor, type FeedSort } from "@/lib/feed";
import type { PostCategory } from "@/types";
import "./feed-filters.css";

export interface FeedFilterState {
    category?: PostCategory;
    search?: string;
    sort: FeedSort;
    authors: FeedAuthor[];
}

/** Monta a URL do feed mantendo os filtros atuais e trocando só o que vier em `changes`. */
export function buildFeedHref(state: FeedFilterState, changes: Partial<FeedFilterState> = {}): string {
    const next = { ...state, ...changes };
    const params = new URLSearchParams();
    if (next.category) {
        params.set("category", next.category);
    }
    if (next.search) {
        params.set("q", next.search);
    }
    if (next.sort !== "recent") {
        params.set("sort", next.sort);
    }
    if (next.authors.length > 0) {
        params.set("author", next.authors.join(","));
    }
    const query = params.toString();
    return query ? `/?${query}` : "/";
}

interface FilterSectionProps {
    id: string;
    title: string;
    children: ReactNode;
}

/** Grupo do filtro com título em caixa alta (Ordenar por, Categorias, Filtrar por). */
export function FilterSection({ id, title, children }: FilterSectionProps) {
    return (
        <nav className="feed-filters" aria-labelledby={id}>
            <p id={id} className="feed-filters__title">
                {title}
            </p>
            {children}
        </nav>
    );
}

interface FeedFilterProps {
    state: FeedFilterState;
}

/** Ordenação do feed em controle segmentado (escolha única): Recentes, Em alta (mais engajamento) e Destaques (só os fixados). */
export function FeedSortNav({ state }: FeedFilterProps) {
    return (
        <FilterSection id="feed-sort-title" title="Ordenar por">
            <ul className="feed-filters__segmented">
                {FEED_SORTS.map((sort) => {
                    const isActive = sort.id === state.sort;
                    return (
                        <li key={sort.id} className="feed-filters__segment-item">
                            <Link
                                className={`feed-filters__segment${isActive ? " feed-filters__segment--active" : ""}`}
                                href={buildFeedHref(state, { sort: sort.id })}
                                aria-current={isActive ? "true" : undefined}
                            >
                                <PixelIcon src={sort.image} size={20} />
                                {sort.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </FilterSection>
    );
}

interface CategoryNavProps extends FeedFilterProps {
    counts?: Partial<Record<PostCategory | "all", number>>;
}

/** Categorias do feed com a quantidade de publicações de cada uma. */
export function CategoryNav({ state, counts }: CategoryNavProps) {
    const items: { key: string; category?: PostCategory; label: string; image: string; count?: number }[] = [
        { key: "all", label: "Tudo", image: CATEGORY_IMAGES.all, count: counts?.all },
        ...CATEGORIES.map((category) => ({
            key: category,
            category,
            label: CATEGORY_LABELS[category],
            image: CATEGORY_IMAGES[category],
            count: counts?.[category],
        })),
    ];

    return (
        <FilterSection id="feed-category-title" title="Categorias">
            <ul className="category-nav__list">
                {items.map((item) => {
                    const isActive = item.category === state.category;
                    return (
                        <li key={item.key} className="category-nav__item">
                            <Link
                                className={`category-nav__link${isActive ? " category-nav__link--active" : ""}`}
                                href={buildFeedHref(state, { category: item.category })}
                                aria-current={isActive ? "page" : undefined}
                            >
                                <PixelIcon src={item.image} />
                                <span className="category-nav__label">{item.label}</span>
                                {item.count !== undefined && (
                                    <span className={`category-nav__count${isActive ? " category-nav__count--active" : ""}`}>
                                        ({item.count})<span className="visually-hidden"> publicações</span>
                                    </span>
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </FilterSection>
    );
}

/** Liga ou desliga um tipo de autor na lista escolhida. */
function toggleAuthor(authors: FeedAuthor[], author: FeedAuthor): FeedAuthor[] {
    return authors.includes(author) ? authors.filter((item) => item !== author) : [...authors, author];
}

/**
 * Filtro por autor com caixas de seleção: "Apenas Equipe" e "Anônimos" podem ser marcados juntos;
 * "Todos" fica marcado quando nenhum dos dois está e, ao clicar, desmarca os outros.
 */
export function FeedAuthorNav({ state }: FeedFilterProps) {
    const options = [
        { key: "all", label: "Todos", image: "/icons/feed/author-all", isChecked: state.authors.length === 0, authors: [] as FeedAuthor[] },
        ...FEED_AUTHORS.map((author) => ({
            key: author.id,
            label: author.label,
            image: author.image,
            isChecked: state.authors.includes(author.id),
            authors: toggleAuthor(state.authors, author.id),
        })),
    ];

    return (
        <FilterSection id="feed-author-title" title="Filtrar por">
            <ul className="feed-filters__options">
                {options.map((option) => (
                    <li key={option.key} className="feed-filters__option-item">
                        <Link
                            className={`feed-filters__option${option.isChecked ? " feed-filters__option--active" : ""}`}
                            href={buildFeedHref(state, { authors: option.authors })}
                        >
                            <span className={`feed-filters__checkbox${option.isChecked ? " feed-filters__checkbox--checked" : ""}`} aria-hidden="true">
                                {option.isChecked && <Icon name="check" size={14} />}
                            </span>
                            <PixelIcon src={option.image} size={24} />
                            {option.label}
                            <span className="visually-hidden">{option.isChecked ? " (marcado)" : " (desmarcado)"}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </FilterSection>
    );
}

interface SearchBoxProps {
    action: string;
    inputId: string;
    label: string;
    placeholder: string;
    search?: string;
    clearHref: string;
    hidden?: Record<string, string | undefined>;
}

/** Campo de busca (formulário GET, funciona sem JavaScript) com botão para limpar quando há termo buscado. */
export function SearchBox({ action, inputId, label, placeholder, search, clearHref, hidden = {} }: SearchBoxProps) {
    return (
        <form className="feed-search" role="search" action={action} method="get">
            <label className="feed-search__label" htmlFor={inputId}>
                <Icon name="search" size={20} className="feed-search__icon" />
                <span className="visually-hidden">{label}</span>
            </label>
            <input
                id={inputId}
                className="feed-search__input"
                type="search"
                name="q"
                defaultValue={search}
                placeholder={placeholder}
                enterKeyHint="search"
                autoComplete="off"
            />
            {Object.entries(hidden).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
            {search && (
                <Link className="feed-search__clear" href={clearHref} aria-label="Limpar busca">
                    <Icon name="close" size={16} />
                </Link>
            )}
        </form>
    );
}

/** Busca do feed: mantém categoria, ordenação e filtro de autor ao buscar. */
export function FeedSearch({ state }: FeedFilterProps) {
    return (
        <SearchBox
            action="/"
            inputId="feed-search"
            label="Buscar publicações"
            placeholder="Buscar no hotel…"
            search={state.search}
            clearHref={buildFeedHref(state, { search: undefined })}
            hidden={{
                category: state.category,
                sort: state.sort === "recent" ? undefined : state.sort,
                author: state.authors.length > 0 ? state.authors.join(",") : undefined,
            }}
        />
    );
}
