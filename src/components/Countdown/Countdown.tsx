"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface CountdownProps {
    target: string;
    className?: string;
}

function split(ms: number) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return {
        days: Math.floor(total / 86400),
        hours: Math.floor((total % 86400) / 3600),
        minutes: Math.floor((total % 3600) / 60),
        seconds: total % 60,
    };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Contagem regressiva do teaser. Ao zerar, recarrega os dados para revelar o post. */
export function Countdown({ target, className }: CountdownProps) {
    const router = useRouter();
    const targetTime = new Date(target).getTime();
    const [remaining, setRemaining] = useState<number | null>(null);

    useEffect(() => {
        const tick = () => {
            const diff = targetTime - Date.now();
            setRemaining(diff);
            if (diff <= 0) {
                window.clearInterval(id);
                router.refresh();
            }
        };
        const id = window.setInterval(tick, 1000);
        tick();
        return () => window.clearInterval(id);
    }, [targetTime, router]);

    // No servidor (e antes de hidratar) mostramos só a data, evitando divergência de HTML.
    if (remaining === null) {
        return (
            <time className={className} dateTime={target}>
                Revelação em breve
            </time>
        );
    }

    const { days, hours, minutes, seconds } = split(remaining);
    const readable = `${days} dias, ${hours} horas e ${minutes} minutos`;

    return (
        <time className={className} dateTime={target} aria-label={`Revelação em ${readable}`}>
            {/* O texto visível muda a cada segundo; o rótulo acessível fica estável (sem anúncios repetidos). */}
            <span aria-hidden="true">
                {days > 0 && `${days}d `}
                {pad(hours)}:{pad(minutes)}:{pad(seconds)}
            </span>
        </time>
    );
}
