import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/Button/Button";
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
import "@/components/Switch/switch.css";
import "./calendar-page.css";

export const metadata: Metadata = {
    title: "Calendário do hotel",
    description:
        "Calendário do hotel: datas de lançamento de raros, eventos, reuniões da staff e novidades, mês a mês, atualizado pela comunidade.",
    alternates: { canonical: "/calendar" },
};

interface CalendarPageProps {
    searchParams: Promise<{ month?: string; type?: string; upcoming?: string }>;
}

const TYPES = Object.keys(CALENDAR_TYPE_LABELS) as CalendarDateType[];

const TAB_LABELS: Record<CalendarDateType, string> = {
    rare: "Raros",
    launch: "Lançamentos",
    event: "Eventos",
    meeting: "Reuniões",
};

interface CalendarFilter {
    types: CalendarDateType[];
    onlyUpcoming: boolean;
}

/** Lê ?type=rare e ?upcoming=1; valores desconhecidos são ignorados (aceita lista antiga, como ?type=rare,event). */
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

/** Escolhe um único tipo; clicar de novo no tipo ativo volta para "Todos". */
function selectType(filter: CalendarFilter, type: CalendarDateType): CalendarFilter {
    const isOnlyActive = filter.types.length === 1 && filter.types[0] === type;
    return { ...filter, types: isOnlyActive ? [] : [type] };
}

const longDateFormatter = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: CALENDAR_TIME_ZONE,
});
const timeFormatter = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: CALENDAR_TIME_ZONE });
const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", timeZone: CALENDAR_TIME_ZONE });
const weekdayFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: CALENDAR_TIME_ZONE });
const dayMonthFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: CALENDAR_TIME_ZONE });

function capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

