"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/Button/Button";
import { TextField } from "@/components/TextField/TextField";
import { CALENDAR_TYPE_LABELS, CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";
import type { CalendarDateType } from "@/types";
import "./leak-scheduler.css";

/** Criação de post LEAK com agendamento, teaser opcional e data no calendário (MOCK). */
export function LeakScheduler() {
    const uid = useId();
    const [hasTeaser, setHasTeaser] = useState(false);
    const [hasCalendarDate, setHasCalendarDate] = useState(true);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [message, setMessage] = useState<string | null>(null);

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const next: Record<string, string> = {};

        if (!String(data.get("title") ?? "").trim()) {
            next.title = "Dê uma manchete curta e chamativa.";
        }
        if (!String(data.get("body") ?? "").trim()) {
            next.body = "Escreva o texto do leak.";
        }
        const publishAt = String(data.get("publishAt") ?? "");
        if (publishAt && new Date(publishAt).getTime() < Date.now()) {
            next.publishAt = "Escolha uma data no futuro ou deixe vazio para publicar agora.";
        }
        if (hasTeaser) {
            const revealAt = String(data.get("revealAt") ?? "");
            if (!revealAt) {
                next.revealAt = "Informe quando o teaser será revelado.";
            } else if (publishAt && new Date(revealAt) <= new Date(publishAt)) {
                next.revealAt = "A revelação precisa ser depois da publicação.";
            }
        }
        if (hasCalendarDate && !data.get("calendarDate")) {
            next.calendarDate = "Informe a data que vai para o calendário.";
        }

        setErrors(next);
        if (Object.keys(next).length > 0) {
            setMessage(null);
            const firstField = form.querySelector<HTMLElement>("[aria-invalid='true']");
            firstField?.focus();
            return;
        }

        // TODO(supabase): insert em `posts` (is_leak = true, status = 'scheduled', scheduled_at, teaser_until)
        // e em `calendar_dates`. O pg_cron publica na hora marcada.
        setMessage(publishAt ? "Leak agendado! Ele aparece no feed na hora marcada." : "Leak publicado!");
        form.reset();
        setHasTeaser(false);
    }

    return (
        <form className="leak-scheduler" onSubmit={handleSubmit} noValidate>
            <TextField label="Manchete" name="title" required maxLength={120} error={errors.title} />

            <div className="leak-scheduler__field">
                <label className="leak-scheduler__label" htmlFor={`${uid}-body`}>
                    Texto <span aria-hidden="true">*</span>
                </label>
                <textarea
                    id={`${uid}-body`}
                    name="body"
                    rows={5}
                    className="leak-scheduler__textarea"
                    aria-invalid={errors.body ? true : undefined}
                    aria-describedby={errors.body ? `${uid}-body-error` : undefined}
                />
                {errors.body && (
                    <p id={`${uid}-body-error`} className="leak-scheduler__error">
                        {errors.body}
                    </p>
                )}
            </div>

            <div className="leak-scheduler__row">
                <div className="leak-scheduler__field">
                    <label className="leak-scheduler__label" htmlFor={`${uid}-category`}>
                        Categoria
                    </label>
                    <select id={`${uid}-category`} name="category" className="leak-scheduler__select" defaultValue="rare">
                        {CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                                {CATEGORY_LABELS[category]}
                            </option>
                        ))}
                    </select>
                </div>
                <TextField
                    label="Publicar em"
                    name="publishAt"
                    type="datetime-local"
                    hint="Deixe vazio para publicar agora."
                    error={errors.publishAt}
                />
            </div>

            <label className="leak-scheduler__toggle">
                <input className="leak-scheduler__checkbox" type="checkbox" checked={hasTeaser} onChange={(event) => setHasTeaser(event.target.checked)} />
                Teaser: imagem desfocada com contagem regressiva até a revelação
            </label>
            {hasTeaser && <TextField label="Revelar em" name="revealAt" type="datetime-local" required error={errors.revealAt} />}

            <label className="leak-scheduler__toggle">
                <input
                    className="leak-scheduler__checkbox"
                    type="checkbox"
                    checked={hasCalendarDate}
                    onChange={(event) => setHasCalendarDate(event.target.checked)}
                />
                Marcar data no calendário da home
            </label>
            {hasCalendarDate && (
                <div className="leak-scheduler__row">
                    <div className="leak-scheduler__field">
                        <label className="leak-scheduler__label" htmlFor={`${uid}-type`}>
                            Tipo de data
                        </label>
                        <select id={`${uid}-type`} name="calendarType" className="leak-scheduler__select" defaultValue="rare">
                            {(Object.keys(CALENDAR_TYPE_LABELS) as CalendarDateType[]).map((type) => (
                                <option key={type} value={type}>
                                    {CALENDAR_TYPE_LABELS[type]}
                                </option>
                            ))}
                        </select>
                    </div>
                    <TextField label="Data" name="calendarDate" type="date" required error={errors.calendarDate} />
                </div>
            )}
            {hasTeaser && hasCalendarDate && (
                <p className="leak-scheduler__hint">A data só aparece no calendário depois da revelação do teaser.</p>
            )}

            <div className="leak-scheduler__actions" aria-live="polite">
                <Button type="submit" variant="primary">
                    Salvar leak
                </Button>
                {message && <p className="leak-scheduler__success">{message}</p>}
            </div>
        </form>
    );
}
