import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon/Icon";
import {
    CALENDAR_TIME_ZONE,
    CALENDAR_TYPE_ICONS,
    WEEKDAYS,
    buildMonthGrid,
    currentMonth,
    dayKey,
    monthLabel,
    monthParam,
    parseMonthParam,
    shiftMonth,
} from "@/lib/calendar";
import { CALENDAR_TYPE_LABELS } from "@/lib/constants";
import { services } from "@/lib/services";
import type { CalendarDate, CalendarDateType } from "@/types";
import "./calendar-page.css";

export const metadata: Metadata = {
    title: "Calendário do Hubbe Hotel",
    description:
        "Calendário do Hubbe Hotel: datas de lançamento de raros, eventos, reuniões da staff e novidades, mês a mês, atualizado pela comunidade.",
    // Meses e filtros (?month, ?type) apontam para a mesma página canônica.
    alternates: { canonical: "/calendar" },
};

interface CalendarPageProps {
    searchParams: Promise<{ month?: string; type?: string; upcoming?: string }>;
}

const TYPES = Object.keys(CALENDAR_TYPE_LABELS) as CalendarDateType[];

interface CalendarFilter {
    types: CalendarDateType[];
    onlyUpcoming: boolean;
}

/** Lê ?type=rare,event e ?upcoming=1; valores desconhecidos são ignorados. */
function parseFilter(type: string | undefined, upcoming: string | undefined): CalendarFilter {
    const types = (type ?? "")
        .split(",")
        .filter((item): item is CalendarDateType => TYPES.includes(item as CalendarDateType));
    return { types: TYPES.filter((item) => types.includes(item)), onlyUpcoming: upcoming === "1" };
}

/** Monta a URL mantendo mês e filtro (o filtro sobrevive à troca de mês). */
function buildHref(month: string | null, filter: CalendarFilter): string {
    const params = new URLSearchParams();
    if (month) {
        params.set("month", month);
    }
    if (filter.types.length > 0 && filter.types.length < TYPES.length) {
        params.set("type", filter.types.join(","));
    }
    if (filter.onlyUpcoming) {
        params.set("upcoming", "1");
    }
    const query = params.toString();
    return query ? `/calendar?${query}` : "/calendar";
}

function toggleType(filter: CalendarFilter, type: CalendarDateType): CalendarFilter {
    const types = filter.types.includes(type) ? filter.types.filter((item) => item !== type) : [...filter.types, type];
    return { ...filter, types: TYPES.filter((item) => types.includes(item)) };
}