function countLabel(count: number): string {
    return `${count} ${count === 1 ? "data" : "datas"}`;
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
    const timeFiltered = allDates.filter((item) => !filter.onlyUpcoming || dayKey(item.date) >= todayKey);
    const dates = timeFiltered.filter((item) => filter.types.length === 0 || filter.types.includes(item.type));
    const countByType = new Map<CalendarDateType, number>();
    for (const item of timeFiltered) {
        countByType.set(item.type, (countByType.get(item.type) ?? 0) + 1);
    }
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
    const clearHref = buildHref(currentParam, { types: [], onlyUpcoming: false });

    return (
        <section className="calendar-page" aria-labelledby="calendar-page-title">
            <div className="calendar-page__container">
                <div className="calendar-page__intro">
                    <h1 id="calendar-page-title" className="calendar-page__title">
                        Calendário do hotel
                    </h1>
                    <p className="calendar-page__subtitle">Lançamentos de raros, eventos e reuniões publicados pela equipe. Clique numa data para abrir o post.</p>
                </div>

                <div className="calendar-page__board">
                    <div className="calendar-page__toolbar">
                        <nav className="calendar-page__nav" aria-label="Navegar entre meses">
                            <Button variant="secondary" size="small" href={buildHref(null, filter)}>
                                Hoje
                            </Button>
                            <div className="calendar-page__arrows">
                                <Link
                                    className="calendar-page__arrow"
                                    href={buildHref(monthParam(previous), filter)}
                                    aria-label={`Mês anterior: ${monthLabel(previous)}`}
                                >
                                    <Icon name="chevron" className="calendar-page__arrow-icon calendar-page__arrow-icon--back" />
                                </Link>
                                <Link className="calendar-page__arrow" href={buildHref(monthParam(next), filter)} aria-label={`Próximo mês: ${monthLabel(next)}`}>
                                    <Icon name="chevron" />
                                </Link>
                            </div>
                            <h2 className="calendar-page__month">
                                {label}
                            </h2>
                        </nav>

                        <Link
                            className={filter.onlyUpcoming ? "switch switch--on calendar-page__upcoming" : "switch calendar-page__upcoming"}
                            href={buildHref(currentParam, { ...filter, onlyUpcoming: !filter.onlyUpcoming })}
                        >
                            <span className={filter.onlyUpcoming ? "switch__track switch__track--on" : "switch__track"} aria-hidden="true">
                                <span className={filter.onlyUpcoming ? "switch__thumb switch__thumb--on" : "switch__thumb"} />
                            </span>
                            <span className="switch__label">
                                Só próximas
                                <span className="visually-hidden">
                                    {filter.onlyUpcoming ? ": ligado. Clique para mostrar também as datas que já passaram" : ": desligado. Clique para esconder as datas que já passaram"}
                                </span>
                            </span>
                        </Link>
                    </div>

                    <div className="calendar-filter">
                        <nav className="calendar-filter__nav" aria-label="Filtrar por tipo">
                            <ul className="calendar-filter__list">
                                <li className="calendar-filter__item">
                                    <Link
                                        className={`calendar-filter__tab${filter.types.length === 0 ? " calendar-filter__tab--active" : ""}`}
                                        href={buildHref(currentParam, { ...filter, types: [] })}
                                        aria-current={filter.types.length === 0 ? "true" : undefined}
                                    >
                                        Todos
                                        <span className="calendar-filter__count">{timeFiltered.length}</span>
                                    </Link>
                                </li>
                                {TYPES.map((type) => {
                                    const isActive = filter.types.includes(type);
                                    return (
                                        <li key={type} className="calendar-filter__item">
                                            <Link
                                                className={`calendar-filter__tab${isActive ? " calendar-filter__tab--active" : ""}`}
                                                href={buildHref(currentParam, selectType(filter, type))}
                                                aria-current={isActive ? "true" : undefined}
                                            >
                                                <span className={`calendar-page__dot calendar-page__dot--${type}`} aria-hidden="true" />
                                                {TAB_LABELS[type]}
                                                <span className="calendar-filter__count">
                                                    {countByType.get(type) ?? 0}
                                                    <span className="visually-hidden"> {(countByType.get(type) ?? 0) === 1 ? "data" : "datas"}</span>
                                                </span>
                                                {isActive && <span className="visually-hidden"> (filtro ativo, clique para mostrar todos)</span>}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>

                        <p className="calendar-filter__summary" role="status">
                            {isFiltered ? (
                                <>
                                    {dates.length} de {countLabel(allDates.length)}
                                    <Link className="calendar-filter__clear" href={clearHref}>
                                        Limpar filtros
                                    </Link>
                                </>
                            ) : (
                                `${countLabel(allDates.length)} no mês`
                            )}
                        </p>
                    </div>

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
                                            return (
                                                <td
                                                    key={cell.key}
                                                    className="calendar-page__cell"
                                                    aria-current={isToday ? "date" : undefined}
                                                >
                                                    <div className="calendar-page__cell-content">
                                                        <span className={`calendar-page__day${isToday ? " calendar-page__day--today" : ""}${isPast ? " calendar-page__day--past" : ""}`}>
                                                            {cell.day}
                                                            {isToday && <span className="visually-hidden"> (hoje)</span>}
                                                        </span>
                                                        {events.length > 0 && (
                                                            <ul className="calendar-page__events">
                                                                {events.map((event) => (
                                                                    <li key={event.id} className="calendar-page__events-item">
                                                                        <Link
                                                                            className="calendar-page__event"
                                                                            href={`/post/${event.postSlug}`}
                                                                            title={`${CALENDAR_TYPE_LABELS[event.type]}: ${event.title}`}
                                                                        >
                                                                            <span className={`calendar-page__type calendar-page__type--${event.type}`} aria-hidden="true">
                                                                                <Icon name={CALENDAR_TYPE_ICONS[event.type]} size={12} />
                                                                            </span>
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
                </div>

                <div className="calendar-page__agenda">
                    <h2 className="calendar-page__agenda-title">Agenda de {label.toLowerCase()}</h2>
                    {dates.length === 0 ? (
                        <div className="calendar-page__empty">
                            <Icon name="clock" size={24} />
                            {isFiltered && allDates.length > 0 ? (
                                <>
                                    <p>Nenhuma data com esse filtro neste mês.</p>
                                    <Link className="calendar-filter__clear" href={clearHref}>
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
                                const key = dayKey(event.date);
                                const isPast = key < todayKey;
                                const isToday = key === todayKey;
                                const date = new Date(event.date);
                                const itemClass = [
                                    "calendar-page__agenda-item",
                                    isPast && "calendar-page__agenda-item--past",
                                    isToday && "calendar-page__agenda-item--today",
                                ]
                                    .filter(Boolean)
                                    .join(" ");
                                return (
                                    <li key={event.id} className="calendar-page__agenda-entry">
                                        <Link className={itemClass} href={`/post/${event.postSlug}`}>
                                            <time className="calendar-page__agenda-date" dateTime={event.date}>
                                                <span className="calendar-page__agenda-weekday" aria-hidden="true">
                                                    {weekdayFormatter.format(date).replace(".", "")}
                                                </span>
                                                <span className="calendar-page__agenda-day" aria-hidden="true">
                                                    {dayFormatter.format(date)}
                                                </span>
                                                <span className="visually-hidden">{capitalize(longDateFormatter.format(date))}</span>
                                            </time>
                                            <span className="calendar-page__agenda-text">
                                                <span className="calendar-page__agenda-name">{event.title}</span>
                                                <span className="calendar-page__agenda-meta">
                                                    <span className={`calendar-page__type calendar-page__type--${event.type}`} aria-hidden="true">
                                                        <Icon name={CALENDAR_TYPE_ICONS[event.type]} size={14} />
                                                    </span>
                                                    {CALENDAR_TYPE_LABELS[event.type]} · {timeFormatter.format(date)}
                                                    {isToday && " · hoje"}
                                                    {isPast && " · já aconteceu"}
                                                </span>
                                            </span>
                                            <span className="calendar-page__agenda-cta">
                                                <span className="calendar-page__agenda-cta-text">Ver post</span>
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