const longDateFormatter = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: CALENDAR_TIME_ZONE,
});
const timeFormatter = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: CALENDAR_TIME_ZONE });
const dayMonthFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: CALENDAR_TIME_ZONE });

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
    const { month: monthQuery, type: typeQuery, upcoming: upcomingQuery } = await searchParams;
    const month = parseMonthParam(monthQuery);
    const filter = parseFilter(typeQuery, upcomingQuery);
    const today = currentMonth();
    const isCurrentMonth = month.year === today.year && month.month === today.month;
    const todayKey = dayKey(new Date());
    const currentParam = isCurrentMonth ? null : monthParam(month);

    const allDates = await services.calendar.listByMonth(month.year, month.month);
    const dates = allDates.filter(
        (item) =>
            (filter.types.length === 0 || filter.types.includes(item.type)) && (!filter.onlyUpcoming || dayKey(item.date) >= todayKey),
    );
    const isFiltered = filter.types.length > 0 || filter.onlyUpcoming;
    const byDay = new Map<string, CalendarDate[]>();
    for (const item of dates) {
        const key = dayKey(item.date);
        byDay.set(key, [...(byDay.get(key) ?? []), item]);
    }

    const weeks = buildMonthGrid(month);
    const previous = shiftMonth(month, -1);
    const next = shiftMonth(month, 1);
    const label = monthLabel(month);

    return (
        <section className="calendar-page" aria-labelledby="calendar-page-title">
            <div className="calendar-page__container">
                <div className="calendar-page__header">
                    <div className="calendar-page__intro">
                        <h1 id="calendar-page-title" className="calendar-page__title">
                            Calendário do Hubbe Hotel
                        </h1>
                        <p className="calendar-page__subtitle">
                            Lançamentos de raros, eventos e reuniões publicados pela equipe. Clique numa data para abrir o post.
                        </p>
                    </div>

                    <nav className="calendar-page__nav" aria-label="Navegar entre meses">
                        <Link className="calendar-page__nav-button" href={buildHref(monthParam(previous), filter)} aria-label={`Mês anterior: ${monthLabel(previous)}`}>
                            <Icon name="chevron" className="calendar-page__nav-icon calendar-page__nav-icon--back" />
                        </Link>
                        <p className="calendar-page__month">
                            {label}
                        </p>
                        <Link className="calendar-page__nav-button" href={buildHref(monthParam(next), filter)} aria-label={`Próximo mês: ${monthLabel(next)}`}>
                            <Icon name="chevron" />
                        </Link>
                        {!isCurrentMonth && (
                            <Link className="calendar-page__today" href={buildHref(null, filter)}>
                                Hoje
                            </Link>
                        )}
                    </nav>
                </div>

                <div className="calendar-filter">
                    <nav className="calendar-filter__group" aria-labelledby="calendar-filter-title">
                        <p id="calendar-filter-title" className="calendar-filter__title">
                            Filtrar por tipo
                        </p>
                        <ul className="calendar-filter__chips">
                            <li>
                                <Link
                                    className={`calendar-filter__chip${filter.types.length === 0 ? " calendar-filter__chip--active" : ""}`}
                                    href={buildHref(currentParam, { ...filter, types: [] })}
                                    aria-current={filter.types.length === 0 ? "true" : undefined}
                                >
                                    {filter.types.length === 0 && <Icon name="check" size={16} className="calendar-filter__check" />}
                                    Todos
                                </Link>
                            </li>
                            {TYPES.map((type) => {
                                const isActive = filter.types.includes(type);
                                return (
                                    <li key={type}>
                                        <Link
                                            className={`calendar-filter__chip${isActive ? " calendar-filter__chip--active" : ""}`}
                                            href={buildHref(currentParam, toggleType(filter, type))}
                                            aria-current={isActive ? "true" : undefined}
                                        >
                                            <span className={`calendar-page__type calendar-page__type--${type}`} aria-hidden="true">
                                                <Icon name={CALENDAR_TYPE_ICONS[type]} size={14} />
                                            </span>
                                            {CALENDAR_TYPE_LABELS[type]}
                                            {isActive && <Icon name="check" size={16} className="calendar-filter__check" />}
                                            <span className="visually-hidden">{isActive ? " (filtro ativo, clique para remover)" : " (clique para filtrar)"}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="calendar-filter__group">
                        <Link
                            className={`calendar-filter__chip${filter.onlyUpcoming ? " calendar-filter__chip--active" : ""}`}
                            href={buildHref(currentParam, { ...filter, onlyUpcoming: !filter.onlyUpcoming })}
                            aria-current={filter.onlyUpcoming ? "true" : undefined}
                        >
                            {filter.onlyUpcoming ? <Icon name="check" size={16} className="calendar-filter__check" /> : <Icon name="clock" size={16} />}
                            Só próximas
                            <span className="visually-hidden">{filter.onlyUpcoming ? " (filtro ativo, clique para mostrar também as passadas)" : " (esconder datas que já passaram)"}</span>
                        </Link>
                    </div>

                    <p className="calendar-filter__summary" role="status">
                        {isFiltered ? (
                            <>
                                Mostrando {dates.length} de {allDates.length} {allDates.length === 1 ? "data" : "datas"} de {label.toLowerCase()}.{" "}
                                <Link className="calendar-filter__clear" href={buildHref(currentParam, { types: [], onlyUpcoming: false })}>
                                    Limpar filtros
                                </Link>
                            </>
                        ) : (
                            `${allDates.length} ${allDates.length === 1 ? "data" : "datas"} em ${label.toLowerCase()}.`
                        )}
                    </p>
                </div>

                {/* Grade do mês (tablet e desktop) */}
                <div className="calendar-page__grid-wrapper">
                    <table className="calendar-page__grid">
                        <caption className="visually-hidden">{label}</caption>
                        <thead>
                            <tr>
                                {WEEKDAYS.map((weekday) => (
                                    <th key={weekday.full} scope="col" className="calendar-page__weekday">
                                        <abbr className="calendar-page__abbr" title={weekday.full}>
                                            {weekday.short}
                                        </abbr>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {weeks.map((week, weekIndex) => (
                                <tr key={weekIndex}>
                                    {week.map((cell, dayIndex) => {
                                        if (!cell) {
                                            return <td key={`empty-${weekIndex}-${dayIndex}`} className="calendar-page__cell calendar-page__cell--empty" />;
                                        }
                                        const events = byDay.get(cell.key) ?? [];
                                        const isToday = cell.key === todayKey;
                                        const isPast = cell.key < todayKey;
                                        const cellClass = [
                                            "calendar-page__cell",
                                            isToday && "calendar-page__cell--today",
                                            isPast && "calendar-page__cell--past",
                                        ]
                                            .filter(Boolean)
                                            .join(" ");
                                        return (
                                            <td key={cell.key} className={cellClass} aria-current={isToday ? "date" : undefined}>
                                                <div className="calendar-page__cell-content">
                                                    <span className="calendar-page__day">
                                                        {cell.day}
                                                        {isToday && <span className="visually-hidden"> (hoje)</span>}
                                                    </span>
                                                    {events.length > 0 && (
                                                        <ul className="calendar-page__events">
                                                            {events.map((event) => (
                                                                <li key={event.id}>
                                                                    <Link
                                                                        className={`calendar-page__event calendar-page__event--${event.type}`}
                                                                        href={`/post/${event.postSlug}`}
                                                                        title={`${CALENDAR_TYPE_LABELS[event.type]}: ${event.title}`}
                                                                    >
                                                                        <Icon name={CALENDAR_TYPE_ICONS[event.type]} size={14} className="calendar-page__event-icon" />
                                                                        <span className="calendar-page__event-title">
                                                                            <span className="visually-hidden">
                                                                                {dayMonthFormatter.format(new Date(event.date))}, {CALENDAR_TYPE_LABELS[event.type]}:{" "}
                                                                            </span>
                                                                            {event.title}
                                                                        </span>
                                                                    </Link>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Agenda do mês (celular: única visualização; desktop: resumo abaixo da grade) */}
                <div className="calendar-page__agenda">
                    <h2 className="calendar-page__agenda-title">Agenda de {label.toLowerCase()}</h2>
                    {dates.length === 0 ? (
                        <div className="calendar-page__empty">
                            {isFiltered && allDates.length > 0 ? (
                                <>
                                    <p>Nenhuma data com esse filtro neste mês.</p>
                                    <Link className="calendar-filter__clear" href={buildHref(currentParam, { types: [], onlyUpcoming: false })}>
                                        Limpar filtros
                                    </Link>
                                </>
                            ) : (
                                <p>Nenhuma data marcada neste mês. Use as setas para ver outros meses.</p>
                            )}
                        </div>
                    ) : (
                        <ol className="calendar-page__agenda-list">
                            {dates.map((event) => {
                                const isPast = dayKey(event.date) < todayKey;
                                return (
                                    <li key={event.id}>
                                        <Link
                                            className={`calendar-page__agenda-item${isPast ? " calendar-page__agenda-item--past" : ""}`}
                                            href={`/post/${event.postSlug}`}
                                        >
                                            <span className={`calendar-page__type calendar-page__type--${event.type}`} aria-hidden="true">
                                                <Icon name={CALENDAR_TYPE_ICONS[event.type]} size={18} />
                                            </span>
                                            <span className="calendar-page__agenda-text">
                                                <time className="calendar-page__agenda-date" dateTime={event.date}>
                                                    {capitalize(longDateFormatter.format(new Date(event.date)))} · {timeFormatter.format(new Date(event.date))}
                                                </time>
                                                <span className="calendar-page__agenda-name">{event.title}</span>
                                                <span className="calendar-page__agenda-meta">
                                                    {CALENDAR_TYPE_LABELS[event.type]}
                                                    {isPast && " · já aconteceu"}
                                                </span>
                                            </span>
                                            <span className="calendar-page__agenda-cta">
                                                Ver post
                                                <Icon name="chevron" size={16} />
                                            </span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ol>
                    )}
                </div>
            </div>
        </section>
    );
}
